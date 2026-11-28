import { Types } from 'mongoose';

import { PrizeModel } from '../Model/Prize.js';
import { Organizer } from '../Model/Organizer.js';
import { User } from '../Model/User.js';
import { mailPassNotification, mailUserNotification, serverFront } from '../config/environment.js';
import { handleAndLogError } from '../errors/error.js';
import { ServiceMessage } from './ServiceMessage/ServiceMessage.js';
import { createNotificationLetter } from './mail/letters/createNotificationLetter.js';
import { mailService } from './mail/nodemailer.js';
import { ServiceMessageDispatcher } from './websocket/ServiceMessageDispatcher.js';
import { wsConnections } from '../zp-server.js';

// types
import { TPrize } from '../types/prize.types.js';

type TUserForNotification = {
  _id: Types.ObjectId;
  email?: string | null;
  zwiftId?: number | null;
  zwiftIdAdditional?: number[] | null;
};

export type TPrizeNotificationsResult = {
  prizeId: string;
  sent: number; // Кому отправлены оповещения.
  skipped: number; // Кому не отправлены (нет пользователя или письмо не принято).
  message: string;
};

/**
 * Сервис оповещения победителей розыгрыша призов:
 * сервисное сообщение на сайте (websocket) и письмо на email.
 */
export class PrizeNotificationsService {
  /**
   * Ссылка на страницу розыгрыша для оповещения.
   */
  private getEntityUrl = (prize: TPrize): string => {
    const { source } = prize;

    if (source.type === 'event') {
      return `${serverFront}/race/draws/${source.eventId}`;
    }

    if (source.type === 'stage') {
      return `${serverFront}/series/${source.seriesUrlSlug}/draws/stage/${source.stageOrder}`;
    }

    return `${serverFront}/series/${source.seriesUrlSlug}/draws`;
  };

  /**
   * Отправка оповещений победителям завершённого розыгрыша.
   *
   * @param params - Данные запроса.
   * @returns Количество отправленных и пропущенных оповещений.
   * @throws Ошибку, если розыгрыш не найден, не принадлежит организатору, не завершён или оповещения уже отправлены.
   */
  public sendWinners = async ({
    prizeId,
    organizerId,
  }: {
    prizeId: string;
    organizerId?: Types.ObjectId;
  }): Promise<TPrizeNotificationsResult> => {
    const prizeDB = await PrizeModel.findById(prizeId).lean<TPrize>();

    if (!prizeDB) {
      throw new Error(`Розыгрыш призов с _id: "${prizeId}" не найден`);
    }

    if (organizerId && String(prizeDB.organizer) !== String(organizerId)) {
      throw new Error(
        `Розыгрыш призов с _id: "${prizeId}" не принадлежит вашему организатору`
      );
    }

    if (prizeDB.status !== 'finished') {
      throw new Error('Оповещения победителям отправляются только по завершённому розыгрышу');
    }

    if (prizeDB.notificationsSentAt) {
      throw new Error('Оповещения победителям уже отправлены');
    }

    const winnersWithoutNotification = (prizeDB.winners || []).filter(
      (winner) => !winner.notifiedAt
    );

    if (!winnersWithoutNotification.length) {
      throw new Error('У розыгрыша нет победителей для оповещения');
    }

    const zwiftIds = winnersWithoutNotification.map((winner) => winner.zwiftId);

    // Пользователь может участвовать под основным или под дополнительным ZwiftId.
    const usersDB = await User.find({
      $or: [{ zwiftId: { $in: zwiftIds } }, { zwiftIdAdditional: { $in: zwiftIds } }],
    })
      .select({ email: true, zwiftId: true, zwiftIdAdditional: true })
      .lean<TUserForNotification[]>();

    // Индекс по всем ZwiftId пользователя: основному и дополнительным.
    const usersMap = new Map<number, TUserForNotification>();

    for (const user of usersDB) {
      if (user.zwiftId) {
        usersMap.set(user.zwiftId, user);
      }

      for (const zwiftIdAdditional of user.zwiftIdAdditional || []) {
        usersMap.set(zwiftIdAdditional, user);
      }
    }

    const entityUrl = this.getEntityUrl(prizeDB);
    const entityLogo = prizeDB.source.imageUrl ?? undefined;
    const initiatorUser = prizeDB.createdBy?.toString();

    // Организатор, к которому обращаются за призом.
    const organizerDB = await Organizer.findById(prizeDB.organizer)
      .select({ name: true, urlSlug: true })
      .lean<{ name?: string; urlSlug?: string | null }>();

    const organizerName = organizerDB?.name ?? null;
    const organizerLink = organizerDB?.urlSlug
      ? `${serverFront}/organizers/${organizerDB.urlSlug}`
      : null;

    const serviceMessage = new ServiceMessage();
    const serviceMessageDispatcher = new ServiceMessageDispatcher(wsConnections);

    const notifiedZwiftIds: number[] = [];
    let skipped = 0;

    for (const winner of winnersWithoutNotification) {
      const userDB = usersMap.get(winner.zwiftId);

      if (!userDB) {
        skipped += 1;
        continue;
      }

      const userId = userDB._id.toString();
      const title = `Розыгрыш приза «${prizeDB.prizeName}»`;
      const text = `Вы стали победителем в розыгрыше приза «${prizeDB.prizeName}», место ${winner.place}.`;

      // В письмо добавляется ссылка на организатора для получения приза.
      const emailText = organizerLink
        ? `${text}\nЗа призом обращайтесь к организатору «${organizerName}»: ${organizerLink}`
        : text;

      // Оповещение на сайте: сервисное сообщение + отправка по websocket.
      await serviceMessage.create({
        recipientUser: userId,
        initiatorUser,
        type: 'race',
        title,
        text,
        entityUrl,
        entityLogo,
      });

      await serviceMessageDispatcher.notifyUser(userId, 'notification');

      // Письмо на email.
      let isEmailSent = false;

      if (userDB.email) {
        const letter = createNotificationLetter({
          text: emailText,
          title,
          tags: [],
          userId,
          zwiftId: winner.zwiftId,
        });

        isEmailSent = await mailService({
          email: userDB.email,
          subject: title,
          letter,
          auth: {
            user: mailUserNotification,
            pass: mailPassNotification,
          },
        });
      } else {
        handleAndLogError(new Error(`У пользователя с zwiftId: ${winner.zwiftId} не указан email`));
        isEmailSent = true;
      }

      if (isEmailSent) {
        notifiedZwiftIds.push(winner.zwiftId);
      } else {
        skipped += 1;
      }
    }

    const notifiedAt = new Date();

    const winnersUpdated = prizeDB.winners.map((winner) =>
      notifiedZwiftIds.includes(winner.zwiftId) ? { ...winner, notifiedAt } : winner
    );

    const isAllNotified = winnersUpdated.every((winner) => !!winner.notifiedAt);

    await PrizeModel.updateOne(
      { _id: prizeId },
      {
        $set: {
          winners: winnersUpdated,
          // Дата рассылки ставится только когда оповещены все победители.
          notificationsSentAt: isAllNotified ? notifiedAt : null,
        },
      }
    );

    return {
      prizeId,
      sent: notifiedZwiftIds.length,
      skipped,
      message: `Оповещено победителей: ${notifiedZwiftIds.length}`,
    };
  };
}
