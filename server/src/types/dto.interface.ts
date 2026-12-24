// types
import {
  ProfileDataInResult,
  RiderProfileSchema,
  TFinishProtocolConfig,
  TOrganizer,
  TPoll,
  TSeries,
  TStageResult,
  TTeam,
  TTeamMember,
  ZwiftEventSubgroupSchema,
} from './model.interface.js';
import {
  TEventForMailingPreviewDB,
  TEventsForSeriesResponseDB,
  TGeneralClassificationDB,
  TOrganizerSeriesAllResponseDB,
  TSeriesAllPublicResponseDB,
  TSeriesOnePublicResponseDB,
} from './mongodb-response.types.js';
import { TUserAnonymized, TUserWithFLLZ } from './poll.types.js';
import { TTeamLeaderboard } from './team.types.js';
import { EventWithSubgroup, TRaceSeriesCategories } from './types.interface.js';

/**
 * Данные Организатора основные и модерируемые клубы для клиента.
 */
export type TOrganizerMainDto = {
  organizer: Omit<
    TOrganizer,
    | '_id'
    | 'createdAt'
    | 'updatedAt'
    | 'botZwift'
    | 'creator'
    | 'logoFileInfo '
    | 'posterFileInfo'
  > & {
    organizerId: string;
    logoUrls: Record<string, string> | undefined;
    posterUrls: Record<string, string> | undefined;
  };
  clubs: { name: string; id: string }[];
};

/**
 * Данные Эвента с подгруппами для расписания для клиента.
 */
export type TEventWithSubgroupDto = Omit<EventWithSubgroup, 'organizerId' | 'seriesId'> & {
  seriesId: Pick<TSeries, '_id' | 'name' | 'urlSlug'> & {
    logoFileInfo?: Record<string, string>;
  };
  organizerId: {
    logoUrls?: Record<string, string>;
    _id: string;
    name: string;
    shortName: string;
    urlSlug: string;
  };
};

/**
 * DTO данных по Эвентам организатора для добавления/удаления в Серию.
 */
export type TEventsForSeriesDto = Omit<TEventsForSeriesResponseDB, '_id'> & { _id: string };

/**
 * DTO данных по Сериям для организатора.
 */
export type TOrganizerSeriesAllDto = Omit<
  TOrganizerSeriesAllResponseDB,
  '_id' | 'dateStart' | 'dateEnd' | 'logoUrls' | 'posterUrls' | 'stages' | 'riderCategoryRule'
> & {
  _id: string;
  stages: TStageClient[];
  dateStart: string;
  dateEnd: string;
  logoUrls: Record<string, string> | undefined;
  posterUrls: Record<string, string> | undefined;
};

// Данные Этапа для клиента.
type TStageClient = {
  _id: string;
  eventStart: string;
  name: string;
  order: number;
  raceMode?: 'combined' | 'separate';
  checkCategoryInName?: boolean;
};

/**
 * DTO данных по Сериям для организатора.
 */
export type TOrganizerSeriesOneDto = Omit<
  TSeries,
  | '_id'
  | 'dateStart'
  | 'dateEnd'
  | 'logoUrls'
  | 'posterUrls'
  | 'stages'
  | 'racePointsTable'
> & {
  _id: string;
  stages: TStageClient[];
  dateStart: string;
  dateEnd: string;
  logoUrls: Record<string, string> | undefined;
  posterUrls: Record<string, string> | undefined;
  racePointsTable: string | null;
  racePointsTableName: string | null;
  requiredForGeneralRuleName: string | null;
};

/**
 * DTO данных по Сериям для организатора.
 */
export type TSeriesAllPublicDto = Omit<
  TSeriesAllPublicResponseDB,
  | '_id'
  | 'dateStart'
  | 'dateEnd'
  | 'logoUrls'
  | 'posterUrls'
  | 'stages'
  | 'scoringTable'
  | 'scoringAlgorithms'
> & {
  _id: string;
  stages: {
    _id: string;
    id: number;
    eventStart: string;
    name: string;
    order: number;
  }[];
  dateStart: string;
  dateEnd: string;
  logoUrls: Record<string, string> | undefined;
  posterUrls: Record<string, string> | undefined;
};

// Объявляем тип для группы
export type TGroupedSeriesForClient = {
  upcoming?: TSeriesAllPublicDto[];
  ongoing?: TSeriesAllPublicDto[];
  completed?: TSeriesAllPublicDto[];
};

/**
 * DTO данных запрашиваемой Серии заездов для публичного доступа.
 */
export type TSeriesOnePublicDto = Omit<
  TSeriesOnePublicResponseDB,
  | '_id'
  | 'organizer'
  | 'stages'
  | 'dateStart'
  | 'dateEnd'
  | 'logoUrls'
  | 'posterUrls'
  | 'racePointsTable'
> & {
  _id: string;
  organizer: {
    _id: string;
    name: string;
    shortName: string;
    logoFileInfo: Record<string, string> | undefined;
  };
  stages: {
    _id: string;
    id: number;
    order: number;
    name?: string;
    eventStart: string;
    started?: boolean;
    hasResults?: boolean;
    includeResults: boolean;
    raceMode?: 'combined' | 'separate';
    checkCategoryInName?: boolean;
  }[];
  dateStart: string;
  dateEnd: string;
  logoUrls: Record<string, string> | undefined;
  posterUrls: Record<string, string> | undefined;
  racePointsTable: string | null;
  racePointsTableName: string | null;
  requiredForGeneralRuleName: string | null;
  seriesResults: unknown;
  orderedStages: number[]; // Отсортированный список номеров этапов.
};

/**
 * DTO данных этапов запрашиваемой Серии заездов для публичного доступа.
 */
export type TStagesPublicDto = {
  _id: string;
  id: number;
  eventStart: string;
  name: string;
  imageUrl: string;
  typeRaceCustom: string;
  eventType: string;
  rulesSet: string[];
  tags: string[];
  started: boolean;
  cullingType: string;
  categoryEnforcement: boolean;
  logoFileInfo: Record<string, string> | undefined;
  order: number;
  eventSubgroups: Pick<
    ZwiftEventSubgroupSchema,
    | 'id'
    | 'mapId'
    | 'routeId'
    | 'durationInSeconds'
    | 'distanceInMeters'
    | 'laps'
    | 'distanceSummary'
    | 'eventSubgroupStart'
    | 'subgroupLabel'
    | 'tags'
    | 'totalEntrantCount'
  >[];
};

/**
 * DTO данных конфигурации финишного протокола.
 */
export type TFinishProtocolConfigDto = Omit<
  TFinishProtocolConfig,
  '_id' | 'organizer' | 'createdAt' | 'updatedAt'
> & {
  _id: string;
  organizer: string;
  createdAt: string;
  updatedAt: string;
  organizerName: string;
};

/**
 * DTO получения результатов этапа серии.
 */
export type StageResultDto = Omit<
  TStageResult,
  | '_id'
  | 'series'
  | 'teamSquadAtRace'
  | 'createdAt'
  | 'updatedAt'
  | 'modifiedCategory'
  | 'timePenalty'
  | 'finishTimeCorrection'
> & {
  _id: string;
  series: string;
  teamSquadAtRace: string | null;
  wattsPerKg: number;
  modifiedCategory: {
    value: TRaceSeriesCategories | null;
    previousCategory?: TRaceSeriesCategories | null;
    stageOrder?: number;
    moderator?: { username: string };
    modifiedAt: Date;
    reason?: string;
  };
  timePenalty:
    | {
        reason: string;
        timeInMilliseconds: number;
        moderator?: { username: string };
        modifiedAt: Date;
    }[]
    | null;
  finishTimeCorrection?:
    | {
        timeInMilliseconds: number;
        reason: string;
        moderator?: { username: string };
        modifiedAt: Date;
      }
    | null;
};

export type StageResultsDto = {
  results: StageResultDto[];
  resultsUpdatedAt?: string;
};

/**
 * DTO получения результатов этапа серии.
 */
export type TGeneralClassificationDto = {
  results: (Omit<TGeneralClassificationDB, '_id' | 'createdAt' | 'updatedAt' | 'stages'> & {
    _id: string;
    stages: TStageWithoutProfileData[];
    profileData: ProfileDataInResult;
  })[];
  gcResultsUpdatedAt?: string;
};

export type TStageWithoutProfileData = Omit<
  TGeneralClassificationDB['stages'][number],
  'profileData'
>;

export type TTeamForListDto = Pick<TTeam, 'name' | 'shortName' | 'urlSlug'> & {
  _id: string;
  logoUrls?: Record<string, string>;
  posterUrls?: Record<string, string>;
  description?: string;
  totalMembers: number;
};

export type TTeamPublicDto = Omit<
  TTeam,
  | 'creator'
  | 'pendingRiders'
  | 'bannedRiders'
  | 'createdAt'
  | 'updatedAt'
  | 'logoFileInfo'
  | 'posterFileInfo'
  | '_id'
> & {
  _id: string;
  logoUrls?: Record<string, string>;
  posterUrls?: Record<string, string>;
};

export type TTeamMemberPublicDto = {
  rider?: RiderProfileSchema;
} & Pick<TTeamMember, 'role' | 'specialization' | 'createdAt'> & {
    _id: string;
    userId: string;
  };

export type TPendingRiderDto = RiderProfileSchema & {
  _id: string;
  userId: string;
  requestedAt: string;
};
export type TBannedRiderDto = RiderProfileSchema & {
  _id: string;
  bannedAt: string;
  userId: string;
  bannedReason?: string;
};

export type TEventForMailingPreviewDto = Omit<
  TEventForMailingPreviewDB,
  '_id' | 'eventSubgroups' | 'seriesId' | 'organizerId'
> & { _id: string } & {
  eventSubgroups: Pick<
    ZwiftEventSubgroupSchema,
    'mapId' | 'routeId' | 'subgroupLabel' | 'laps' | 'distanceSummary'
  >[];
} & {
  seriesId?: Pick<TSeries, 'name' | 'urlSlug'> & {
    posterUrls?: Record<string, string>;
    _id: string;
  };
} & {
  organizerId?: Pick<TOrganizer, 'name' | 'urlSlug'> & {
    logoUrls?: Record<string, string>;
    _id: string;
  };
};

export type TGetAllServiceMessagesForUserDto = {
  _id: string;
  title: string;
  text: string;
  entityUrl?: string;
  externalEntityUrl?: string;
  entityLogo?: string;
  isRead: boolean;
  createdAt: string;
};

export type TTeamLeaderboardDto = Omit<TTeamLeaderboard, 'logoFileInfo' | 'posterFileInfo'> & {
  logoUrls?: Record<string, string> | undefined;
  posterUrls?: Record<string, string> | undefined;
};
export type TTeamTopLeaderboardDto = Pick<TTeam, 'name' | 'urlSlug' | 'shortName'> & {
  logoUrls?: Record<string, string> | undefined;
  posterUrls?: Record<string, string> | undefined;
  rank: number;
  points: number;
};

export type TPollWithAnswersDto = Omit<
  TPoll,
  '_id' | 'startDate' | 'endDate' | 'createdAt' | 'updatedAt' | 'creator'
> & {
  _id: string;
  isUserAnswered: boolean;
  creator: string;
  startDate: string;
  endDate: string;
  createdAt: string;
  updatedAt: string;

  users: (TUserWithFLLZ | TUserAnonymized)[]; // Все уникальные проголосовавшие пользователи.

  pollAnswers: {
    optionId: number;
    total: number;
    users: (TUserWithFLLZ | TUserAnonymized)[]; // Пользователи по опциям (один может быть в нескольких)
  }[];
};
