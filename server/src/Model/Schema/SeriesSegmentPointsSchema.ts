import { Schema } from 'mongoose';

// types
import { TSeriesSegmentPoints } from '../../types/segmentScoring.types.js';

/**
 * Очки райдера за сегментный зачёт серии (спринт/гора × мужчины/женщины).
 * stageOrder = 0 — генеральный зачёт серии (сумма по этапам).
 */
export const SeriesSegmentPointsSchema = new Schema<TSeriesSegmentPoints>(
  {
    seriesId: { type: Schema.Types.ObjectId, ref: 'NSeries', required: true },
    stageOrder: { type: Number, required: true, default: 0 },
    mode: { type: String, enum: ['sprint', 'climb'], required: true },
    gender: { type: String, enum: ['male', 'female'], required: true },
    profileId: { type: Number, required: true },
    segmentId: { type: String, default: null },
    attempt: { type: Number, default: null },
    place: { type: Number, default: null },
    points: { type: Number, required: true, default: 0 },
  },
  { timestamps: true, minimize: false }
);

// Выборка очков зачёта по серии/этапу/полу.
SeriesSegmentPointsSchema.index({ seriesId: 1, stageOrder: 1, mode: 1, gender: 1, profileId: 1 });
// Уникальность строки очков: райдер × сегмент/проезд в рамках зачёта.
SeriesSegmentPointsSchema.index(
  { seriesId: 1, stageOrder: 1, mode: 1, gender: 1, profileId: 1, segmentId: 1 },
  { unique: false }
);
