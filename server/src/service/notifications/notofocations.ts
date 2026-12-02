import pLimit from 'p-limit';

import { User } from '../../Model/User.js';
import { Rider } from '../../Model/Rider.js';
import { createNotificationLetter } from '../mail/letters/createNotificationLetter.js';
import { mailService } from '../mail/nodemailer.js';
import { mailUserNotification, mailPassNotification } from '../../config/environment.js';
import { generateEmailHTML } from '../mail/letters/eventsPreview.js';

// types
import { TEventForMailingPreviewDto } from '../../types/dto.interface.js';
import { TNotificationsPrefixedKeys, TResponseService } from '../../types/http.interface.js';
import { TNotifications } from '../../types/model.interface.js';
import { Types } from 'mongoose';
import { handleAndLogError } from '../../errors/error.js';

type Params = {
  text: string;
  subject: string;
  title: string;
  notificationsTypes: TNotifications;
  excludedUserIds?: string[]; // id пользователей, которых исключили из рассылки.
};

/**
 * Получатель письма-оповещения (для выбора исключаемых пользователей на клиенте).
 */
export type TNotificationRecipient = {
  id: string;
  email: string;
  zwiftId?: number;
  firstName: string;
  lastName: string;
  name: string;
  imageSrc: string | null;
  notifications: TNotifications;
};

/**
 * Создание массива из включенных типов (ключей) оповещений.
 */
function getEnabledTags(notificationsTypes: TNotifications): string[] {
  return Object.entries(notificationsTypes)
    .filter(([, isEnabled]) => isEnabled) // Оставляем только включенные уведомления.
    .map(([key]) => key);
}

/**
 * Создание условия запроса пользователей на основе выбранных типов оповещений.
 */
function getRecipientsConditions(tags: string[]) {
  return tags.map((tag) => ({ [`notifications.${tag}`]: true }));
}

/**
 * Получение списка пользователей, которым будет отправлено письмо-оповещение.
 */
export async function getNotificationRecipientsService({
  notificationsTypes,
}: {
  notificationsTypes: TNotifications;
}): Promise<TResponseService<{ users: TNotificationRecipient[]; total: number }>> {
  const tags = getEnabledTags(notificationsTypes);
  const conditions = getRecipientsConditions(tags);

  const usersDB = await User.find(
    { $or: conditions },
    {
      email: true,
      zwiftId: true,
      firstName: true,
      lastName: true,
      notifications: true,
    }
  )
    .sort({ email: 1 })
    .lean<
      {
        _id: Types.ObjectId;
        email: string;
        zwiftId?: number;
        firstName?: string;
        lastName?: string;
        notifications: TNotifications;
      }[]
    >();

  // Профили райдеров: у части пользователей имя и аватар заполнены только в Rider.
  const zwiftIds = usersDB
    .map((user) => user.zwiftId)
    .filter((zwiftId): zwiftId is number => typeof zwiftId === 'number');

  const ridersDB = await Rider.find(
    { zwiftId: { $in: zwiftIds } },
    { _id: false, zwiftId: true, imageSrc: true, firstName: true, lastName: true }
  ).lean<{ zwiftId: number; firstName: string; lastName: string; imageSrc: string | null }[]>();

  const ridersMap = new Map(ridersDB.map((rider) => [rider.zwiftId, rider]));

  const users = filterEmails(usersDB).map((user) => {
    const rider = user.zwiftId ? ridersMap.get(user.zwiftId) : undefined;

    const firstName = user.firstName || rider?.firstName || '';
    const lastName = user.lastName || rider?.lastName || '';

    return {
      id: user._id.toString(),
      email: user.email,
      zwiftId: user.zwiftId,
      firstName,
      lastName,
      name: `${firstName} ${lastName}`.trim(),
      imageSrc: rider?.imageSrc ?? null,
      notifications: user.notifications,
    };
  });

  return {
    data: { users, total: users.length },
    message: 'Список получателей письма получен!',
  };
}

export async function postNotificationService({
  text,
  subject,
  title,
  notificationsTypes,
  excludedUserIds,
}: Params): Promise<TResponseService<null>> {
  const tags = getEnabledTags(notificationsTypes);

  // Создание динамического условия запроса на основе выбранных типов оповещений.
  const conditions = getRecipientsConditions(tags);

  // Выполнение запроса с использованием динамического условия
  const usersDB = await User.find({ $or: conditions }, { email: true, zwiftId: true }).lean<
    { email: string; zwiftId: number; _id: Types.ObjectId }[]
  >();

  // Исключение из рассылки пользователей, отмеченных на клиенте.
  const excludedIds = new Set(excludedUserIds ?? []);

  const filteredUsers = filterEmails(usersDB).filter(
    (user) => !excludedIds.has(user._id.toString())
  );

  const sendAllEmails = filteredUsers.map((user) => {
    const letter = createNotificationLetter({
      text,
      title,
      tags,
      zwiftId: user.zwiftId,
      userId: user._id.toString(),
    });

    return mailService({
      email: user.email,
      subject,
      letter,
      auth: {
        user: mailUserNotification,
        pass: mailPassNotification,
      },
    });
  });

  await Promise.allSettled(sendAllEmails);

  return { data: null, message: 'Оповещение отправлено пользователям на email!' };
}

/**
 * Отправка письма с предстоящими Эвенатми пользователем сайта.
 */
export async function postEventsPreviewService(eventsEmailPreview: {
  events: TEventForMailingPreviewDto[];
  startDate: string;
  endDate: string;
  subject: string;
}): Promise<TResponseService<null>> {
  const notificationType: TNotificationsPrefixedKeys = 'notifications.events';

  // Выполнение запроса с использованием динамического условия
  const usersDB = await User.find({ [notificationType]: true }, { email: 1, zwiftId: 1 }).lean<
    { email: string; zwiftId?: number; _id: Types.ObjectId }[]
  >();

  const filteredUsers = filterEmails(usersDB);

  const limit = pLimit(2);

  const sendAllEmails = filteredUsers.map((user) =>
    limit(async () => {
      const letter = generateEmailHTML(eventsEmailPreview, user._id.toString(), user.zwiftId);

      await mailService({
        email: user.email,
        subject: eventsEmailPreview.subject,
        letter,
        auth: {
          user: mailUserNotification,
          pass: mailPassNotification,
        },
      });
    })
  );

  const results = await Promise.allSettled(sendAllEmails);

  const failed = results.filter((r) => r.status === 'rejected');

  handleAndLogError(new Error(`Emails: total=${results.length}, failed=${failed.length}`));
  failed.forEach((f) => {
    if (f.status === 'rejected') {
      handleAndLogError(
        f.reason instanceof Error ? f.reason : new Error(JSON.stringify(f.reason))
      );
    }
  });

  return { data: null, message: 'Оповещение отправлено пользователям на email!' };
}

/**
 * Формирует письмо для предварительного просмотра.
 */
export async function createNotificationLetterService({
  text,
  title,
  notificationsTypes,
}: Params): Promise<TResponseService<string>> {
  // Создание массива из включенных типов имен оповещений.
  const tags = Object.entries(notificationsTypes)
    .filter(([, isEnabled]) => isEnabled) // Оставляем только включенные уведомления.
    .map(([key]) => key);

  const letter = createNotificationLetter({
    text,
    title,
    tags,
    zwiftId: 7777777, // 7777777 - для примера
    userId: '7777777', // 7777777 - для примера
  });

  return { data: letter, message: 'Оповещение отправлено пользователям на email!' };
}

/**
 * Фильтрация email которые были созданы автоматически при отсутствии email у
 * пользователя при регистрации.
 */
function filterEmails<T extends { email: string }>(users: T[]): T[] {
  return users.filter((e) => !e.email.startsWith('temp_email_'));
}

/**
 * Отписка от всех оповещений для пользователя у которого не привязан zwiftId.
 */
export async function unsubscribeNotifications(
  userId: string
): Promise<TResponseService<null>> {
  const res = await User.findOneAndUpdate(
    { _id: userId },
    { $set: { notifications: { development: false, events: false, news: false } } }
  );

  if (!res) {
    throw new Error('Не найден пользователь в БД!');
  }

  return {
    data: null,
    message:
      'Вы отписались от всех оповещений на email. Для дальнейшего управления подписками необходимо привязать zwiftId к аккаунту в личном кабинете.',
  };
}
