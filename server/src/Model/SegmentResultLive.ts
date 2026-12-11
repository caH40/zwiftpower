import { Schema, model } from 'mongoose';

import { SegmentResultSchema } from '../types/model.interface.js';

/**
 * Результат прохождения сегмента атлетом в заезде, который идёт в данный момент.
 * Документ = одно прохождение (атлет × сегмент × прохождение).
 * Коллекция перезаписывается при каждом обновлении онлайн-результатов заезда.
 */
const segmentResultLiveSchema = new Schema<SegmentResultSchema>(
  {
    eventId: { type: Number, required: true },
    segmentId: { type: String, required: true },
    segmentName: { type: String, default: null },
    segmentOrder: { type: Number, required: true, default: 0 },
    profileId: { type: Number, required: true },
    firstName: { type: String, default: null },
    lastName: { type: String, default: null },
    subgroupLabel: { type: String, default: null },
    attempt: { type: Number, default: null },
    lap: { type: Number, required: true },
    pass: { type: Number, default: 1 },
    passCount: { type: Number, default: 1 },
    ts: { type: Number, required: true },
    elapsedMs: { type: Number, required: true },
    avgPower: { type: Number, default: null },
    weightGrams: { type: Number, default: null },
    activityId: { type: String, default: null },
  },
  { timestamps: true }
);

// Лучшие результаты по сегментам заезда.
segmentResultLiveSchema.index({ eventId: 1, segmentId: 1, elapsedMs: 1 });
// Результаты атлета на сегментах заезда.
segmentResultLiveSchema.index({ eventId: 1, profileId: 1, ts: 1 });
// Одно прохождение сегмента атлетом в конкретный момент времени.
segmentResultLiveSchema.index(
  { eventId: 1, segmentId: 1, profileId: 1, ts: 1 },
  { unique: true }
);

export const SegmentResultLive = model<SegmentResultSchema>(
  'SegmentResultLive',
  segmentResultLiveSchema
);
