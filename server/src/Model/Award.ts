import { Schema, model } from 'mongoose';

import { TAward } from '../types/awards.types.js';

/**
 * Награда райдера — материализованный результат ранжирования по одной области
 * (метрика мощности и интервал, сегмент или серия Catchup).
 * Документ перезаписывается целиком при пересчёте, история не хранится.
 */
const awardSchema = new Schema<TAward>(
  {
    key: { type: String, required: true },
    kind: {
      type: String,
      enum: ['power', 'powerPerKg', 'segment', 'catchup'],
      required: true,
    },
    gender: { type: String, enum: ['male', 'female', 'all', null], default: null },
    interval: { type: Number, default: null },
    segmentId: { type: String, default: null },
    seriesId: { type: Schema.Types.ObjectId, ref: 'NSeries', default: null },
    title: { type: String, default: null },
    urlSlug: { type: String, default: null },
    places: { type: Number, default: 3 },
    period: {
      from: { type: Date, required: true },
      to: { type: Date, required: true },
    },
    entries: [
      {
        _id: false,
        zwiftId: { type: Number, required: true },
        place: { type: Number, required: true },
        value: { type: Number, required: true },
        eventId: { type: Number, default: null },
        achievedAt: { type: Date, default: null },
      },
    ],
    computedAt: { type: Date, required: true },
  },
  { timestamps: true }
);

// Одна область — один документ.
awardSchema.index({ key: 1 }, { unique: true });
// Награды райдера читаются одним запросом по вложенному массиву.
awardSchema.index({ 'entries.zwiftId': 1 });
// Диагностика пересчёта по типу награды.
awardSchema.index({ kind: 1, computedAt: -1 });

export const Award = model<TAward>('Award', awardSchema);
