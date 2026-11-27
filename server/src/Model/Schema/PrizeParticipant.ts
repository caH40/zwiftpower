import { Schema } from 'mongoose';

// types
import { TPrizeParticipant } from '../../types/prize.types.js';

export const PrizeParticipantSchema = new Schema<TPrizeParticipant>(
  {
    zwiftId: { type: Number, required: true }, // ZwiftId райдера.
    name: { type: String, required: true }, // Имя райдера на момент запуска.
    rank: { type: Number, default: null }, // Место в протоколе-источнике.
  },
  { _id: false }
);
