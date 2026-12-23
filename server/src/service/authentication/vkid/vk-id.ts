import { User as UserModel } from '../../../Model/User.js';

/**
 * Приведение VK ID к числу. VK API может вернуть user_id строкой,
 * а в схеме пользователя VK ID хранится числом.
 */
export const normalizeVkUserId = (vkId: string | number): number => {
  const normalizedId = Number(vkId);

  if (!Number.isSafeInteger(normalizedId) || normalizedId <= 0) {
    throw new Error(`Некорректный VK ID пользователя: "${vkId}"`);
  }

  return normalizedId;
};

/**
 * Поиск пользователя по VK ID.
 * Поддерживает как числовые записи, так и строковые, ошибочно сохранённые ранее.
 */
export const findUserByVkId = async (vkId: string | number) => {
  const normalizedId = normalizeVkUserId(vkId);

  // Обращаемся к коллекции без приведения типов Mongoose, чтобы найти обе формы ID.
  const userRaw = await UserModel.collection.findOne({
    'externalAccounts.vk.id': { $in: [normalizedId, String(normalizedId)] },
  });

  return userRaw ? UserModel.hydrate(userRaw) : null;
};
