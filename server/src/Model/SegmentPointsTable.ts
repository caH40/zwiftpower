import { model } from 'mongoose';

import { SegmentPointsTableSchema } from './Schema/SegmentPointsTableSchema.js';

// types
import { TSegmentPointsTable } from '../types/segmentScoring.types.js';

/**
 * Таблица начисления очков за место на сегменте спринтерского/горного зачёта серии.
 */
export const SegmentPointsTableModel = model<TSegmentPointsTable>(
  'SegmentPointsTable',
  SegmentPointsTableSchema
);
