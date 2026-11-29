import axios from 'axios';
import jwt from 'jsonwebtoken';
import qs from 'qs';
import { FilterQuery, Types } from 'mongoose';

import { ZwiftToken } from '../../Model/ZwiftToken.js';
import {
  passwordZwift,
  // passwordZwiftSecondary,
  secureUrl,
  usernameZwift,
  // usernameZwiftSecondary,
} from '../../config/environment.js';
import { handleAndLogError } from '../../errors/error.js';
import { Club } from '../../Model/Club.js';
import { Organizer } from '../../Model/Organizer.js';

//types
import { TZwiftToken } from '../../types/model.interface.js';

const zwiftUsers = [
  {
    username: usernameZwift,
    password: passwordZwift,
    importance: 'main',
  },
  // {
  //   username: usernameZwiftSecondary,
  //   password: passwordZwiftSecondary,
  //   importance: 'secondary',
  // },
];

/**
 * Проверка срока действия токена доступа по данным из JWT.
 * Если срок действия определить не удалось, то токен считается действующим.
 */
function isTokenExpired(token: string): boolean {
  const payload = jwt.decode(token) as { exp?: number } | null;

  if (!payload?.exp) {
    return false;
  }

  return payload.exp * 1000 <= Date.now();
}

type ParamsGetValidAccessToken = {
  filter: FilterQuery<TZwiftToken>;
  errorMessage: string;
  credentials?: { email: string; password: string };
};

/**
 * Получение рабочего токена доступа из БД.
 * Если срок действия токена не истек, то возвращается сохраненный в БД токен.
 * Если срок действия токена истек, то с использованием сохраненных в БД логина и пароля
 * бота генерируется новый токен, который сохраняется в БД и возвращается для работы.
 */
export async function getValidAccessToken({
  filter,
  errorMessage,
  credentials,
}: ParamsGetValidAccessToken): Promise<string> {
  const tokenDB = await ZwiftToken.findOne(filter).lean<{
    _id: Types.ObjectId;
    token: string;
    username?: string;
    password?: string;
  }>();

  if (!tokenDB?.token) {
    throw new Error(errorMessage);
  }

  // Срок действия токена не истек, поэтому используется сохраненный в БД токен.
  if (!isTokenExpired(tokenDB.token)) {
    return tokenDB.token;
  }

  // Для генерации нового токена нужны логин и пароль бота.
  const email = tokenDB.username || credentials?.email;
  const password = tokenDB.password || credentials?.password;

  if (!email || !password) {
    throw new Error(
      'Срок действия токена доступа истек, а логин и пароль бота не сохранены в БД. Введите данные бота на странице "Модератор ботом".'
    );
  }

  // Генерация нового токена доступа.
  const token = await generateAccessTokenZwift({ email, password });

  if (!token) {
    throw new Error('Новый токен доступа не сгенерирован!');
  }

  // Сохранение нового токена в БД (шифрование выполняется в схеме модели ZwiftToken).
  await ZwiftToken.findOneAndUpdate({ _id: tokenDB._id }, { $set: { token } });

  return token;
}

/**
 * Получение токена доступа к API Zwift с логином username
 */
export async function getAccessToken(isMainToken?: boolean) {
  const importance = isMainToken ? 'main' : 'secondary';
  const user = isMainToken ? zwiftUsers[0] : zwiftUsers[1];

  return getValidAccessToken({
    filter: { username: user.username, importance },
    errorMessage: 'Токен не найден!',
    credentials: { email: user.username, password: user.password },
  });
}

/**
 * Получение токена доступа к API Zwift для Организатора по ID клуба,
 * принадлежащего организатору из БД.
 */
export async function getAccessTokenOrganizer({
  clubId,
  importanceToken,
}: {
  clubId: string;
  importanceToken: 'main' | 'secondary';
}) {
  // Для получения токена-доступа к zwiftAPI запрашиваем клуб в котором создается Эвент, а затем получем id организатора.
  const clubDB = await Club.findOne({ id: clubId }, { _id: false, organizer: true }).lean<{
    organizer: Types.ObjectId;
  }>();

  if (!clubDB) {
    throw new Error('Не найден клуб в БД в котором создается Эвент!');
  }

  return getValidAccessToken({
    filter: { organizer: clubDB.organizer, importance: importanceToken },
    errorMessage: 'Не найдет token доступа для бота-модератора клубов в Zwift!',
  });
}

type ParamsGetTokenForEvent = {
  organizerLabel?: string;
  organizerId?: Types.ObjectId | string;
};
/**
 * Получение токена доступа к ZwiftAPI для работы с данными Эвента по organizerLabel, или
  organizerId.
 * organizerId добавился когда уже были Эвенты в которых сохранялся только label.
 */
export async function getTokenForEvent({
  organizerLabel,
  organizerId,
}: ParamsGetTokenForEvent): Promise<string> {
  let query = {} as Record<string, Types.ObjectId | string>;

  if (organizerId) {
    query = { organizer: organizerId };
  } else {
    const organizerDB = await Organizer.findOne({ label: organizerLabel }, { _id: true }).lean<{
      _id: Types.ObjectId;
    }>();

    if (!organizerDB) {
      throw new Error(`Organizer с label "${organizerLabel}" не найден.`);
    }

    query = { organizer: organizerDB._id };
  }

  return getValidAccessToken({
    filter: { organizer: query.organizer },
    errorMessage: 'Не найдет token доступа для бота-модератора клубов в Zwift!',
  });
}

/**
 * Генерация общего токена доступа к Звифт в ZwiftAPI и сохранение в БД.
 * !!! Заменить дублируемый код генерации токена на функцию generateAccessTokenZwift.
 */
export async function updateAccessToken() {
  try {
    for (const user of zwiftUsers) {
      const data = {
        client_id: 'Zwift_Mobile_Link',
        username: user.username,
        password: user.password,
        grant_type: 'password',
      };

      const response = await axios.post(secureUrl, qs.stringify(data));
      const token = response.data.access_token;

      await ZwiftToken.findOneAndUpdate(
        { username: user.username, importance: user.importance },
        { $set: { token } },
        { upsert: true }
      );
    }
  } catch (error) {
    handleAndLogError(error);
  }
}

/**
 * Генерация токена доступа к Звифт в ZwiftAPI.
 */
export async function generateAccessTokenZwift({
  email,
  password,
}: {
  email: string;
  password: string;
}): Promise<string | undefined> {
  try {
    const data = {
      client_id: 'Zwift_Mobile_Link',
      username: email,
      password,
      grant_type: 'password',
    };

    const response = await axios.post(secureUrl, qs.stringify(data));

    if (!response.data.access_token) {
      throw new Error('Не получен токен с ZwiftAPI!');
    }

    return response.data.access_token;
  } catch (error) {
    if (error instanceof Error) {
      if (axios.isAxiosError(error)) {
        const description = error.response?.data?.error_description;
        throw new Error(description ? description : error.message);
      }
      throw new Error('Неизвестная ошибка в модуле generateAccessTokenZwift()');
    }
  }
}
