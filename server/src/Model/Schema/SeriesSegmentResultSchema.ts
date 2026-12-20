import { Schema } from 'mongoose';

// types
import { TSeriesSegmentResult } from '../../types/segmentScoring.types.js';

/**
 * Результат проезда сегмента на этапе серии (для сегментных зачётов).
 * Документ = один проезд (проезд сегмента райдером в заезде этапа).
 * Хранятся только результаты, попавшие в топ по проезду (топ-20),
 * срок хранения — 90 дней (TTL-индекс по дате расчёта).
 */
export const SeriesSegmentResultSchema = new Schema<TSeriesSegmentResult>(
  {
    seriesId: { type: Schema.Types.ObjectId, ref: 'NSeries', required: true },
    stageOrder: { type: Number, required: true },
    eventId: { type: Number, required: true },
    segmentId: { type: String, required: true },
    segmentName: { type: String, default: null },
    mode: { type: String, enum: ['sprint', 'climb'], required: true },
    attempt: { type: Number, required: true, default: 1 },
    profileId: { type: Number, required: true },
    male: { type: Boolean, default: null },
    firstName: { type: String, default: null },
    lastName: { type: String, default: null },
    subgroupLabel: { type: String, default: null },
    elapsedMs: { type: Number, required: true },
    ts: { type: Number, required: true },
    eventStart: { type: Date, default: null },
  },
  { timestamps: true, minimize: false }
);

// Выборка результатов серии/этапа для расчёта очков.
SeriesSegmentResultSchema.index({ seriesId: 1, stageOrder: 1, mode: 1, segmentId: 1, attempt: 1 });
// Уникальность проезда: один райдер × сегмент × проезд в заезде этапа.
SeriesSegmentResultSchema.index(
  { seriesId: 1, stageOrder: 1, eventId: 1, segmentId: 1, attempt: 1, profileId: 1 },
  { unique: true }
);
// Срок хранения результатов сегментов — 90 дней с момента записи.
SeriesSegmentResultSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });
