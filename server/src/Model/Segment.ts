import { Schema, model } from 'mongoose';

import { TSegment } from '../types/model.interface.js';

/**
 * Справочник сегментов Zwift, сохраняется в БД, чтобы страницы сегментов работали
 * без доступа к API Zwift. Данные обновляются редко (сегменты меняются нечасто).
 */
const segmentSchema = new Schema<TSegment>(
  {
    id: { type: String, required: true, unique: true }, // Id сегмента (signed int64 строкой).
    name: { type: String, default: null },
    direction: { type: String, default: null }, // forward | reverse.
    worlds: { type: [Number], default: [] }, // Id миров Zwift, где встречается сегмент.
    order: { type: Number, default: 0 }, // Порядок сегмента в справочнике игры Zwift.
    onRoutes: { type: [Number], default: [] }, // Id маршрутов, на которых встречается сегмент.
  },
  { timestamps: true }
);

// Поиск сегментов маршрутов заезда.
segmentSchema.index({ onRoutes: 1 });
// Группировка по мирам.
segmentSchema.index({ worlds: 1 });

export const Segment = model<TSegment>('Segment', segmentSchema);

