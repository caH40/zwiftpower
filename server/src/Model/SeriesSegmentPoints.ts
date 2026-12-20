import { model } from 'mongoose';

import { SeriesSegmentPointsSchema } from './Schema/SeriesSegmentPointsSchema.js';

// types
import { TSeriesSegmentPoints } from '../types/segmentScoring.types.js';

/**
 * Очки за сегментные зачёты серии (спринт/гора, мужчины/женщины).
 */
export const SeriesSegmentPointsModel = model<TSeriesSegmentPoints>(
  'SeriesSegmentPoints',
  SeriesSegmentPointsSchema
);
