import { model } from 'mongoose';

import { SeriesSegmentScoringSchema } from './Schema/SeriesSegmentScoringSchema.js';

// types
import { TSeriesSegmentScoring } from '../types/segmentScoring.types.js';

/**
 * Настройки сегментных зачётов серии по этапам.
 */
export const SeriesSegmentScoringModel = model<TSeriesSegmentScoring>(
  'SeriesSegmentScoring',
  SeriesSegmentScoringSchema
);
