import mongoose, { Document, model, Schema } from 'mongoose';

import { PRIZE_STATUSES } from '../assets/constants.js';
import { PrizeSourceSchema } from './Schema/PrizeSource.js';
import { PrizeExcludedSchema } from './Schema/PrizeExcluded.js';
import { PrizeSnapshotSchema } from './Schema/PrizeSnapshot.js';
import { PrizeWinnerSchema } from './Schema/PrizeWinner.js';

// types
import { TPrize } from '../types/prize.types.js';

export type PrizeDocument = TPrize & Document;

const PrizeSchema = new Schema<PrizeDocument>(
  {
    prizeName: { type: String, required: true, trim: true, maxlength: 100 }, // Название приза.
    prizeUrl: { type: String, default: null }, // Ссылка на приз.
    quantity: { type: Number, required: true, min: 1 }, // Количество призов = количество победителей.

    source: { type: PrizeSourceSchema, required: true }, // Источник участников.

    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'Organizer', required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: PRIZE_STATUSES, default: 'pending', required: true },

    excluded: { type: [PrizeExcludedSchema], default: [] }, // Исключённые до запуска участники.

    snapshot: { type: PrizeSnapshotSchema, default: null }, // Снимок участников на момент запуска.
    winners: { type: [PrizeWinnerSchema], default: [] }, // Победители.
    drawnAt: { type: Date, default: null }, // Когда выполнен запуск розыгрыша.
    drawnBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

// Один розыгрыш на источник: заезд, этап серии или генеральную классификацию.
PrizeSchema.index({ 'source.key': 1 }, { unique: true });
// Список розыгрышей организатора.
PrizeSchema.index({ organizer: 1, createdAt: -1 });
// Поиск розыгрышей по источнику.
PrizeSchema.index({ 'source.zwiftEventId': 1 });
PrizeSchema.index({ 'source.seriesId': 1, 'source.stageOrder': 1 });

export const PrizeModel = model<PrizeDocument>('Prize', PrizeSchema);
