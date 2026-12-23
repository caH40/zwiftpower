import { Types } from 'mongoose';

import { User as UserModel } from '../../../Model/User.js';
import { getUserProfileYandexService, mapYandexUserProfile } from './profile.js';
import { getYandexRegistrationEmail } from './email.js';
import { generateTemporaryValue } from '../../../utils/temporaryValue.js';
import { dtoProfileDataForClientAfterReg } from '../../../dto/auth.js';
import { generateToken, saveAuthToken } from '../token.js';

// types
import { TResponseService, YandexAuthResponse } from '../../../types/http.interface.js';
import { TDeviceInfo, TLocationInfo } from '../../../types/model.interface.js';
import { GenerateToken } from '../../../types/auth.interface.js';

type ResponseRegistrationYandexIDService = {
  user: GenerateToken;
  tokens: { accessToken: string; refreshToken: string };
};

/**
 * Регистрация нового пользователя через Yandex ID.
 *
 * @param tokens - Токены, полученные от Yandex ID.
 * @param device - Информация об устройстве пользователя.
 * @param location - (Необязательно) Данные о местоположении пользователя.
 * @returns Данные о зарегистрированном пользователе и сгенерированные токены.
 */
export async function registrationYandexIDService({
  tokens,
  device,
  location,
}: {
  tokens: YandexAuthResponse;
  device: TDeviceInfo;
  location?: TLocationInfo;
}): Promise<TResponseService<ResponseRegistrationYandexIDService>> {
  // Запрос данных пользователя из Yandex ID.
  const { data: candidate } = await getUserProfileYandexService({
    accessToken: tokens.access_token,
  });
  const yandexProfile = mapYandexUserProfile(candidate);

  // Проверяем, существует ли пользователь с указанным Yandex ID в БД.
  await checkUserExistsByYandexId(yandexProfile.id);

  // Используем email из Yandex ID, если он передан приложению.
  const email = await getYandexRegistrationEmail(yandexProfile.email);

  // Создаем нового пользователя в БД.
  const userDB = await UserModel.create({
    username: generateTemporaryValue(`temp_${candidate.login || 'yandex'}`),
    email,
    password: generateTemporaryValue('temp_password'),
    role: 'user',
    date: Date.now(),
    externalAccounts: {
      yandex: yandexProfile,
    },
    emailConfirm: true, // Пропускаем подтверждение email для регистрации через Yandex ID.
  });

  // Данные для токенов и для возвращения на клиент.
  const dataForClient = dtoProfileDataForClientAfterReg({ user: userDB });

  // Генерация пары токенов: доступа и обновления.
  const tokensGenerated = generateToken(dataForClient);

  // Сохранение токенов и дополнительной информации об аутентификации в БД.
  await saveAuthToken({
    userId: userDB._id,
    authService: 'yandex',
    tokens: tokensGenerated,
    device,
    location,
  });

  // Возвращаем данные для клиента.
  return {
    data: { user: dataForClient, tokens: tokensGenerated },
    message: 'Успешная регистрация!',
  };
}

/**
 * Проверка, существует ли пользователь с указанным Yandex ID в БД.
 */
export async function checkUserExistsByYandexId(yandexId: string) {
  const userDBForCheck = await UserModel.findOne(
    { 'externalAccounts.yandex.id': String(yandexId) },
    { _id: true }
  ).lean<{ _id: Types.ObjectId }>();

  if (userDBForCheck) {
    throw new Error(`Пользователь с таким Yandex ID уже существует yandexId:${yandexId}`);
  }
}
