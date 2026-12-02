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
  fetchSegmentsLive,
  fetchUpdateSegments,
  fetchUpdateSegmentsLive,
} from '../../redux/features/api/segments/fetchSegments';
import { resetSegments } from '../../redux/features/api/segments/segmentsSlice';

import styles from './SegmentsResults.module.css';

// Варианты периода автообновления онлайн-результатов, секунды.
const LIVE_INTERVALS = [
  { value: 0, name: 'выкл' },
  { value: 15, name: '15 сек' },
  { value: 30, name: '30 сек' },
  { value: 60, name: '1 мин' },
  { value: 300, name: '5 мин' },
];

// Период автообновления онлайн-результатов по умолчанию.
const DEFAULT_LIVE_INTERVAL = 60;

/**
 * Блок с лучшими результатами райдеров по сегментам заезда (страница результатов, вкладка «Сегменты»).
 * Для идущего заезда дополнительно показываются онлайн-результаты с автообновлением.
 *
 * @param {Object} props - Пропсы компонента.
 * @param {string|number} props.eventId - Id заезда в Zwift.
 */
export default function SegmentsResults({ eventId }) {
  const dispatch = useDispatch();
  const { best, bestStatus, live, liveStatus, error } = useSelector(
    (state) => state.segments
  );

  // Кнопка обновления данных по сегментам доступна только администратору.
  const { isAdmin } = useUserRole();

  // Id атлета, для которого открывается окно с результатами по сегментам.
  const [athleteId, setAthleteId] = useState(null);
  // Временное состояние кнопки обновления данных по сегментам.
  const [isUpdating, setIsUpdating] = useState(false);
  // Временное состояние кнопки обновления онлайн-результатов.
  const [isLiveUpdating, setIsLiveUpdating] = useState(false);
  // Период автообновления онлайн-результатов, секунды (0 — выключено).
  const [liveInterval, setLiveInterval] = useState(DEFAULT_LIVE_INTERVAL);

  useEffect(() => {
    dispatch(fetchSegmentsBest({ eventId }));
    dispatch(fetchSegmentsLive({ eventId }));

    return () => dispatch(resetSegments());
  }, [dispatch, eventId]);

  const segments = best?.segments ?? [];
  const segmentsWithResults = segments.filter((segment) => segment.results?.length);
  const hasResults = segmentsWithResults.length > 0;

  // Онлайн-результаты текущего заезда.
  const isLive = Boolean(live?.isLive);
  const liveSegments = (live?.segments ?? []).filter((segment) => segment.results?.length);
  const liveUpdatedAt = live?.updatedAt
    ? new Date(live.updatedAt).toLocaleTimeString('ru-RU')
    : null;

  // Онлайн-блок показываем и после финиша, пока не появились итоговые результаты заезда.
  const showLive = isLive || (!hasResults && liveSegments.length > 0);

  // Автообновление онлайн-результатов по выбранному периоду.
  useEffect(() => {
    if (!isLive || !liveInterval) {
      return undefined;
    }

    const timer = setInterval(() => {
      dispatch(fetchSegmentsLive({ eventId }));
    }, liveInterval * 1000);

    return () => clearInterval(timer);
  }, [dispatch, eventId, isLive, liveInterval]);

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

  // Ручное обновление онлайн-результатов: администратор запускает сбор данных из API Zwift.
  const handleLiveRefresh = async () => {
    setIsLiveUpdating(true);

    if (isAdmin) {
      await dispatch(fetchUpdateSegmentsLive({ eventId }));
    }

    await dispatch(fetchSegmentsLive({ eventId }));
    setIsLiveUpdating(false);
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

      {/* Онлайн-результаты идущего заезда. */}
      {showLive && (
        <section className={styles.live}>
          <div className={styles.live__head}>
            <h3 className={styles.live__title}>Онлайн-результаты на сегментах</h3>

            {liveUpdatedAt && (
              <span className={styles.live__updated}>обновлено в {liveUpdatedAt}</span>
            )}
          </div>

          <div className={styles.live__controls}>
            <label className={styles.live__label}>
              Обновление
              <select
                className={styles.live__select}
                value={liveInterval}
                onChange={(e) => setLiveInterval(Number(e.target.value))}
              >
                {LIVE_INTERVALS.map((interval) => (
                  <option key={interval.value} value={interval.value}>
                    {interval.name}
                  </option>
                ))}
              </select>
            </label>

            <Button getClick={handleLiveRefresh} disabled={isLiveUpdating}>
              {isLiveUpdating ? 'Обновление…' : 'Обновить'}
            </Button>
          </div>

          {/* Скелетон только при первой загрузке: при автообновлении таблицы не скрываем. */}
          <SkeletonTable status={live ? null : liveStatus} rows={10} height={40} />

          {liveStatus === 'rejected' && (
            <p className={styles.message}>
              Не удалось получить онлайн-результаты по сегментам заезда.
            </p>
          )}

          {liveStatus === 'resolved' && !liveSegments.length && (
            <p className={styles.message}>Сегменты пока никто не проехал.</p>
          )}

          {!!liveSegments.length && (
            <div className={styles.list}>
              {liveSegments.map((segment) => (
                <TableSegments
                  key={segment.segmentId}
                  segment={segment}
                  onRiderClick={setAthleteId}
                />
              ))}
            </div>
          )}
        </section>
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
