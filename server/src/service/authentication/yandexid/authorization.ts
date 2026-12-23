import { User as UserModel } from '../../../Model/User.js';
import { getUserProfileYandexService, mapYandexUserProfile } from './profile.js';
import { applyYandexEmail } from './email.js';
import { generateAuthResponse } from '../auth-response.js';

// types
import { TResponseService, YandexAuthResponse } from '../../../types/http.interface.js';
import { TDeviceInfo, TLocationInfo } from '../../../types/model.interface.js';
import { ResponseAuthService } from '../../../types/auth.interface.js';

/**
 * Авторизация пользователя, прошедшего аутентификацию через Yandex ID.
 *
 * @param tokens - Токены, полученные от Yandex ID.
 * @param device - Информация об устройстве пользователя.
 * @param location - (Необязательно) Данные о местоположении пользователя.
 * @returns Данные о зарегистрированном пользователе и сгенерированные токены.
 */
export async function authorizationYandexIDService({
  tokens,
  device,
  location,
}: {
  tokens: YandexAuthResponse;
  device: TDeviceInfo;
  location?: TLocationInfo;
}): Promise<TResponseService<ResponseAuthService>> {
  // Запрос данных пользователя из Yandex ID.
  const { data: userDataFromYandex } = await getUserProfileYandexService({
    accessToken: tokens.access_token,
  });
  const yandexProfile = mapYandexUserProfile(userDataFromYandex);

  // Проверяем, существует ли пользователь с указанным Yandex ID в БД.
  const userDB = await UserModel.findOne({
    'externalAccounts.yandex.id': yandexProfile.id,
  });

  if (!userDB) {
    throw new Error(
      'Не найден пользователь с таким Yandex ID. Пройдите регистрацию на сайте через сервис Yandex ID.'
    );
  }

  // Обновляем данные Yandex ID в БД, сохраняя другие привязанные сервисы.
  userDB.set('externalAccounts.yandex', yandexProfile);
  await applyYandexEmail(userDB, yandexProfile.email);
  userDB.emailConfirm = true; // Пропускаем подтверждение email для входа через Yandex ID.

  await userDB.save();

  // Генерация токенов для пользователя, обновление/создание записи в базе данных,
  // формирование необходимых данных о пользователе, отправляемых на клиент.
  const { dataForClient, tokensGenerated } = await generateAuthResponse({
    user: userDB.toObject(),
    device,
    location,
    authService: 'yandex',
  });

  // Возвращаем данные для клиента.
  return {
    data: { user: dataForClient, tokens: tokensGenerated },
    message: 'Успешная аутентификация!',
  };
}
