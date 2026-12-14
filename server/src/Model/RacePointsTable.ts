import mongoose, { Document, model, Schema } from 'mongoose';

import { RacePointsRuleSchema } from './Schema/RacePointsRuleSchema.js';

// types
import { TRacePointsTable } from '../types/points.types.js';

export type RacePointsTableDocument = TRacePointsTable & Document;

const RacePointsTableSchema = new Schema<RacePointsTableDocument>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organizer',
      required: true,
      index: true,
    },
    description: { type: String, default: null, maxlength: 500, trim: true },
    rules: { type: [RacePointsRuleSchema], required: true, default: [] },
    fallbackPoints: { type: Number, default: null, min: 0 },
  },
  { timestamps: true }
);

RacePointsTableSchema.index({ organizer: 1, createdAt: -1 });

export const RacePointsTableModel = model<RacePointsTableDocument>(
  'RacePointsTable',
  RacePointsTableSchema
);
