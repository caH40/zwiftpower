import { ObjectId } from 'mongoose';

import { transformZwiftTokensToDto } from '../../dto/organizer.js';
import { generateAccessTokenZwift } from '../zwift/token.js';
import { ZwiftToken } from '../../Model/ZwiftToken.js';

//types
import { TResponseService } from '../../types/http.interface.js';
import { TZwiftToken } from '../../types/model.interface.js';
import { TZwiftTokenDto } from '../../types/types.interface.js';

type ParamsPutOrganizerBot = {
  organizerId: string;
  username: string;
  password: string;
  importance?: 'main' | 'secondary';
};

type ParamsGetOrganizerBot = {
  organizerId: string;
};

/**
 * Сервис добавления/редактирования данных бота-модератора для клубов в Звифте для Организатора.
 */
export async function putOrganizerBotZwiftService({
  organizerId,
  username,
  password,
  importance = 'main',
}: ParamsPutOrganizerBot): Promise<TResponseService<null>> {
  // Получение токена для API Zwift из БД.
  const token = await generateAccessTokenZwift({
    email: username,
    password,
  });

  if (!token) {
    throw new Error('token не сгенерирован!');
  }

  // Сохранение обновленного токена, логина и пароля (шифруется в схеме модели) в БД.
  await ZwiftToken.findOneAndUpdate(
    { organizer: organizerId, importance },
    { $set: { organizerId, token, username, password } },
    { upsert: true }
  );

  return { data: null, message: 'Токен для бота-модератора успешно обновлен!' };
}

/**
 * Сервис получения данных token бота-модератора для клубов в Звифте для Организатора из БД.
 */
export async function getOrganizerBotZwiftService({
  organizerId,
}: ParamsGetOrganizerBot): Promise<TResponseService<TZwiftTokenDto[]>> {
  // Получение токенов организатора.
  const zwiftTokensDB = await ZwiftToken.find({ organizer: organizerId }).lean<
    (TZwiftToken & { _id: ObjectId })[]
  >();

  // Подготовка данных для клиента.
  const tokens = transformZwiftTokensToDto(zwiftTokensDB);

  return { data: tokens, message: 'Токены для бота-модератора успешно получены!' };
}

/**
 * Сервис удаления token бота-модератора для клубов в Звифте для Организатора из БД.
 */
export async function deleteOrganizerBotZwiftService({
  tokenId,
}: {
  tokenId: string;
}): Promise<
  TResponseService<null> & { organizerId: string; username?: string; importance?: string }
> {
  // Поиск и удаление токена организатора.
  const zwiftTokensDB = await ZwiftToken.findOneAndDelete({ _id: tokenId }).lean();

  if (!zwiftTokensDB) {
    throw new Error(`Не найден токен с _id:${tokenId}`);
  }

  return {
    data: null,
    message: 'Удалён токен и бота-модератора!',
    organizerId: String(zwiftTokensDB.organizer),
    username: zwiftTokensDB.username,
    importance: zwiftTokensDB.importance,
  };
}
