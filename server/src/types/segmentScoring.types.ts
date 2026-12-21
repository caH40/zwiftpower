import { Types } from 'mongoose';

import { TRacePointsRule } from './points.types.js';

/** Зачёт сегментных очков. */
export type TSegmentScoringMode = 'sprint' | 'climb';

/** Пол сегментного зачёта. */
export type TSegmentScoringGender = 'male' | 'female';

/** Таблица очков сегментов организатора. */
export type TSegmentPointsTable = {
  _id?: Types.ObjectId;
  organizer: Types.ObjectId;
  name: string;
  description?: string | null;
  rules: TRacePointsRule[];
  fallbackPoints?: number | null;
  createdAt?: Date;
  updatedAt?: Date;
};

/**
 * Выбранный для начисления проезд сегмента на этапе.
 * Номер проезда = `attempt` в SegmentResult (сквозной номер прохождения сегмента
 * атлетом). Сегмент может проезжаться несколько раз за заезд (круги/попытки),
 * за каждый выбранный проезд начисляются очки.
 */
export type TSegmentScoringAttempt = {
  attempt: number;
  label?: string | null; // Подпись проезда для клиента (круг/попытка), если нужна.
};

/** Выбранный сегмент этапа серии с проездами (попытками). */
export type TSegmentScoringSegment = {
  segmentId: string;
  name?: string | null;
  mode: TSegmentScoringMode; // Спринт или гора.
  attempts: TSegmentScoringAttempt[];
};

/** Настройка сегментных зачётов этапа серии. */
export type TSeriesSegmentScoringStage = {
  order: number; // Номер этапа серии.
  segments: TSegmentScoringSegment[];
};

/** Настройки сегментных зачётов серии (коллекция SeriesSegmentScoring). */
export type TSeriesSegmentScoring = {
  _id?: Types.ObjectId;
  seriesId: Types.ObjectId | string;
  pointsTable: Types.ObjectId | string | null;
  stages: TSeriesSegmentScoringStage[];
  createdAt?: Date;
  updatedAt?: Date;
};

/** Результат проезда сегмента этапа серии (коллекция SeriesSegmentResult). */
export type TSeriesSegmentResult = {
  _id?: Types.ObjectId;
  seriesId: Types.ObjectId;
  stageOrder: number; // Номер этапа серии.
  eventId: number; // Id заезда Zwift (подгруппы заезда этапа).
  segmentId: string;
  segmentName?: string | null;
  mode: TSegmentScoringMode;
  attempt: number; // Номер проезда сегмента (SegmentResult.attempt).
  profileId: number;
  male: boolean | null;
  firstName: string | null;
  lastName: string | null;
  subgroupLabel?: string | null;
  elapsedMs: number;
  ts: number;
  eventStart?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
};

/** Очки райдера за сегментный зачёт (коллекция SeriesSegmentPoints). */
export type TSeriesSegmentPoints = {
  _id?: Types.ObjectId;
  seriesId: Types.ObjectId;
  stageOrder: number; // 0 — генеральный зачёт серии (по всем этапам).
  mode: TSegmentScoringMode;
  gender: TSegmentScoringGender;
  profileId: number;
  segmentId?: string | null; // Очки за конкретный сегмент (если нужно хранить детализацию).
  attempt?: number | null; // Номер проезда сегмента, за который начислены очки.
  place?: number | null;
  points: number;
  createdAt?: Date;
  updatedAt?: Date;
};

/** Итоговая строка сегментного зачёта для клиента. */
export type TSegmentScoringTableRow = {
  profileId: number;
  profileData: {
    firstName: string | null;
    lastName: string | null;
    imageSrc?: string | null;
    countryAlpha3?: string | null;
    gender?: 'MALE' | 'FEMALE' | null;
    category?: string | null;
  };
  cells: Record<string, number>;
  total: number;
};
