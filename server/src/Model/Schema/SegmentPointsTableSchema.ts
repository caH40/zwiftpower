import { Schema } from 'mongoose';

import { RacePointsRuleSchema } from './RacePointsRuleSchema.js';

// types
import { TSegmentPointsTable } from '../../types/segmentScoring.types.js';

/**
 * Таблица начисления очков за место на сегменте (спринтерский/горный зачёт).
 * Одна таблица организатора на все сегментные зачёты серии.
 */
export const SegmentPointsTableSchema = new Schema<TSegmentPointsTable>(
  {
    organizer: {
      type: Schema.Types.ObjectId,
      ref: 'Organizer',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, default: null, trim: true, maxlength: 500 },
    rules: { type: [RacePointsRuleSchema], required: true, default: [] },
    fallbackPoints: { type: Number, default: null, min: 0 },
  },
  { timestamps: true }
);

SegmentPointsTableSchema.index({ organizer: 1, createdAt: -1 });
