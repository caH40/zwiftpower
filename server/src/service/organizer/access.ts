import { Request } from 'express';
import mongoose, { Types } from 'mongoose';

import { Organizer } from '../../Model/Organizer.js';
import { User } from '../../Model/User.js';

/**
 * Заголовок, которым админ передаёт _id организатора, от имени которого выполняется запрос.
 */
export const ORGANIZER_ID_HEADER = 'x-organizer-id';

/**
 * Получение _id организатора, выбранного админом (из заголовка запроса или query-параметра).
 * Для остальных пользователей значение игнорируется.
 *
 * @param {Request} req - Запрос Express.
 * @returns {string | undefined} _id организатора или undefined.
 */
export function getRequestedOrganizerId(req: Request): string | undefined {
  const headerValue = req.headers[ORGANIZER_ID_HEADER];
  const queryValue = req.query.organizerId;

  const headerId = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  const queryId = Array.isArray(queryValue) ? queryValue[0] : queryValue;

  const requestedId = headerId || queryId;

  return typeof requestedId === 'string' && requestedId.trim() ? requestedId.trim() : undefined;
}

type ResolveOrganizerIdParams = {
  userId?: string;
  requestedOrganizerId?: string;
};

/**
 * Получение _id организатора, от имени которого выполняется операция.
 *
 * Админ может явно выбрать организатора (заголовок X-Organizer-Id или query-параметр organizerId).
 * Остальным пользователям доступен только собственный организатор (Organizer.creator = userId),
 * переданный requestedOrganizerId игнорируется.
 *
 * @param {Object} params - Параметры проверки.
 * @param {string} [params.userId] - _id авторизованного пользователя.
 * @param {string} [params.requestedOrganizerId] - _id организатора, выбранного админом.
 * @returns {Promise<Types.ObjectId>} _id организатора, от имени которого выполняется операция.
 */
export async function resolveOrganizerId({
  userId,
  requestedOrganizerId,
}: ResolveOrganizerIdParams): Promise<Types.ObjectId> {
  if (!userId || !mongoose.isValidObjectId(userId)) {
    throw new Error(`userId: "${userId}" НЕ является валидным ObjectId`);
  }

  const userDB = await User.findOne({ _id: userId }, { role: true }).lean<{ role?: string }>();

  if (!userDB) {
    throw new Error('Пользователь не найден');
  }

  // Доступ админа к кабинету выбранного организатора.
  if (userDB.role === 'admin') {
    if (!requestedOrganizerId) {
      throw new Error(
        'Администратору необходимо выбрать организатора (заголовок X-Organizer-Id или query-параметр organizerId)'
      );
    }

    if (!mongoose.isValidObjectId(requestedOrganizerId)) {
      throw new Error(`organizerId: "${requestedOrganizerId}" НЕ является валидным ObjectId`);
    }

    const organizerDB = await Organizer.findOne(
      { _id: requestedOrganizerId },
      { _id: true }
    ).lean<{ _id: Types.ObjectId }>();

    if (!organizerDB) {
      throw new Error(`Организатор с _id: "${requestedOrganizerId}" не найден!`);
    }

    return organizerDB._id;
  }

  // Остальным пользователям доступен только собственный организатор.
  const organizerDB = await Organizer.findOne({ creator: userId }, { _id: true }).lean<{
    _id: Types.ObjectId;
  }>();

  if (!organizerDB) {
    throw new Error('Вы не являетесь организатором заездов!');
  }

  return organizerDB._id;
}
