import { Types } from 'mongoose';

import { User } from '../Model/User.js';
import { Organizer } from '../Model/Organizer.js';
import { ZwiftEvent } from '../Model/ZwiftEvent.js';

type Params = { userId: string; clubId: string; forView?: boolean };

/**
 * Проверка является ли userId модератором клуба в котором создается данный Эвент
 */
export const checkModeratorClub = async ({
  userId,
  clubId,
  forView,
}: Params): Promise<void> => {
  // Если forView true, то открыт к просмотру всем пользователям.
  if (forView) {
    return;
  }

  // Есть ли клуб в списке модерируемых клубов у пользователя userId.
  // !!! Почему нет дополнительной проверки наличия id пользователя в списке модераторов в документе Club???
  const userDB = await User.findOne({
    _id: userId,
    'moderator.clubs': clubId,
  });

  // Открыт доступ админам.
  if (['admin'].includes(String(userDB?.role))) {
    return;
  }

  // Достаточно иметь клуб в списке модерируемых.
  if (!userDB) {
    throw new Error('У вас нет прав для редактирования/создания Эвента в данном клубе!');
  }
};

type EventAccessParams = { userId: string; eventId: number };

/**
 * Проверка прав на управление заездом (онлайн-результатами сегментов):
 * админ, организатор этого заезда или модератор клуба, в котором создан заезд.
 *
 * @param {Object} params - Параметры проверки.
 * @param {string} params.userId - _id пользователя User.
 * @param {number} params.eventId - Id заезда в Zwift.
 */
export const checkEventOrganizerAccess = async ({
  userId,
  eventId,
}: EventAccessParams): Promise<void> => {
  const eventDB = await ZwiftEvent.findOne(
    { id: eventId },
    { organizerId: true, microserviceExternalResourceId: true }
  ).lean<{
    organizerId?: Types.ObjectId | null;
    microserviceExternalResourceId?: string | null;
  }>();

  if (!eventDB) {
    throw new Error(`Заезд id=${eventId} не найден на zwiftpower.ru`);
  }

  const userDB = await User.findOne(
    { _id: userId },
    { role: true, 'moderator.clubs': true }
  ).lean<{ role?: string; moderator?: { clubs: string[] } }>();

  if (!userDB) {
    throw new Error('Пользователь не найден');
  }

  // Доступ открыт админам.
  if (userDB.role === 'admin') {
    return;
  }

  // Организатор этого заезда.
  if (
    eventDB.organizerId &&
    (await Organizer.exists({ _id: eventDB.organizerId, creator: userId }))
  ) {
    return;
  }

  // Модератор клуба, в котором создан заезд.
  const clubId = eventDB.microserviceExternalResourceId;
  const clubs = userDB.moderator?.clubs ?? [];
  if (clubId && clubs.includes(clubId)) {
    return;
  }

  throw new Error(
    'Отказано в доступе! Управление онлайн-сегментами доступно организатору заезда, модераторам клуба заезда и admin.'
  );
};
