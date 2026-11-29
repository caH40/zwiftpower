import { Document, Schema, model } from 'mongoose';

import { TUpdateLock } from '../types/model.interface.js';

/**
 * Схема блокировки обновления сущности (заезда).
 * Блокировка общая для zp-server, zp-worker и zp-update, поэтому хранится в БД:
 * - пока задача выполняется, lockedUntil продлевается воркером;
 * - после завершения lockedUntil = время завершения + пауза между обновлениями.
 */
const updateLockSchema = new Schema<TUpdateLock & Document>(
  {
    key: { type: String, required: true, unique: true },
    lockedUntil: { type: Date, required: true },
    jobId: { type: String },
  },
  { timestamps: true }
);

export const UpdateLockModel = model<TUpdateLock & Document>('UpdateLock', updateLockSchema);
