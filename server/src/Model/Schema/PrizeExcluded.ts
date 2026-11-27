import { Schema } from 'mongoose';

// types
import { TPrizeExcluded } from '../../types/prize.types.js';

export const PrizeExcludedSchema = new Schema<TPrizeExcluded>(
  {
    zwiftId: { type: Number, required: true }, // ZwiftId райдера.
    reason: { type: String, default: null }, // Причина исключения.
  },
  { _id: false }
);
