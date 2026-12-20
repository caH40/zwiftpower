import { model } from 'mongoose';

import { SeriesSegmentResultSchema } from './Schema/SeriesSegmentResultSchema.js';

// types
import { TSeriesSegmentResult } from '../types/segmentScoring.types.js';

/**
 * Результаты проездов сегментов этапов серии для сегментных зачётов.
 */
export const SeriesSegmentResultModel = model<TSeriesSegmentResult>(
  'SeriesSegmentResult',
  SeriesSegmentResultSchema
);
