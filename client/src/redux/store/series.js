import seriesOrganizerSlice from '../features/api/series/seriesSlice';
import seriesPublicSlice from '../features/api/series/seriesPublicSlice';
import segmentScoringSlice from '../features/api/series/segmentScoring/segmentScoringSlice';

export const seriesOrganizerReducers = {
  seriesOrganizer: seriesOrganizerSlice,
  seriesSegmentScoring: segmentScoringSlice,
};

export const seriesPublicReducers = {
  seriesPublic: seriesPublicSlice,
};
