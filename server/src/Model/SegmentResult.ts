import { Schema, model } from 'mongoose';

import { SegmentResultSchema } from '../types/model.interface.js';

/**
 * Результат прохождения сегмента атлетом в заезде.
 * Документ = одно прохождение (атлет × сегмент × прохождение).
 */
const segmentResultSchema = new Schema<SegmentResultSchema>(
  {
    eventId: { type: Number, required: true },
    eventStart: { type: Date, default: null },
    segmentId: { type: String, required: true },
    segmentName: { type: String, default: null },
    segmentOrder: { type: Number, required: true, default: 0 },
    profileId: { type: Number, required: true },
    male: { type: Boolean, default: null },
    firstName: { type: String, default: null },
    lastName: { type: String, default: null },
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
segmentResultSchema.index({ eventId: 1, segmentId: 1, elapsedMs: 1 });
// Результаты атлета на сегментах заезда.
segmentResultSchema.index({ eventId: 1, profileId: 1, ts: 1 });
// Лучшие результаты атлета по всем сегментам (страница «Сегменты» в профиле).
segmentResultSchema.index({ profileId: 1, segmentId: 1, elapsedMs: 1 });
// Результаты по сегменту за окно (страница сегмента, награды).
segmentResultSchema.index({ segmentId: 1, elapsedMs: 1 });
// Срок хранения прохождений — 90 дней с даты заезда.
segmentResultSchema.index({ eventStart: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });
// Одно прохождение сегмента атлетом в конкретный момент времени.
segmentResultSchema.index(
  { eventId: 1, segmentId: 1, profileId: 1, ts: 1 },
  { unique: true }
);

export const SegmentResult = model<SegmentResultSchema>('SegmentResult', segmentResultSchema);
