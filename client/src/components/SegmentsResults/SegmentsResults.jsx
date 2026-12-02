import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import TableSegments from '../Tables/TableSegments/TableSegments';
import PopupSegmentsAthlete from '../PopupSegmentsAthlete/PopupSegmentsAthlete';
import SkeletonTable from '../SkeletonLoading/SkeletonTable/SkeletonTable';
import Button from '../UI/Button/Button';
import { useUserRole } from '../../hook/useUserRole';
import { getAlert } from '../../redux/features/alertMessageSlice';
import {
  fetchSegmentsBest,
  fetchUpdateSegments,
} from '../../redux/features/api/segments/fetchSegments';
import { resetSegments } from '../../redux/features/api/segments/segmentsSlice';

import styles from './SegmentsResults.module.css';

/**
 * Блок с лучшими результатами райдеров по сегментам заезда (страница результатов, вкладка «Сегменты»).
 *
 * @param {Object} props - Пропсы компонента.
 * @param {string|number} props.eventId - Id заезда в Zwift.
 */
export default function SegmentsResults({ eventId }) {
  const dispatch = useDispatch();
  const { best, bestStatus, error } = useSelector((state) => state.segments);

  // Кнопка обновления данных по сегментам доступна только администратору.
  const { isAdmin } = useUserRole();

  // Id атлета, для которого открывается окно с результатами по сегментам.
  const [athleteId, setAthleteId] = useState(null);
  // Временное состояние кнопки обновления данных по сегментам.
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    dispatch(fetchSegmentsBest({ eventId }));

    return () => dispatch(resetSegments());
  }, [dispatch, eventId]);

  const segments = best?.segments ?? [];
  const segmentsWithResults = segments.filter((segment) => segment.results?.length);
  const hasResults = segmentsWithResults.length > 0;

  // Временное ручное обновление данных по сегментам заезда из API Zwift.
  const handleUpdateSegments = async () => {
    setIsUpdating(true);

    const result = await dispatch(fetchUpdateSegments({ eventId }));

    if (result.meta.requestStatus === 'fulfilled') {
      dispatch(
        getAlert({ message: result.payload.message, type: 'success', isOpened: true })
      );
      dispatch(fetchSegmentsBest({ eventId }));
    }

    setIsUpdating(false);
  };

  return (
    <>
      {/* Временная кнопка обновления данных по сегментам заезда (только для админа). */}
      {isAdmin && (
        <div className={styles.top}>
          <Button getClick={handleUpdateSegments} disabled={isUpdating}>
            {isUpdating ? 'Обновление…' : 'Обновить данные сегментов'}
          </Button>
        </div>
      )}

      <SkeletonTable status={bestStatus} rows={10} height={40} />

      {bestStatus === 'rejected' && (
        <p className={styles.message}>
          {error || 'Не удалось получить данные по сегментам заезда.'}
        </p>
      )}

      {bestStatus === 'resolved' && !hasResults && (
        <p className={styles.message}>Данных по сегментам заезда нет.</p>
      )}

      {!!segmentsWithResults.length && (
        <div className={styles.list}>
          {segmentsWithResults.map((segment) => (
            <TableSegments
              key={segment.segmentId}
              segment={segment}
              onRiderClick={setAthleteId}
            />
          ))}
        </div>
      )}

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
