import { Document, Schema, model } from 'mongoose';

import { TUpdateJob } from '../types/model.interface.js';

/**
 * Схема очереди тяжёлых задач обновления данных.
 * Задачи выполняются в отдельном процессе zp-worker (не в zp-server).
 */
const updateJobSchema = new Schema<TUpdateJob & Document>(
  {
    type: { type: String, enum: ['signed', 'results', 'rating'], required: true },
    eventId: { type: Number, required: true },
    requestedBy: { type: String },
    status: {
      type: String,
      enum: ['pending', 'running', 'done', 'error'],
      required: true,
      default: 'pending',
    },
    isActive: { type: Boolean, required: true, default: true },
    priority: { type: Number, required: true, default: 0 },
    attempts: { type: Number, required: true, default: 0 },
    message: { type: String },
    error: { type: String },
    startedAt: { type: Date },
    finishedAt: { type: Date },
  },
  { timestamps: true }
);

// Одна активная задача на тип обновления и заезд (защита от повторных нажатий).
updateJobSchema.index(
  { type: 1, eventId: 1 },
  { unique: true, partialFilterExpression: { isActive: true } }
);

// Автоматическая очистка завершённых задач через сутки.
updateJobSchema.index({ finishedAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 });

export const UpdateJobModel = model<TUpdateJob & Document>('UpdateJob', updateJobSchema);
