import mongoose, { Schema } from 'mongoose';

// types
import { TStageFinishTimeCorrection } from '../../types/model.interface.js';

/**
 * Схема корректировки финишного времени результата этапа.
 */
export const finishTimeCorrectionSchema = new Schema<TStageFinishTimeCorrection>(
  {
    timeInMilliseconds: { type: Number, required: true }, // Знаковая дельта.
    reason: { type: String, trim: true, required: true },
    moderator: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    modifiedAt: { type: Date, required: true },
  },
  { _id: false }
);
