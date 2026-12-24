/**
 *
 */

import { Types } from 'mongoose';
import {
  TFileMetadataForCloud,
  TFinishProtocolConfig,
  TOrganizer,
  TSeries,
  TSeriesClassification,
  TSeriesStage,
  TStageResult,
  TTeam,
  TTeamMember,
  ZwiftEventSchema,
  ZwiftEventSubgroupSchema,
} from './model.interface.js';
import { TRaceSeriesCategories } from './types.interface.js';

export type NextWeekRacesResponseDB = {
  _id: Types.ObjectId;
  id: number;
  eventType: string;
  eventStart: string;
  microserviceExternalResourceId: string;
  microserviceEventVisibility: string;
  organizerId: { name: string };
  eventSubgroups: {
    mapId: number;
    routeId: number;
    distanceSummary: { distanceInKilometers: number; elevationGainInMeters: number };
    distanceInMeters: number;
    durationInSeconds: number;
    laps: number;
  }[];
};

/**
 * Данные по Эвентам организатора для добавления/удаления в Серию.
 */
export type TEventsForSeriesResponseDB = {
  _id: Types.ObjectId;
  name: string;
  eventStart: string;
};

/**
 * Данные по Сериям для организатора.
 */
export type TOrganizerSeriesAllResponseDB = Pick<
  TSeries,
  | '_id'
  | 'dateEnd'
  | 'dateStart'
  | 'isFinished'
  | 'logoFileInfo'
  | 'name'
  | 'posterFileInfo'
  | 'riderCategoryRule'
  | 'urlSlug'
  | 'type'
> & { stages: TStage[] };

// Этап полученный при использовании populate.
type TStage = {
  event: {
    _id: Types.ObjectId;
    eventStart: string;
    name: string;
  };
  order: number;
  label?: string; // Название этапа, если нет номера или равен 0.
  includeResults: boolean; // Учитывать результаты этапа в серии.
  disableTimeGapRule?: boolean;
requiredForGeneral: boolean;
raceMode?: 'combined' | 'separate';
checkCategoryInName?: boolean;
};

/**
 * Данные Серии заездов для Организатора для редактирования.
 */
export type TOrganizerSeriesOneResponseDB = Omit<TSeries, 'stages'> & {
  stages: TStage[];
};

/**
 * Данные по Сериям для пользователей.
 */
export type TSeriesAllPublicResponseDB = Omit<TSeries, 'stages' | 'organizer'> & {
  organizer: { _id: Types.ObjectId; name: string; shortName: string };
  stages: {
    event: {
      _id: Types.ObjectId;
      id: number;
      eventStart: string;
      name: string;
    };
    order: number;
    raceMode?: 'combined' | 'separate';
  }[];
};

/**
 * Данные по Серии для пользователей.
 */
export type TSeriesOnePublicResponseDB = Omit<TSeries, 'stages' | 'organizer'> & {
  organizer: {
    _id: Types.ObjectId;
    name: string;
    shortName: string;
    logoFileInfo: TFileMetadataForCloud;
  };
  stages: (Omit<TSeriesStage, 'event'> & {
    event: {
      _id: Types.ObjectId;
      id: number;
      eventStart: string;
      started: boolean;
    };
  })[];
};

/**
 * Данные по Серии для пользователей.
 */
export type TStagesPublicResponseDB = {
  stages: {
    event: {
      _id: Types.ObjectId;
      id: number;
      eventStart: string;
      name: string;
      imageUrl: string;
      typeRaceCustom: string;
      eventType: string;
      rulesSet: string[];
      tags: string[];
      started: boolean;
      categoryEnforcement: boolean;
      cullingType: string;
      eventSubgroups: ZwiftEventSubgroupSchema[];
    };
    order: number;
  }[];
  organizer: {
    logoFileInfo?: TFileMetadataForCloud; // Объект с URL логотипа (разные размеры).
  };
};

/**
 * Данные по Серии для формирования мета-тэгов.
 */
export type TSeriesForMetaTagsResponseDB = Pick<
  TSeries,
  'name' | 'dateStart' | 'dateEnd' | 'mission' | 'posterFileInfo'
> & { organizer: { name: string } };

/**
 * Данные по Конфигурации финишных протоколов для формирования списка.
 */
export type TFinishProtocolConfigResponseDB = Omit<TFinishProtocolConfig, 'organizer'> & {
  organizer: { name: string; _id: Types.ObjectId };
};

/**
 * Все результаты серии для создания генеральной классификации.
 */
export type TStagesResultsForGC = Pick<
  TStageResult,
  | 'order'
  | 'eventId'
  | 'profileId'
  | 'profileData'
  | 'activityData'
  | 'category'
  | 'rank'
  | 'points'
  | 'disqualification'
  | 'teamSquadAtRace'
  | 'modifiedCategory'
  | 'excludedFromGC'
>;

/**
 * Генеральная классификация серии заездов.
 */
export type TGeneralClassificationDB = TSeriesClassification;

export type TTeamForListDB = Pick<
  TTeam,
  '_id' | 'name' | 'shortName' | 'urlSlug' | 'logoFileInfo' | 'posterFileInfo' | 'description'
>;

export type TTeamPublicDB = Omit<
  TTeam,
  'creator' | 'pendingRiders' | 'bannedRiders' | 'createdAt' | 'updatedAt'
>;

export type TTeamMembersPublicDB = Pick<
  TTeamMember,
  '_id' | 'role' | 'specialization' | 'createdAt'
> & {
  user: { zwiftId?: number; _id: Types.ObjectId };
};

export type TEventForMailingPreviewDB = Pick<
  ZwiftEventSchema,
  | '_id'
  | 'description'
  | 'eventStart'
  | 'id'
  | 'imageUrl'
  | 'microserviceExternalResourceId'
  | 'name'
> & {
  eventSubgroups: Pick<
    ZwiftEventSubgroupSchema,
    'mapId' | 'routeId' | 'subgroupLabel' | 'laps' | 'distanceSummary'
  >[];
} & { seriesId?: Pick<TSeries, 'posterFileInfo' | 'name' | 'urlSlug' | '_id'> } & {
  organizerId: Pick<TOrganizer, 'logoFileInfo' | 'name' | 'urlSlug' | '_id'>;
};

export type GetStageResultDB = Omit<
  TStageResult,
  'modifiedCategory' | 'timePenalty' | 'finishTimeCorrection'
> & {
  modifiedCategory: {
    value: TRaceSeriesCategories | null;
    previousCategory?: TRaceSeriesCategories | null;
    stageOrder?: number;
    moderator?: { username: string };
    modifiedAt: Date;
    reason?: string;
    timeInMilliseconds: number;
  };
  timePenalty:
    | {
        reason: string;
        timeInMilliseconds: number;
        moderator?: { username: string; _id: Types.ObjectId };
        modifiedAt: Date;
    }[]
    | null;
  finishTimeCorrection?:
    | {
        timeInMilliseconds: number;
        reason: string;
        moderator?: { username: string; _id: Types.ObjectId };
        modifiedAt: Date;
      }
    | null;
};
