import { Schema } from 'mongoose';

import { PrizeParticipantSchema } from './PrizeParticipant.js';

// types
import { TPrizeSnapshot } from '../../types/prize.types.js';

export const PrizeSnapshotSchema = new Schema<TPrizeSnapshot>(
  {
    takenAt: { type: Date, required: true }, // Когда зафиксирован снимок.
    participants: { type: [PrizeParticipantSchema], default: [] }, // Участники после исключений.
    seed: { type: String, required: true }, // Seed перемешивания.
  },
  { _id: false }
);
