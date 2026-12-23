import axios, { AxiosResponse } from 'axios';

import { TResponseService, YandexUserInfoResponse } from '../../../types/http.interface.js';
import { TExternalAccountYandex } from '../../../types/model.interface.js';

/**
 * Получение данных авторизующегося профиля пользователя из Yandex ID.
 */
export async function getUserProfileYandexService({
  accessToken,
}: {
  accessToken: string;
}): Promise<TResponseService<YandexUserInfoResponse>> {
  const response: AxiosResponse<YandexUserInfoResponse> = await axios({
    method: 'get',
    headers: {
      Authorization: `OAuth ${accessToken}`,
    },
    url: 'https://login.yandex.ru/info',
    params: {
      format: 'json',
    },
  });

  if (!response.data?.id) {
    throw new Error('Не получен id пользователя Yandex ID, модуль getUserProfileYandexService');
  }

  return {
    data: response.data,
    message: 'Данные профиля авторизовавшегося пользователя из Yandex ID',
  };
}

/**
 * Преобразование профиля Yandex ID к данным внешнего аккаунта пользователя.
 */
export function mapYandexUserProfile(
  userData: YandexUserInfoResponse
): TExternalAccountYandex {
  const avatarId = userData.default_avatar_id;
  const sex = userData.sex;

  return {
    id: String(userData.id),
    firstName: userData.first_name || userData.display_name || userData.login || '',
    lastName: userData.last_name || '',
    avatarSrc: avatarId
      ? `https://avatars.yandex.net/get-yapic/${avatarId}/islands-200`
      : '',
    gender: sex === 'male' || sex === 'female' ? sex : undefined,
    birthday: userData.birthday || undefined,
    email: userData.default_email || userData.emails?.[0],
  };
}
