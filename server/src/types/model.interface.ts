import mongoose, { Document, Types } from 'mongoose';

import {
  PowerFitFiles,
  ProfileDataInResultWithId,
  TAuthService,
  TRaceSeriesCategories,
  TTeamForProfile,
  TFinishersCount,
  TZwiftCategory,
  TExternalAccountService,
} from './types.interface.js';
import { ProfileZwiftAPI } from './zwiftAPI/profileFromZwift.interface.js';
import { bans } from '../assets/ban.js';
import { TTeamRole, TTeamSpecialization } from './team.types.js';
import { TServiceMessageType } from './service-message.types.js';
import {
  DISQUALIFICATION_LABELS,
  SERIES_TYPES,
  STAGE_RACE_MODES,
} from '../assets/constants.js';
import { TRequiredForGeneralRuleType } from '../assets/requiredForGeneralRules.js';
import {
  TCategoriesWithRange,
  TFinishTimeClassification,
  TFinishTimeLimitOnStage,
  TGCRiderStage,
  TRacingScoreRange,
  TRiderCategoryRuleType,
} from './series.types.js';
import { TPollOption } from './poll.types.js';
import { TImportanceCoefficientsLevels } from './points.types.js';

// типизация схемы и модели документов mongodb

export interface DescriptionSchema {
  name: string;
  description: string;
}
//
//

/**
 * Документ с массивом кратких описаний активностей и фитфайлами к ним.
 */
export type FitFileSchema = {
  zwiftId: number;
  dateLastedActivity: number;
  dateUpdate: number;
  activities: TActivitiesForFitFile[];
};
export type TActivitiesForFitFile = PowerFitFiles & {
  _id: mongoose.Types.ObjectId;
  isVirtualPower: boolean; // Данные используются для расчета кривой мощности, но не учитываются в таблицах лидеров.
  bannedForLeaderboard?: boolean; // Данные используются для расчета кривой мощности, но не учитываются в таблицах лидеров.
  banned?: boolean; // Данные активности (фитфайла) нигде не учитываются. Данные глючные или читерские.
};

//
//
export interface InfoDevelopmentSchema {
  _id?: Types.ObjectId;
  postDate: number;
  updateDate: number;
  releaseDate: number;
  version: string;
  userPost: Types.ObjectId;
  userEdit: Types.ObjectId;
  text: string;
  isFromGitHubActions: boolean;
}
//
//
export interface PasswordResetSchema {
  userId: string;
  date: number;
  tokenReset: string;
  email: string;
}

/**
 * Кривая мощности райдера.
 * Несколько точек измерения мощности и удельной мощности за последние 90 дней.
 * Фильтрация забанненных активностей осуществляется до момента создания кривой мощности.
 * bannedForLeaderboard мощность участвующая в кривой мощности, но не учитывается в лидерах мощности.
 * bannedForLeaderboard случай когда нет возможности определить isVirtualPower, но райдер точно использует isVirtualPower. Или несколько людей на одной учетной записи.
 */
export interface PowerCurveSchema {
  zwiftId: number;
  isMale: boolean;
  date: number;
  pointsWatts: CriticalPower[];
  pointsWattsPerKg: CriticalPower[];
}
/**
 * Данные по Critical power
 */
export type CriticalPower = {
  isVirtualPower: boolean;
  duration: number;
  value: number;
  date: number;
  name: string;
  bannedForLeaderboard: boolean; // Мощность участвующая в кривой мощности, но не учитывается в
  weightInGrams?: number | null; // Вес райдера (г), по которому рассчитана удельная мощность.
};
//
//
export interface ResultSchema {
  stageId: Types.ObjectId;
  riderId: Types.ObjectId;
  zwiftEventId: Types.ObjectId;
  subgroupId: Types.ObjectId;
  zwiftRiderId: number;
  name: string;
  placeAbsolute: number;
  wattPerKg: number;
  watt: number;
  time: number;
  penalty: { powerUp: number };
  isDisqualification: boolean;
  isDidNotFinish: boolean;
  category: string;
  categoryCurrent: string;
  teamCurrent: Types.ObjectId;
  isNeedCount: boolean;
  pointsStage: number;
  pointsStageOldW: number;
  pointsSprint: {
    stageNumber: number;
    sprint: number;
    place: string;
    points: number;
    multiplier: number;
  }[];
  pointsMountain: {
    stageNumber: number;
    mountain: number;
    place: string;
    points: number;
    multiplier: number;
  }[];
  isUnderChecking: boolean;
  comment: string;
  weightInGrams: number;
  heightInCentimeters: number;
  avgHeartRate: number;
  gender: string;
  imageSrc: string;
  addedManually: boolean;
}

/**
 * Общие данные данные райдера
 * Дополнительные данные (таблицы) для более оптимальных запросов данных для других таблиц
 */
export interface RiderProfileSchema extends Exclude<
  ProfileZwiftAPI,
  | 'firstName'
  | 'lastName'
  | 'male'
  | 'eventCategory'
  | 'imageSrc'
  | 'countryAlpha3'
  | 'age'
  | 'height'
  | 'weight'
  | 'competitionMetrics'
> {
  zwiftId: number;
  totalEvents: number; // общее количество заездов
  medals: {
    gold: number;
    silver: number;
    bronze: number;
  };
}
//
//
export interface RiderSchema {
  unique: string;
  root: number;
  admin: number;
  moderator: number;
}
//
//
export type SeriesSchema = {
  _id: Types.ObjectId;
  name: string;
  dateStart: number;
  description: string;
  descriptionShort: string;
  type: string;
  organizer: string;
  hasGeneral: boolean;
  hasTeams: boolean;
  isFinished: boolean;
};

//
//
export interface LogsAdminSchema {
  userId: Types.ObjectId;
  date: number;
  description: string;
  role?: string;
  entityType?: 'event' | 'organizer' | 'series';
  entity?: {
    id: string;
    name: string;
  };
  details?: Record<string, unknown>;
  event?: {
    id: number;
    name: string;
    start: number;
  };
}

/**
 * Токен аутентификации.
 */
export type TAuthToken = {
  userId: Types.ObjectId; // Идентификатор пользователя.
  authService: TAuthService; // Сервис, через который произошла авторизация.
  device: TDeviceInfo;
  tokens: {
    accessToken: string; // JWT access-токен.
    refreshToken: string; // JWT refresh-токен.
  };
  location?: TLocationInfo;
  createdAt: Date; // Дата создания записи.
  updatedAt: Date; // Дата последнего обновления записи.
  expiresAt: Date;
};
/**
 * Данные об оборудовании и ПО с которого происходила авторизация пользователя.
 */
export type TDeviceInfo = {
  deviceId: string; // Уникальный идентификатор устройства.
  userAgent?: string; // User-Agent устройства.
  platform?: string; // Платформа устройства.
  language?: string; // Язык браузера.
  screenResolution?: string; // Разрешение экрана.
};
/**
 * Данные об локации из которой происходила авторизация пользователя.
 */
export type TLocationInfo = {
  ip?: string; // IP-адрес.
  city?: string; // Город.
  region?: string; // Регион.
  country?: string; // Страна.
  timezone?: string; // Часовой пояс.
};

/**
 * Схема для Zwift token бота-модератора клуба в Звифт.
 */
export type TZwiftToken = {
  organizer: mongoose.Types.ObjectId;
  token: string;
  username: string; // e-mail бота-модератора используется вместо username.
  iv: string; // IV для дешифровки
  password?: string; // Зашифрованный пароль бота-модератора для обновления токена.
  passwordIv?: string; // IV для дешифровки пароля.
  importance: 'main' | 'secondary';
  createdAt: Date;
  updatedAt: Date;
};

//
//
export interface TotalCatchupSchema {
  type: string;
  season: string;
  start: number;
  end: number;
  update: {
    user: Types.ObjectId;
    data: number;
  };
  manual: {
    dateStart: number;
    winnerCategory: string;
    create: {
      user: Types.ObjectId;
      data: number;
    };
  }[];
}
//
//
export interface UserConfirmSchema {
  userId: string;
  date: number;
  activationToken: string;
  email: string;
}
//
//

export type UserSchema = {
  _id?: Types.ObjectId;
  username: string;
  password: string;
  riderId: Types.ObjectId;
  zwiftId: number;
  zwiftIdAdditional: number[];
  telegramId: number;
  date: number;
  email: string;
  emailConfirm: boolean;
  phone: string;
  firstName: string;
  patronymic: string;
  lastName: string;
  category?: 'E' | 'APlus' | 'A' | 'B' | 'C' | 'D';
  gender: string;
  birthday: number;
  city: string;
  role: string;
  moderator?: {
    clubs: string[]; // список клубов в которых является модератором
  };
  bio: string;
  notifications: TNotifications;
  streams: TUserStreams;

  // Внешние аккаунты: VK, Yandex и т.д.
  externalAccounts?: { vk?: TExternalAccountVk; yandex?: TExternalAccountYandex };
  externalAccountServices?: TExternalAccountService[];
};

export type TExternalAccountVk = {
  id: number;
  firstName: string; // Имя пользователя.
  lastName: string; // Фамилия пользователя.
  avatarSrc: string;
  verified: boolean;
  gender: 'male' | 'female';
  birthday?: string; // 'DD.MM.YYYY'
  email?: string;
};

export type TExternalAccountYandex = {
  id: string;
  firstName: string; // Имя пользователя.
  lastName: string; // Фамилия пользователя.
  avatarSrc: string;
  gender?: 'male' | 'female';
  birthday?: string; // 'YYYY-MM-DD'
  email?: string;
};

export type TNotifications = {
  development: boolean; // Оповещение на email об изменениях на сайте.
  events: boolean; // Оповещение на email об новых Эвентах.
  news: boolean; // Оповещение на email о новостях.
};
export type TUserStreams = {
  twitch?: {
    channelName: string; // Название канала на Твиче.
    isEnabled: boolean; // Включение/отключение пользователем отображения стрима twitch на сайте.
  };
  youtube?: {
    channelHandle: string; // Ручка канала youtube, это название в url после знака @.
    isEnabled: boolean; // Включение/отключение пользователем отображения стрима youtube на сайте.
  };
  streamingRestricted: boolean; // Флаг, ограничивающий добавление стримов пользователем. (устанавливается админом)
};

//
//
export interface ZwiftEventSchema {
  _id?: Types.ObjectId;
  seriesId: Types.ObjectId | null;
  typeRaceCustom: string;
  accessExpressionObj: TAccessExpressionObj | null; // Описание диапазонов доступа в категории при включенной Строгой категоризации.
  id: number;
  mapId: number;
  categoryEnforcement: boolean;
  accessExpression: string;
  cullingType: string;
  description: string;
  eventStart: string;
  eventType: string;
  type: string;
  imageUrl: string;
  microserviceEventVisibility: string;
  microserviceExternalResourceId: string;
  name: string;
  rulesSet: string[];
  organizer: string; // label Организатора
  organizerId?: Types.ObjectId; // _id Организатора в БД.
  tags: string[];
  visible: boolean;
  totalEntrantCount: number;
  totalJoinedCount: number;
  totalSignedUpCount: number;
  eventSubgroups: Types.ObjectId[];
  clubName: string;
  hasResults: boolean;
  needCount: boolean;
  updated?: number;
  creator: Types.ObjectId | string;
  started: boolean;
  totalFinishedCount?: number;
  modifiedResults?: {
    hasModified: boolean;
    moderators: {
      moderatorId: Types.ObjectId;
      date: number;
      action: { property: string; value: string; rider: string; message?: string };
    }[];
  };
  importanceLevel?: TImportanceCoefficientsLevels;
}
export type TAccessExpressionObj = {
  name: string;
  label: string;
  description: string;
} | null;
//
//
export interface ZwiftEventSubgroupSchema {
  _id?: Types.ObjectId;
  bikeHash: number | null;
  description: string;
  eventSubgroupStart: string;
  id: number;
  jerseyHash: number;
  label: number;
  laps: number;
  distanceInMeters: number;
  durationInSeconds: number;
  distanceSummary?: {
    distanceInKilometers: number | null;
    elevationGainInMeters: number | null;
  };
  zwiftInsiderUrl?: string;
  mapId: number;
  name: string;
  routeId: number;
  rulesSet: string[];
  subgroupLabel: TZwiftCategory;
  startLocation?: number;
  tags: string[];
  timeTrialOptions: null;
  totalEntrantCount: number;
  totalJoinedCount: number;
  totalSignedUpCount: number;
  invitedLeaders: number[];
  invitedSweepers: number[];
}
//
//
export interface ProfileDataInResult {
  firstName: string;
  lastName: string;
  gender: string;
  weightInGrams: number;
  heightInCentimeters: number;
  imageSrc: string | null;
  countryAlpha3: string;
  age: number;
  team?: TTeamForProfile;
}
//
//
export interface ZwiftResultSchema {
  _id: Types.ObjectId;
  zwiftEventId: Types.ObjectId;
  subgroupId: Types.ObjectId; // зачем?
  profileId: number;

  profileData: ProfileDataInResult;

  eventSubgroupId: number;
  subgroupLabel: string;
  rank: number;
  rankEvent: number;
  eventId: number;

  activityData: {
    activityId: string;
    sport: string;
    durationInMilliseconds: number;
    segmentDistanceInMeters: number;
    segmentDistanceInCentimeters: number;
    elevationInMeters: number;
    calories: number;
  };

  scoreHistory: {
    newScore: number;
    previousScore: number;
    scoreChangeType: 'NO_CHANGE' | string;
  };

  sensorData: {
    heartRateData: { avgHeartRate: number; heartRateMonitor: boolean };
    avgWatts: number;
    pairedSteeringDevice: boolean;
    powerType: 'POWER_METER' | string;
    trainerDifficulty?: number;
  };
  wattsPerKg: number;
  speed?: number;
  normalizedPower?: number;
  variabilityIndex?: number;
  flaggedCheating: boolean;
  flaggedSandbagging: boolean;
  // свойства из предыдущей модели
  penalty: { fairPlay: number };
  isDisqualification: boolean;
  disqualification: string | null;
  disqualificationDescription: string | null;
  isDidNotFinish: boolean;
  category: string;
  categoryCurrent: string;
  isUnderChecking: boolean;
  addedManually: boolean;
  cpBestEfforts: TCriticalPowerBestEfforts[];
  // CP на интервалах из протокола Zwift (до пересчёта по FIT-файлу).
  cpBestEffortsProtocol: TCriticalPowerBestEfforts[];
  points: TStageResultPoints | null;
  profileDataMain?: ProfileDataInResultWithId;
  finishersCount: TFinishersCount;
}

// CP на интервалах.
export type TCriticalPowerBestEfforts = {
  watts: number;
  wattsKg: number;
  cpLabel: string;
  duration: number;
};
//
//
export interface SignedRidersSchema {
  subgroup: Types.ObjectId;
  id: number;
  firstName: string;
  lastName: string;
  male: boolean;
  countryAlpha3: string;
  countryCode: number;
  imageSrc: string;
  age: number;
  height: number;
  weight: number;
  subgroupLabel: string;
  team?: Types.ObjectId;
}
//
//
export interface TokenSchema {
  token: string;
  username: string;
  importance: string;
}

//
//
export interface LogsErrorSchema {
  timestamp: number; // время создания ошибки
  type?: string; // тип (имя) ошибки
  message: string; // краткое описание
  stack?: string; // стэк ошибки
  config?: unknown; // конфигурация при Axios ошибке
  responseData?: string; // ответ при ошибке Axios
  requestData?: string; // метод и адрес запроса при ошибке Axios
  errorCode?: string; // код ошибки (Node, Mongo, Axios)
  cause?: string; // причина ошибки (error.cause)
  errorsDetails?: string; // детали ошибки (например, ошибки валидации Mongoose)

  // Контекст HTTP-запроса, в котором произошла ошибка.
  requestId?: string; // идентификатор запроса (заголовок X-Request-Id)
  source?: string; // источник: http, express, cron, worker, background
  method?: string; // HTTP-метод запроса
  url?: string; // полный путь запроса с query-параметрами
  route?: string; // шаблон маршрута (какая ручка обрабатывала запрос)
  params?: string; // параметры маршрута (JSON)
  query?: string; // query-параметры (JSON)
  body?: string; // тело запроса (JSON, чувствительные поля скрыты)
  userId?: string; // идентификатор пользователя
  ip?: string; // IP-адрес клиента
  userAgent?: string; // User-Agent клиента
  contentType?: string; // Content-Type запроса
  statusCode?: number; // код ответа, который получил клиент
  durationMs?: number; // сколько времени заняла обработка до ошибки
}

/**
 * Схема клуба в котором создается Эвент
 */
export type ClubSchema = TClubZwift;

export type TClubZwift = {
  id: string; // id клуба в Звифте
  images: {
    icon: string; // ссылка (url) на иконку клуба
    event: string; // ссылка (url) на постер к создаваемому Эвенту
    club_large: string; // ссылка (url) на постер клуба
  };
  organizer: Types.ObjectId; // id организатора заездов
  name: string; // название клуба;
  tagline: string; // полное название клуба;
  description: string; // описание клуба;
  moderators?: Types.ObjectId[]; // модераторы клуба;
  createdAt: Date;
  updatedAt: Date;
};

/**
 * Организатора заезда, у организатора может быть несколько клубов
 */
export type TOrganizer = {
  _id?: Types.ObjectId;
  isPublished: boolean; // Флаг активности организатора, отображать или нет его в списке.
  creator: Types.ObjectId; // модераторы клуба;
  botZwift: TOrganizerBotZwift; // Бот, модерирующий в клубе Звифта.
  name: string; // название организатора;
  shortName: string; // Короткое название;
  urlSlug: string;
  logoFileInfo?: TFileMetadataForCloud; // Объект с URL с разными размерами изображений лого.
  posterFileInfo?: TFileMetadataForCloud; // Объект с URL с разными размерами изображений постера.
  mission?: string; // Цель Организатора;
  description?: string; // описание Организатора;
  clubMain?: string; // id клуба организатора в Zwift.
  telegram?: TTelegram;
  website?: string; // Url на сайт организатора.
  contact?: {
    email?: string;
    phone?: string;
  };
  country?: string; // Страна организатора. RU, BY, KZ и т.д.
  socialLinks?: TSocialLinks;
  createdAt: string;
  updatedAt: string;
};
export type TTelegram = {
  group?: string; // Url на группу в Телегам.
  channel?: string; // Url на канал в Телегам.
};
export type TSocialLinks = {
  vk?: string;
  facebook?: string;
  twitter?: string;
  instagram?: string;
  youtube?: string;
};
export type TFileMetadataForCloud = {
  baseName: string; // Базовое имя файла без .
  originalExtension: string; // Исходное расширение файла (например, jpg, png).
  optimizedExtension: string; // Расширение для оптимизированных файлов (например, webp).
  availableSizes: TAvailableSizes[];
};
// Названия для размеров изображений.
export type TAvailableSizes = 'original' | 'large' | 'medium' | 'small' | 'xLarge';

// !!! Оптимизировать, использовать везде TOrganizer
export type OrganizerSchema = TOrganizer & Document;
/**
 * Данные бота-модератора из звифта. Бот будет вносить изменения в Эвенты клуба.
 * Хранить email/password или token.
 */
export type TOrganizerBotZwift =
  | { token: string; email?: never; password?: never } // token обязателен, email и password не должны быть заданы
  | { token?: never; email: string; password: string }; // email и password обязаны быть заданы, token не может быть

/**
 * Описание типа для метрик спортсмена.
 */
export type TMetrics = {
  racingScore: number; // Очки в гонках.
  weightInGrams: number; // Вес в кг.
  heightInCentimeters: number; // Рост в см.
};

/**
 * Описание типа для документа MongoDB, представляющего метрики на определенную дату.
 */
export type TRiderDailyMetric = {
  _id: mongoose.Types.ObjectId;
  zwiftId: number; // Идентификатор райдера в Zwift.
  date: Date; // Дата записи метрик
  metrics: TMetrics;
};

/**
 * Описание типа для документа MongoDB, представляющего метрики на определенную дату.
 */

export type TRiderBannedSchema = Document & TRiderBanned;
export type TRiderBanned = {
  zwiftId: number; // Идентификатор райдера в Zwift.
  bannedReason: {
    code: TBanCode;
    description: string;
  };
  adminId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};
// Извлечение всех значений `code`:
const banCodes = bans.map((ban) => ban.code);
// Создание типа для `code`:
export type TBanCode = (typeof banCodes)[number];

/**
 * Тип, описывающий серию или тур соревнований.
 *
 * По умолчанию в сериях с отдельными результатами этапов финишные протоколы только с
 * делением на группы. При появлении новых типов серий добавить алгоритм или свойство определяющее
 * это для расчета finishersCount в результатах этапа.
 */
export type TSeries = {
  _id?: Types.ObjectId; // Уникальный идентификатор серии.
  useStageResults: boolean; // Формируются дополнительные результаты для серий, по которым идет классификация.
  dateEnd: Date; // Дата окончания серии.
  dateStart: Date; // Дата начала серии.
  description?: string; // Полное описание серии.
  hasGeneral: boolean; // Есть ли общий зачет в серии.
  hasTeams: boolean; // Подсчет командного зачета.
  isFinished: boolean; // Флаг завершения серии.
  riderCategoryRule?: TRiderCategoryRuleType; // Типы правил пересчета таблиц, если изменилась категория радера после первого этапа (в последующих) серии.
  requiredForGeneralRule?: TRequiredForGeneralRuleType; // Алгоритм выбора обязательных этапов для ГК; если не задан, используются флаги этапов requiredForGeneral.
  categoriesWithRange?: TCategoriesWithRange[]; // Категории в серии и правила их присвоения. Если нет, то категории по Звифту.
  racingScoreRange?: TRacingScoreRange[]; // Категоризация по рейтинговым очкам.
  logoFileInfo?: TFileMetadataForCloud; // Объект с URL логотипа (разные размеры).
  mission?: string; // Цель или миссия серии.
  name: string; // Название серии заездов.
  organizer: mongoose.Schema.Types.ObjectId; // Организатор серии (ссылка на объект в базе).
  scoringTable: mongoose.Schema.Types.ObjectId; // Ссылка на документ с расчетом очков за места в протоколе.
  racePointsTable?: mongoose.Schema.Types.ObjectId | null; // Таблица начисления очков личного зачета.
  segmentPointsTable?: mongoose.Schema.Types.ObjectId | null; // Таблица начисления очков сегментных зачётов (спринт/гора).

  posterFileInfo?: TFileMetadataForCloud; // Объект с URL постера (разные размеры).
  prizes?: string; // Описание призов (если есть).
  rules?: string; // Описание правил серии (может быть ссылкой).
  scoringAlgorithms: TScoringAlgorithm; // Алгоритмы построения таблиц результатов.
  stages: TSeriesStage[]; // Список этапов с нумерацией.
  type: TSeriesType; // Тип серии.
  urlSlug: string; // Уникальный URL-идентификатор (например, для генерации ссылки "/series/my-series").
  gcResultsUpdatedAt?: Date; // Обновление результатов генеральной классификации.
  importanceLevel?: TImportanceCoefficientsLevels; // Уровень важности серии для расчета очков.
  finishTimeLimitOnStage?: TFinishTimeLimitOnStage; // Правило лимита финишного времени на этапе серии.
  timeGapThresholdSeconds: number; // Пороговое значение разрыва (в секундах) для применения правила одинакового времени при групповом финише.
};

/**
 * Тип, описывающий алгоритм начисления очков для серии или тура.
 */
export type TScoringAlgorithm = {
  _id?: mongoose.Schema.Types.ObjectId; // Уникальный идентификатор алгоритма.
  name: string; // Название алгоритма, например "Обычная серия".
  description?: string; // Описание алгоритма начисления очков.
  organizer: mongoose.Schema.Types.ObjectId; // Организатор, которому принадлежит алгоритм.
};

/**
 * Возможные типы серии соревнований.
 */
export type TSeriesType = (typeof SERIES_TYPES)[number];

/**
 * Этап серии соревнований.
 */
export type TSeriesStage = {
  event: Types.ObjectId; // Ссылка на документ заезда (этапа).
  order: number; // Номер этапа в серии.
  label?: string; // Название этапа, если нет номера или равен 0.
  hasResults: boolean; // Есть хоть один результат этапа. Обновляется после запроса на создание результатов этапа.
  resultsUpdatedAt?: Date;
  includeResults: boolean; // Учитывать результаты этапа в серии.
  requiredForGeneral: boolean; // Обязателен для попадания в генеральную классификацию.
  disableTimeGapRule?: boolean; // Отключено правило общего времени для финишировавших райдеров, попавших в разрешенный временной разрыв.
  raceMode?: TStageRaceMode; // Режим расчёта заездов этапа: combined — общая таблица, separate — отдельные протоколы.
  checkCategoryInName?: boolean; // Проверять категорию в имени райдера на соответствие категории заезда.
};

export type TStageRaceMode = (typeof STAGE_RACE_MODES)[number];

/**
 * Таблица начисления очков для гонки или серии гонок.
 */
export type TScoringTable = {
  _id?: mongoose.Schema.Types.ObjectId; // Уникальный идентификатор таблицы очков.
  createdBy: mongoose.Schema.Types.ObjectId; // Ссылка на создателя таблицы (организатора или администратора).
  name: string; // Название таблицы начисления очков.
  entries: TScoringEntry[]; // Список правил начисления очков в зависимости от занятого места.
};

/**
 * Запись в таблице начисления очков (для конкретного места).
 */
export type TScoringEntry = {
  rank: number; // Место, занятое в гонке (1 — победитель, 2 — второе место и т. д.).
  points: number; // Количество начисляемых очков за это место.
};

/**
 * Конфиг (название) для финишного протокола. Сама логика формирования финишного протокола будет
 * захардкожена для каждого конфига (name).
 * У организатора в списке выбора конфига будут отображаться два стандартных и его конфиги.
 */
export type TFinishProtocolConfig = {
  _id?: Types.ObjectId;
  organizer: Types.ObjectId;
  name: string;
  displayName: string; // Название, отображаемое в select на клиенте.
  description: string;
  isDefault: boolean; // При true отображается у всех организаторов.
  createdAt: Date;
  updatedAt: Date;
};

// Общий тип для очковых зачётов.
type TPointsResult = {
  stageNumber: number; // Порядковый номер сегмента в заезде.
  place: number; // Место райдера на сегменте.
  points: number; // Количество начисленных очков.
  multiplier: number; // Множитель очков, если он применяется. По умолчанию 1.
  segment?: string; // Название сегмента (спринтерского или горного).
};

// Тип для спринтерского зачёта.
export type TSprintPoints = TPointsResult & {
  sprint: number; // Идентификатор спринтерского участка.
};

// Тип для горного зачёта.
export type TMountainPoints = TPointsResult & {
  mountain: number; // Идентификатор горного участка.
};

export type TStageResultPoints = {
  finishPoints?: number; // Очки за финишное место в гонке.
  sprintPoints?: TSprintPoints[]; // Очки за спринтерские участки.
  mountainPoints?: TMountainPoints[]; // Очки за горные участки.
  zpruFinishPoints?: number; // Очки рейтинга сайта zwiftpower.ru за заезд.
  personalPoints?: number | null; // Личные очки за место согласно таблице очков серии.
  bonus?: number; // Дополнительные очки за участие или активность.
};

/**
 * Тип для результата райдера в рамках серии.
 */
export type TStageResult = {
  _id?: Types.ObjectId;
  series: Types.ObjectId;
  order: number; // Номер этапа серии.
  eventId: number; // ID Эвента в Zwift.
  profileId: number; // Zwift ID райдера.
  profileData: ProfileDataInResult; // Данные райдера из заезда.
  cpBestEfforts: TCriticalPowerBestEfforts[]; // CP на интервалах.

  rank: TRaceRank;
  // durationInMillisecondsWithPenalties?: number; // Время с учетом штрафов.
  finishTimeClassification: TFinishTimeClassification | null; // Финишное классификационное время у учетом правила общего времени при попадании в допустимый разрыв. Расчет между участниками одной группы.
  activityData: {
    durationInMilliseconds: number; // Финишный результат заезда.
    subgroupLabel: TZwiftCategory;
    segmentDistanceInCentimeters: number;
    segmentDistanceInMeters: number;
    elevationInMeters: number;
    calories: number;
    endDate: string;
  };
  gapsInCategories: TGapsInCategories; // Финишные гэпы для категорий и для абсолюта.
  category: TRaceSeriesCategories | null; // Категория на этапе по которой идет классификация. null - не определена категория в случае собственных категорий в серии, а расчет не подходит под эти категории.
  categoryInRace: TRaceSeriesCategories | null; // Серийная категория, с которой начинался этап. Группа из события (A-E) хранится в activityData.subgroupLabel.
  finishersCount: TFinishersCount;
  modifiedCategory?: {
    value: TRaceSeriesCategories | null;
    previousCategory?: TRaceSeriesCategories | null;
    stageOrder?: number;
    moderator?: Types.ObjectId;
    modifiedAt: Date;
    reason?: string;
  };
  excludedFromGC?: boolean; // Результат этапа не учитывается в генеральной классификации (при изменении категории с текущего этапа).
  points: TStageResultPoints | null;
  disqualification: TDisqualification | null;
  timePenalty: TStageTimePenalty[] | null;
  finishTimeCorrection?: TStageFinishTimeCorrection | null;
  teamSquadAtRace: Types.ObjectId | null; // Опционально: состав команды в рамках серии.
  sensorData: {
    avgWatts: number;
    heartRateData: { avgHeartRate: number; heartRateMonitor: boolean };
    pairedSteeringDevice?: boolean;
    powerType?: 'POWER_METER' | string;
    trainerDifficulty?: number;
  };
  finishTimeLimit: {
    isOutside: boolean; // Результат не уложился в лимит финишного времени.
    exceededMilliseconds: number; // На сколько миллисекунд превышен лимит.
  };
  finalDurationInMilliseconds: number; // Итоговое классификационное время с учетом всех модификаций.
  addedByModerator?: boolean; // Добавлено модератором.
  createdAt: Date;
  updatedAt: Date;
};

/**
 * Тип, описывающий место райдера в разных категориях.
 */
export type TRaceRank = {
  category: number; // Место в категории.
  absolute: number; // Место в абсолюте.
};

/**
 * Коды статусов дисквалификации / не-старт / не-финиш и т.п.
 */
export type TDisqualificationLabel = (typeof DISQUALIFICATION_LABELS)[number];
/**
 * DSQ  Disqualified (Синоним) — Дисквалифицирован.
 * DNF  Did Not Finish — Не финишировал.
 * DNS  Did Not Start — Не стартовал.
 * OUT  Out of Classification — Вне зачёта / Не выполнены условия.
 * LMT  Limit Time — Превышен лимит времени.
 * LAP  Lapped — Обогнан на круг / Снят с гонки.
 * NP   No Placement / Not Placed — Без места / Не имеет итогового места.
 * MRS  Missing Required Stage — Не завершён обязательный этап серии.
 * MC   Mixed Categories — На этапах разные категории участия. Для зачёта необходимо проехать
 *   все обязательные этапы в одной категории.
 * UNC  Undefined Category — Не определена категория в Серии.
 */

export type TDisqualification = {
  // status: boolean; // Флаг: активна ли дисквалификация/отсутствие в зачёте
  label: TDisqualificationLabel; // Краткий код статуса (2–3 заглавные буквы).
  reason?: string; // Подробное описание причины
  moderator?: Types.ObjectId; // Если нет _id, значит автоматически, согласно правилам
  modifiedAt?: Date;
};

export type TStageTimePenalty = {
  reason: string; // Причина штрафа.
  timeInMilliseconds: number; // Время штрафа.
  moderator?: Types.ObjectId; // Если нет _id, значит автоматически, согласно правилам
  modifiedAt?: Date;
};

/**
 * Корректировка финишного времени результата этапа.
 * Знаковая дельта: положительная увеличивает время, отрицательная уменьшает.
 */
export type TStageFinishTimeCorrection = {
  timeInMilliseconds: number;
  reason: string;
  moderator?: Types.ObjectId;
  modifiedAt: Date;
};

/**
 * Отрывы между участником результата и лидером, предыдущим в абсолюте и категориях.
 */
export type TGapsInCategories = {
  category: TGap | null; // null если был дисквалифицирован.
  absolute: TGap | null; // null если был дисквалифицирован.
};
export type TGap = { toLeader: number | null; toPrev: number | null }; // null если райдер является лидером и никого нет впереди.

/**
 * Тип, описывающий запись в генеральной классификации тура (Tour GC) для MongoDB.
 * Хранит информацию о позиции райдера в серии заездов, общем времени, статусе дисквалификации
 * и результатах по каждому этапу.
 *
 * TODO: Если команды состоят из стандартных команд, не из составов teamSquadAtRace,
 * то необходим контроль/запрет на изменение команды участником в течении серии.
 * Или при смене команды исключение последующих результатов.
 */
export type TSeriesClassification = {
  _id?: Types.ObjectId; // MongoDB ID (опционально, если документ ещё не создан).
  seriesId: Types.ObjectId; // _id серии из БД.
  rank: TRaceRank | null; // Итоговое место в классификации.
  profileId: number; // ZwiftId райдера.
  finalCategory: TRaceSeriesCategories | null; // Категория, по которой райдер участвует в зачёте и рассчитывается rank. Выставляется автоматически согласно правилам серии.
  totalFinishPoints: number; // Суммарные очки (для серии с подсчётом очков).
  totalTimeInMilliseconds: number; // Общее время за все завершённые этапы (в миллисекундах).
  stagesCompleted: number; // Количество завершённых этапов.
  disqualification: TDisqualification | null; // Статус дисквалификации.
  teamSquadAtRace: Types.ObjectId | null; // Опционально: состав команды в рамках серии.
  gapsInCategories: TGapsInCategories; // Финишные гэпы для категорий и для абсолюта.
  totalDistanceInMeters: number; // Общее расстояние за все этапы.
  totalElevationInMeters: number; // Общий набор высоты за все этапы.
  totalCalories: number; // Общий набор калорий за все этапы.
  stages: TGCRiderStage[]; // Массив этапов, на которых участвовал райдер.
  // stages: {
  //   category: TRaceSeriesCategories | null; // Итоговая категория, после модерации (если была).
  //   stageOrder: number; // Порядковый номер этапа в туре.
  //   durationInMilliseconds: number; // Время прохождения этапа (в миллисекундах). 0 - райдер не финишировал на данном этапе.
  //   distanceInMeters: number; // Пройденное расстояние на этапе.
  //   elevationInMeters: number; // Набор высоты за этап.
  //   calories: number; // Калории за этап.
  //   finishPoints: number; // Заработанные финишные очки за этап.
  //   // includeInTotal: boolean; // Флаг, указывающий, влияет ли этап на суммарные очки.
  //   profileData: ProfileDataInResult;
  // }[]; // Массив этапов, на которых участвовал райдер.
  createdAt: Date;
  updatedAt: Date;
};

/**
 * Удаленный (заблокированный) zwiftId.
 * Для исключение запросов данных с Zwift API для этих id.
 */
export type TInvalidZwiftIdDocument = TInvalidZwiftId & Document;
export type TInvalidZwiftId = {
  zwiftId: number; // Сам id, который вернул ошибку.
  reason?: string; // Опционально: причина (например "deleted", "banned").
  lastCheckedAt: Date; // Когда в последний раз проверяли.
  createdAt: Date; // Когда впервые поймали ошибку.
};

/**
 * Команда.
 */
export type TTeam = {
  _id: Types.ObjectId;
  creator: Types.ObjectId; // Создатель (владелец);
  name: string; // Название.
  shortName: string; // Короткое название.
  urlSlug: string;
  status: 'active' | 'closed'; // Состояние команды: активна или расформирована.
  closedAt?: Date | null; // Дата расформирования команды.
  logoFileInfo?: TFileMetadataForCloud; // Объект с URL с разными размерами изображений лого.
  posterFileInfo?: TFileMetadataForCloud; // Объект с URL с разными размерами изображений постера.
  mission?: string; // Цель.
  description?: string; // Описание.
  telegram?: TTelegram;
  website?: string;
  contact?: {
    email?: string;
  };
  country?: string; // Страна организатора. RU, BY, KZ и т.д.
  socialLinks?: TSocialLinks;
  zwiftClubId?: string;
  pendingRiders: {
    user: Types.ObjectId;
    requestedAt: Date; // Дата подачи заявки.
  }[];
  bannedRiders: {
    user: Types.ObjectId;
    reason?: string; // Причина блокировки.
    bannedAt: Date; // Дата блокировки.
  }[];
  appearance?: {
    badgeBackground?: string; // фон плашки с названием (например, "#1E1E1E")
    badgeTextColor?: string; // цвет текста на плашке
    pageBackground?: string; // фон страницы команды
    accentColor?: string; // акцентный цвет (кнопки, ссылки и т.д.)
  };
  createdAt: Date;
  updatedAt: Date;
};

/**
 * Член команды.
 */
export type TTeamMember = {
  _id: Types.ObjectId;
  team: Types.ObjectId; // Команда в которой состоит райдер.
  user: Types.ObjectId;
  role?: TTeamRole;
  specialization?: TTeamSpecialization;
  createdAt: Date;
  updatedAt: Date;
};

/**
 * Внутренние сообщения (оповещения) о событиях на сайте.
 */
export interface TServiceMessage {
  _id: Types.ObjectId;
  recipientUser: Types.ObjectId;
  initiatorUser?: Types.ObjectId;
  type: TServiceMessageType;
  title: string;
  text: string;
  entityUrl?: string;
  externalEntityUrl?: string;
  entityLogo?: string;
  isRead: boolean;
  createdAt: Date;
}

/**
 * Опрос/голосование.
 */
export type TPoll = {
  _id: Types.ObjectId; // ID опроса.
  creator: Types.ObjectId; // ID создателя голосования.
  title: string; // Заголовок опроса.
  options: TPollOption[]; // Варианты ответа.
  isAnonymous: boolean; // Анонимное голосование.
  multipleAnswersAllowed: boolean; // Возможность выбрать несколько вариантов.
  startDate: Date; // Дата начала опроса.
  endDate: Date; // Дата окончания опроса.
  entityId?: Types.ObjectId; // ID Сущности для которой создано голосование. Без ID общие голосования.
  createdAt: Date; // Дата создания записи.
  updatedAt: Date; // Дата обновления записи.
};

/**
 * Ответ конкретного пользователя в голосовании.
 */
export type TPollAnswer = {
  _id: Types.ObjectId; // ID ответа.
  poll: Types.ObjectId; // ID опроса.
  user: Types.ObjectId; // ID пользователя.
  selectedOptionIds: number[]; // Список выбранных вариантов (optionId).
  createdAt: Date; // Дата создания записи.
  updatedAt: Date; // Дата обновления записи.
};

// /**
//  * Таблица начисления очков, используемая организаторами гонок.
//  */
// export type TRacePointsTable = {
//   _id: Types.ObjectId; // Уникальный идентификатор таблицы (автоматически создаётся Mongoose).
//   name: string; // Название таблицы (например, "Zwift Power Standard").
//   organizer: Types.ObjectId; // Ссылка на _id организатора, который создал эту таблицу.
//   description?: string; // (Опционально) описание таблицы и принципов начисления очков.
//   rules: TRacePointsRule[]; // Массив правил начисления очков, в порядке мест.
//   fallbackPoints?: number; // Очки для всех мест, не указанных в rules
//   isDefault: boolean; // Если true — таблица доступна всем организаторам.
//   createdAt: Date; // Дата создания таблицы.
//   updatedAt: Date; // Дата последнего обновления таблицы.
// };

/**
 * Таблица сезонного рейтинга команд.
 */
export type TTeamSeasonRating = {
  _id: Types.ObjectId;
  team: Types.ObjectId; // Ссылка на команду.
  season: string; // 2024-2025, 2025-2026 и.т.д.
  rank: number; // Место команды в таблице рейтинга.
  points: number; // Командные очки за сезон.
  eventsIds: Types.ObjectId[]; // _id Эвентов в БД;
  seriesIds: Types.ObjectId[]; // _id Серий в БД;
  createdAt: Date; // Дата создания записи.
  updatedAt: Date; // Дата обновления записи.
};

/**
 * Тип тяжёлой задачи обновления данных, выполняемой в отдельном процессе zp-worker.
 * - signed: обновление параметров заезда и зарегистрированных участников;
 * - results: обновление результатов заезда;
 * - rating: пересчёт рейтинга команд сезона (низкий приоритет).
 */
export type TUpdateJobType = 'signed' | 'results' | 'rating';

/**
 * Статус задачи обновления.
 */
export type TUpdateJobStatus = 'pending' | 'running' | 'done' | 'error';

/**
 * Задача обновления данных заезда из очереди zp-worker.
 */
export type TUpdateJob = {
  type: TUpdateJobType;
  eventId: number;
  requestedBy?: string;
  status: TUpdateJobStatus;
  isActive: boolean; // true для задач в статусах pending и running.
  priority: number;
  attempts: number;
  message?: string;
  error?: string;
  startedAt?: Date;
  finishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
};

/**
 * Блокировка обновления сущности (общая для zp-server, zp-worker и zp-update).
 * Пока lockedUntil в будущем, обновление этой сущности не запускается.
 */
export type TUpdateLock = {
  key: string; // Например, results:5325771.
  lockedUntil: Date;
  jobId?: string;
  createdAt: Date;
  updatedAt: Date;
};

/**
 * Сегмент Zwift (справочник, сохраняется в БД на случай недоступности API Zwift).
 */
export interface TSegment {
  _id: Types.ObjectId;
  id: string; // Id сегмента (signed int64 строкой).
  name: string | null; // Название сегмента.
  direction: string | null; // forward | reverse.
  worlds: number[]; // Id миров Zwift, где встречается сегмент.
  order: number; // Порядок сегмента в справочнике игры Zwift.
  onRoutes: number[]; // Id маршрутов, на которых встречается сегмент.
  distanceInKilometers: number | null; // Длина сегмента, км.
  elevationGainInMeters: number | null; // Набор высоты на сегменте, м.
  avgInclineInPercent: number | null; // Средний уклон, %.
  type: 'sprint' | 'climb' | 'lap' | 'segment' | null; // Тип сегмента.
  jerseyName: string | null; // Название джерси сегмента из справочника Zwift.
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Результат прохождения сегмента атлетом в заезде.
 * Документ = одно прохождение (атлет × сегмент × прохождение).
 */
export interface SegmentResultSchema {
  _id: Types.ObjectId;
  eventId: number; // Id заезда в Zwift.
  eventStart?: Date | null; // Дата старта заезда (TTL 90 дней и окно наград).
  segmentId: string; // Id сегмента (int64 строкой).
  segmentName: string | null; // Название сегмента на момент заезда.
  segmentOrder: number; // Порядок сегмента в справочнике Zwift.
  profileId: number; // Id атлета в Zwift.
  male?: boolean | null; // Пол атлета из справочника Rider.
  firstName: string | null; // Имя атлета на момент заезда.
  lastName: string | null; // Фамилия атлета на момент заезда.
  subgroupLabel?: string | null; // Категория (подгруппа) заезда атлета.
  attempt?: number; // Сквозной номер прохождения сегмента атлетом (1, 2, 3…).
  lap: number; // Номер круга заезда, на котором пройден сегмент.
  pass?: number; // Номер прохождения сегмента внутри круга (1…passCount).
  passCount?: number; // Сколько раз сегмент встречается на одном круге маршрута.
  ts: number; // Серверное время прохождения (мс).
  elapsedMs: number; // Время на сегменте (мс).
  avgPower: number | null;
  weightGrams: number | null;
  activityId: string | null; // Id активности (uint64 строкой).
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Зимние украшения сайта (скины).
 */
export type TWinterSkins = {
  snow: boolean; // Снегопад поверх страниц.
  santaHat: boolean; // Шапка Деда Мороза на логотипе.
  christmasTree: boolean; // Ёлочка в футере.
};

/**
 * Глобальные настройки сайта.
 */
export type TSiteSettings = {
  winterSkins: TWinterSkins;
};

export type TSiteSettingsDocument = TSiteSettings & { key: string } & Document;
