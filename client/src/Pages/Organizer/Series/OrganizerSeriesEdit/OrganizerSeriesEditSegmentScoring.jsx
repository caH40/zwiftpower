import { useOutletContext } from 'react-router-dom';

import SeriesSegmentScoring from '../../../../components/SeriesSegmentScoring/SeriesSegmentScoring';

/**
 * Страница «Сегментные зачёты» редактирования серии заездов.
 */
export default function OrganizerSeriesEditSegmentScoring() {
  const { seriesOne, setTrigger } = useOutletContext();

  return (
    <SeriesSegmentScoring
      seriesId={seriesOne._id}
      stages={seriesOne.stages}
      setTrigger={setTrigger}
    />
  );
}
