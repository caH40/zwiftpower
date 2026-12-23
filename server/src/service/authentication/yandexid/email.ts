import { Types } from 'mongoose';

import { User as UserModel } from '../../../Model/User.js';
import { generateTemporaryValue } from '../../../utils/temporaryValue.js';

const normalizeEmail = (email?: string) => email?.trim() || '';
const emailConflictHint =
  'Если это ваш email, войдите в существующий аккаунт и привяжите Yandex ID в разделе «Настройка аккаунта».';

/**
 * Получение email для регистрации через Yandex ID.
 * Если Yandex не передал email, используется временный адрес.
 */
export async function getYandexRegistrationEmail(email?: string): Promise<string> {
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail) {
    return `${generateTemporaryValue('temp_email')}@example.com`;
  }

  const userDBForCheck = await UserModel.findOne(
    { email: normalizedEmail },
    { _id: true }
  ).lean();

  if (userDBForCheck) {
    throw new Error(`Пользователь с таким email уже существует. ${emailConflictHint}`);
  }

  return normalizedEmail;
}

/**
 * Заполнение email из Yandex ID для аккаунта с временным email.
 */
export async function applyYandexEmail(
  userDB: { _id: Types.ObjectId; email?: string },
  email?: string
): Promise<void> {
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail) {
    return;
  }

  const userDBForCheck = await UserModel.findOne(
    { email: normalizedEmail, _id: { $ne: userDB._id } },
    { _id: true }
  ).lean();

  if (userDBForCheck) {
    throw new Error(`Email из Yandex ID уже используется другим аккаунтом. ${emailConflictHint}`);
  }

  // Заполняем email только у аккаунтов, созданных со временным адресом.
  if (userDB.email?.startsWith('temp_')) {
    userDB.email = normalizedEmail;
  }
}
