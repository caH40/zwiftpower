import mongoose from 'mongoose';

import { UserRepository } from '../../repositories/User.js';
import { TNotifications } from '../../types/model.interface.js';
import { TResponseService } from '../../types/http.interface.js';
import { verifyUnsubscribeToken } from './unsubscribe-token.js';

export type TUnsubscribeInfo = {
  email: string;
  notifications: TNotifications;
};

const EMPTY_NOTIFICATIONS: TNotifications = {
  news: false,
  events: false,
  development: false,
};

export class UnsubscribeTokenError extends Error {}

/**
 * Маскирование email для публичной страницы управления рассылками.
 */
function maskEmail(email: string): string {
  const [localPart, domain] = email.split('@');

  if (!localPart || !domain) {
    return '***';
  }

  return `${localPart.slice(0, 1)}***@${domain}`;
}

/**
 * Проверка токена и получение пользователя для страницы управления рассылками.
 */
async function getUserByToken(token: string) {
  const verification = verifyUnsubscribeToken(token);

  if (!verification.ok) {
    throw new UnsubscribeTokenError(
      verification.reason === 'expired'
        ? 'Срок действия ссылки истёк. Откройте настройки уведомлений в личном кабинете.'
        : 'Ссылка недействительна. Проверьте, что она скопирована из письма полностью.'
    );
  }

  if (!mongoose.isValidObjectId(verification.userId)) {
    throw new UnsubscribeTokenError('Ссылка недействительна.');
  }

  const repository = new UserRepository();
  const user = await repository.getNotificationSettings(verification.userId);

  if (!user) {
    throw new UnsubscribeTokenError('Пользователь не найден или ссылка недействительна.');
  }

  return { repository, user };
}

/**
 * Получение текущих настроек рассылок по токену из письма.
 */
export async function getUnsubscribeInfo(
  token: string
): Promise<TResponseService<TUnsubscribeInfo>> {
  const { user } = await getUserByToken(token);

  return {
    data: {
      email: maskEmail(user.email),
      notifications: { ...EMPTY_NOTIFICATIONS, ...(user.notifications ?? {}) },
    },
    message: 'Данные подписки получены.',
  };
}

/**
 * Сохранение выбранных пользователем рассылок по токену из письма.
 */
export async function updateUnsubscribeInfo({
  token,
  notifications,
}: {
  token: string;
  notifications: TNotifications;
}): Promise<TResponseService<{ notifications: TNotifications }>> {
  const { repository, user } = await getUserByToken(token);
  const saved = await repository.updateNotifications(String(user._id), notifications);

  if (!saved) {
    throw new UnsubscribeTokenError('Пользователь не найден или ссылка недействительна.');
  }

  const activeCount = Object.values(saved.notifications ?? EMPTY_NOTIFICATIONS).filter(
    Boolean
  ).length;
  const message =
    activeCount === 0
      ? 'Вы отписаны от всех рассылок. Изменить выбор можно по этой же ссылке.'
      : 'Настройки рассылок сохранены.';

  return {
    data: { notifications: { ...EMPTY_NOTIFICATIONS, ...(saved.notifications ?? {}) } },
    message,
  };
}
