import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import TableSegments from '../Tables/TableSegments/TableSegments';
import PopupSegmentsAthlete from '../PopupSegmentsAthlete/PopupSegmentsAthlete';
import SkeletonTable from '../SkeletonLoading/SkeletonTable/SkeletonTable';
import { fetchSegmentsBest } from '../../redux/features/api/segments/fetchSegments';
import { resetSegments } from '../../redux/features/api/segments/segmentsSlice';

import styles from './SegmentsResults.module.css';

/**
 * Блок с лучшими результатами по сегментам заезда (страница результатов, вкладка «Сегменты»).
 *
 * @param {Object} props - Пропсы компонента.
 * @param {string|number} props.eventId - Id заезда в Zwift.
 */
export default function SegmentsResults({ eventId }) {
  const dispatch = useDispatch();
  const { best, bestStatus, error } = useSelector((state) => state.segments);

  // Id атлета, для которого открывается окно с результатами по сегментам.
  const [athleteId, setAthleteId] = useState(null);

  useEffect(() => {
    dispatch(fetchSegmentsBest({ eventId }));

    return () => dispatch(resetSegments());
  }, [dispatch, eventId]);

  const segments = best?.segments ?? [];
  const hasResults = segments.some(
    (segment) => segment.best || segment.laps?.some((lap) => lap.best)
  );

  return (
    <>
      <SkeletonTable status={bestStatus} rows={10} height={40} />

      {bestStatus === 'rejected' && (
        <p className={styles.message}>
          {error || 'Не удалось получить данные по сегментам заезда.'}
        </p>
      )}

      {bestStatus === 'resolved' && !hasResults && (
        <p className={styles.message}>Данных по сегментам заезда нет.</p>
      )}

      {hasResults && <TableSegments segments={segments} onRiderClick={setAthleteId} />}

      {athleteId && (
        <PopupSegmentsAthlete
          eventId={eventId}
          athleteId={athleteId}
          onClose={() => setAthleteId(null)}
        />
      )}
    </>
  );
}
