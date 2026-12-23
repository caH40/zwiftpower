import { User as UserModel } from '../../../Model/User.js';
import { getUserProfileYandexService, mapYandexUserProfile } from './profile.js';
import { applyYandexEmail } from './email.js';
import { createDataForClient } from '../auth-response.js';
import { checkUserExistsByYandexId } from './registration.js';

// types
import { TResponseService, YandexAuthResponse } from '../../../types/http.interface.js';
import { GenerateToken } from '../../../types/auth.interface.js';

/**
 * Привязка аккаунта Yandex ID к текущему пользователю.
 */
export async function linkYandexIDService({
  tokens,
  userId,
}: {
  tokens: YandexAuthResponse;
  userId: string;
}): Promise<TResponseService<{ user: GenerateToken }>> {
  // Запрос данных пользователя из Yandex ID.
  const { data: userDataFromYandex } = await getUserProfileYandexService({
    accessToken: tokens.access_token,
  });
  const yandexProfile = mapYandexUserProfile(userDataFromYandex);

  // Проверяем, существует ли пользователь с указанным Yandex ID в БД.
  await checkUserExistsByYandexId(yandexProfile.id);

  // Проверяем, существует ли пользователь с указанным userId в БД.
  const userDB = await UserModel.findOne({ _id: userId });

  if (!userDB) {
    throw new Error('Пользователь с указанным идентификатором не найден!');
  }

  // Привязываем Yandex ID, сохраняя другие привязанные сервисы.
  userDB.set('externalAccounts.yandex', yandexProfile);
  await applyYandexEmail(userDB, yandexProfile.email);
  userDB.emailConfirm = true; // Пропускаем подтверждение email для входа через Yandex ID.

  const userLinked = await userDB.save();

  // Создание объекта данных пользователя для отправки на клиент.
  const dataForClient = await createDataForClient({ user: userLinked });

  // Возвращаем данные для клиента.
  return {
    data: { user: dataForClient },
    message: 'Yandex ID успешно привязан к вашему аккаунту!',
  };
}
