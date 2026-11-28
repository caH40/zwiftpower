import { Schema } from 'mongoose';

// types
import { TPrizeWinner } from '../../types/prize.types.js';

export const PrizeWinnerSchema = new Schema<TPrizeWinner>(
  {
    place: { type: Number, required: true, min: 1 }, // Номер призового места.
    zwiftId: { type: Number, required: true }, // ZwiftId райдера.
    name: { type: String, required: true }, // Имя райдера на момент запуска.
    sourceRank: { type: Number, default: null }, // Место в протоколе-источнике.
    notifiedAt: { type: Date, default: null }, // Когда победителю отправлены уведомления.
  },
  { _id: false }
);
