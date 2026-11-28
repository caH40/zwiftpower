import { Types } from 'mongoose';

/**
 * Вид источника участников розыгрыша.
 * - `event` — заезд (серые результаты по eventId);
 * - `stage` — протокол этапа серии;
 * - `gc` — генеральная классификация серии/тура.
 */
export type TPrizeSourceType = 'event' | 'stage' | 'gc';

/**
 * Статус розыгрыша приза.
 */
export type TPrizeStatus = 'pending' | 'ready' | 'drawn';

/**
 * Источник участников розыгрыша.
 */
export type TPrizeSource = {
  type: TPrizeSourceType;
  // Ключ источника для проверки уникальности: 'event:5325771' | 'stage:<urlSlug>:3' | 'gc:<urlSlug>'.
  key: string;

  // Стабильные внешние идентификаторы: переживают удаление и пересоздание документа.
  eventId: number | null; // Zwift event id (ZwiftEvent.id, unique).
  seriesUrlSlug: string | null; // urlSlug серии заездов.
  stageOrder: number | null; // Номер этапа серии.

  // Ссылки для populate; после удаления источника могут указывать «в никуда».
  zwiftEventId: Types.ObjectId | null; // ref 'ZwiftEvent'.
  seriesId: Types.ObjectId | null; // ref 'NSeries'.

  // Фолбэк-подпись на момент создания; используется только если источник удалён.
  name: string;
  imageUrl: string | null;
  seriesName: string | null;
};

/**
 * Участник, зафиксированный в снимке на момент запуска розыгрыша.
 */
export type TPrizeParticipant = {
  zwiftId: number; // ZwiftId райдера.
  name: string; // Имя райдера на момент запуска.
  rank: number | null; // Место в протоколе-источнике.
};

/**
 * Участник, исключённый организатором до запуска розыгрыша.
 */
export type TPrizeExcluded = {
  zwiftId: number; // ZwiftId райдера.
  reason: string | null; // Причина исключения.
};

/**
 * Победитель розыгрыша.
 */
export type TPrizeWinner = {
  place: number; // Номер призового места (1..quantity).
  zwiftId: number; // ZwiftId райдера.
  name: string; // Имя райдера на момент запуска.
  sourceRank: number | null; // Место в протоколе-источнике.
};

/**
 * Снимок участников, зафиксированный при запуске розыгрыша.
 */
export type TPrizeSnapshot = {
  takenAt: Date; // Когда зафиксирован снимок.
  participants: TPrizeParticipant[]; // Участники после исключений.
  seed: string; // Seed перемешивания.
};

/**
 * Данные источника с датой события. Актуальные данные, в БД не хранятся.
 */
export type TPrizeSourceDTO = TPrizeSource & {
  sourceDate: string | null; // Дата и время события источника.
};

/**
 * Розыгрыш приза с датой события источника (для списка розыгрышей).
 */
export type TPrizeListItem = TPrize & {
  sourceDate: string | null; // Дата и время события источника.
};

/**
 * Профиль райдера-победителя.
 */
export type TPrizeWinnerProfile = {
  zwiftId: number;
  firstName: string | null;
  lastName: string | null;
  imageSrc: string | null;
  countryAlpha3: string | null;
  male: boolean | null;
  age: number | null;
  category: string | null;
};

/**
 * Победитель розыгрыша вместе с профилем райдера.
 */
export type TPrizeStartWinner = TPrizeWinner & {
  profile: TPrizeWinnerProfile | null;
};

/**
 * Результат запуска розыгрыша (рандомайзера).
 */
export type TPrizeStartResult = {
  prizeId: string;
  attempt: number; // Номер попытки запуска розыгрыша.
  drawnAt: Date;
  winners: TPrizeStartWinner[];
};

/**
 * Розыгрыш приза по протоколу (заезд, этап серии или генеральная классификация).
 */
export type TPrize = {
  // Приз.
  prizeName: string;
  prizeUrl: string | null;
  quantity: number; // Количество призов = количество победителей.
  rules: string | null; // Правила розыгрыша: среди кого и как проводится.

  // Источник участников.
  source: TPrizeSource;

  // Владелец и состояние.
  organizer: Types.ObjectId; // ref 'Organizer'.
  createdBy: Types.ObjectId; // ref 'User'.
  status: TPrizeStatus;
  number: number; // Сквозной номер розыгрыша у организатора.
  attempt: number; // Номер попытки запуска розыгрыша (сколько раз нажимали «рандомайзер»).

  // До запуска.
  excluded: TPrizeExcluded[];

  // После запуска.
  snapshot: TPrizeSnapshot | null;
  winners: TPrizeWinner[];
  drawnAt: Date | null;
  drawnBy: Types.ObjectId | null; // ref 'User'.
};
