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
    rules: { type: String, default: null, maxlength: 500, trim: true }, // Правила: среди кого и как проводится.

    source: { type: PrizeSourceSchema, required: true }, // Источник участников.

    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'Organizer', required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: PRIZE_STATUSES, default: 'pending', required: true },
    number: { type: Number, required: true, min: 1 }, // Сквозной номер розыгрыша у организатора.
    attempt: { type: Number, default: 0, min: 0 }, // Сколько раз запускали розыгрыш.

    excluded: { type: [PrizeExcludedSchema], default: [] }, // Исключённые до запуска участники.

    snapshot: { type: PrizeSnapshotSchema, default: null }, // Снимок участников на момент запуска.
    winners: { type: [PrizeWinnerSchema], default: [] }, // Победители.
    drawnAt: { type: Date, default: null }, // Когда выполнен запуск розыгрыша.
    drawnBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    approvedAt: { type: Date, default: null }, // Когда организатор утвердил результаты.
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    notificationsSentAt: { type: Date, default: null }, // Когда отправлены уведомления победителям.
  },
  { timestamps: true }
);

// Несколько розыгрышей на один источник допускается, ключ источника — только для поиска.
PrizeSchema.index({ 'source.key': 1 });
// Список розыгрышей организатора.
PrizeSchema.index({ organizer: 1, createdAt: -1 });
// Сквозная нумерация: поиск последнего номера розыгрыша организатора.
PrizeSchema.index({ organizer: 1, number: -1 });
// Поиск розыгрышей по источнику.
PrizeSchema.index({ 'source.zwiftEventId': 1 });
PrizeSchema.index({ 'source.seriesId': 1, 'source.stageOrder': 1 });

export const PrizeModel = model<PrizeDocument>('Prize', PrizeSchema);
