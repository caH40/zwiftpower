import { Schema } from 'mongoose';

// types
import {
  TSegmentScoringAttempt,
  TSegmentScoringSegment,
  TSeriesSegmentScoring,
  TSeriesSegmentScoringStage,
} from '../../types/segmentScoring.types.js';

/** Схема выбранного проезда сегмента. */
const SegmentScoringAttemptSchema = new Schema<TSegmentScoringAttempt>(
  {
    attempt: { type: Number, required: true, min: 1 },
    label: { type: String, default: null },
  },
  { _id: false }
);

/** Схема выбранного сегмента этапа с проездами. */
const SegmentScoringSegmentSchema = new Schema<TSegmentScoringSegment>(
  {
    segmentId: { type: String, required: true },
    name: { type: String, default: null },
    mode: { type: String, enum: ['sprint', 'climb'], required: true },
    attempts: { type: [SegmentScoringAttemptSchema], default: [] },
  },
  { _id: false }
);

/** Схема настроек сегментных зачётов этапа. */
const SeriesSegmentScoringStageSchema = new Schema<TSeriesSegmentScoringStage>(
  {
    order: { type: Number, required: true, min: 0 },
    segments: { type: [SegmentScoringSegmentSchema], default: [] },
  },
  { _id: false }
);

/**
 * Настройки сегментных зачётов серии: выбор этапов, сегментов и проездов (попыток),
 * за которые начисляются очки в спринтерский и горный зачёты.
 */
export const SeriesSegmentScoringSchema = new Schema<TSeriesSegmentScoring>(
  {
    seriesId: {
      type: Schema.Types.ObjectId,
      ref: 'NSeries',
      required: true,
      unique: true,
      index: true,
    },
    // Если не задана — используется общая таблица очков сегментов организатора (если она одна).
    pointsTable: {
      type: Schema.Types.ObjectId,
      ref: 'SegmentPointsTable',
      default: null,
    },
    stages: { type: [SeriesSegmentScoringStageSchema], default: [] },
  },
  { timestamps: true, minimize: false }
);
