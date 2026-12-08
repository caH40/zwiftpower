import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import TableSegments from '../Tables/TableSegments/TableSegments';
import PopupSegmentsAthlete from '../PopupSegmentsAthlete/PopupSegmentsAthlete';
import SkeletonTable from '../SkeletonLoading/SkeletonTable/SkeletonTable';
import Button from '../UI/Button/Button';
import IconOpenClose from '../icons/IconOpenClose';
import NavBarButtons from '../UI/NavBarButtons/NavBarButtons';
import { getAlert } from '../../redux/features/alertMessageSlice';
import {
  fetchSegmentsBest,
  fetchSegmentsLive,
  fetchUpdateSegments,
  fetchUpdateSegmentsLive,
} from '../../redux/features/api/segments/fetchSegments';
import { resetSegments } from '../../redux/features/api/segments/segmentsSlice';

import styles from './SegmentsResults.module.css';

// Варианты периода автообновления онлайн-результатов, минуты.
const LIVE_INTERVALS = [
  { value: 1, name: '1 мин' },
  { value: 5, name: '5 мин' },
];

// Период автообновления онлайн-результатов по умолчанию, минуты.
const DEFAULT_LIVE_INTERVAL = 5;

/**
 * Формат обратного отсчёта до обновления (мм:сс).
 *
 * @param {number} seconds - Осталось секунд.
 * @returns {string} Время в формате мм:сс.
 */
function formatCountdown(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;

  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

/**
 * Номера кругов, по которым есть результаты на сегментах.
 *
 * @param {Array<Object>} segments - Сегменты заезда с лучшими результатами.
 * @returns {number[]} Номера кругов по возрастанию.
 */
function getLapNumbers(segments) {
  const laps = new Set();

  for (const segment of segments) {
    for (const lap of segment.laps ?? []) {
      if (lap.results?.length) {
        laps.add(lap.lap);
      }
    }
  }

  return [...laps].sort((a, b) => a - b);
}

/**
 * Блок с лучшими результатами райдеров по сегментам заезда (страница результатов, вкладка «Сегменты»).
 * Для идущего заезда дополнительно показываются онлайн-результаты с автообновлением.
 *
 * @param {Object} props - Пропсы компонента.
 * @param {string|number} props.eventId - Id заезда в Zwift.
 * @param {Object} [props.event] - Данные заезда (организатор, клуб).
 */
export default function SegmentsResults({ eventId, event }) {
  const dispatch = useDispatch();
  const { best, bestStatus, live, liveStatus, error } = useSelector(
    (state) => state.segments
  );

  // Управление онлайн-сегментами: админ, организатор этого заезда и модераторы клуба заезда.
  const { role, organizer, moderator } = useSelector(
    (state) => state.checkAuth.value.user
  );
  const isAdmin = role === 'admin';
  const isEventOrganizer = Boolean(
    organizer && event?.organizerId && String(event.organizerId) === String(organizer)
  );
  const isEventModerator = Boolean(
    moderator?.clubs?.includes(event?.microserviceExternalResourceId)
  );
  const canManageLive = isAdmin || isEventOrganizer || isEventModerator;

  // Id атлета, для которого открывается окно с результатами по сегментам.
  const [athleteId, setAthleteId] = useState(null);
  // Временное состояние кнопки обновления данных по сегментам.
  const [isUpdating, setIsUpdating] = useState(false);
  // Временное состояние кнопки обновления онлайн-результатов.
  const [isLiveUpdating, setIsLiveUpdating] = useState(false);
  // Период автообновления онлайн-результатов, минуты.
  const [liveInterval, setLiveInterval] = useState(DEFAULT_LIVE_INTERVAL);
  // Осталось секунд до следующего автообновления онлайн-результатов.
  const [secondsLeft, setSecondsLeft] = useState(DEFAULT_LIVE_INTERVAL * 60);
  // Выбранный круг таблиц сегментов: null — лучшие времена за весь заезд.
  const [selectedLap, setSelectedLap] = useState(null);
  // Выбранный кнопкой сегмент заезда: null — первый сегмент в списке.
  const [selectedSegmentId, setSelectedSegmentId] = useState(null);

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
  const liveSegments = live?.segments ?? [];
  const liveUpdatedAt = live?.updatedAt
    ? new Date(live.updatedAt).toLocaleTimeString('ru-RU')
    : null;

  // Номера кругов с результатами: зависят от того, сколько проехали райдеры.
  const lapNumbers = getLapNumbers(hasResults ? segments : liveSegments);
  const activeLap = lapNumbers.includes(selectedLap) ? selectedLap : null;
  const canSelectLap = lapNumbers.length > 1;

  // Результаты сегмента для выбранного круга или лучшие за весь заезд.
  const getSegmentResults = (segment) =>
    activeLap == null
      ? segment.results ?? []
      : segment.laps?.find((lap) => lap.lap === activeLap)?.results ?? [];

  // Сегменты с результатами в выбранном режиме (за заезд или за круг).
  const visibleLiveSegments = liveSegments.filter(
    (segment) => getSegmentResults(segment).length
  );

  // Сегменты заезда для панели кнопок: итоговые результаты, пока их нет — онлайн.
  const segmentsForButtons = hasResults ? segments : liveSegments;
  const segmentButtons = segmentsForButtons.map((segment) => ({
    id: segment.segmentId,
    name: segment.segmentName || `Сегмент ${segment.segmentId}`,
  }));

  // Активный сегмент: выбранный кнопкой или первый в списке.
  const activeSegment =
    segmentsForButtons.find((segment) => segment.segmentId === selectedSegmentId) ??
    segmentsForButtons[0] ??
    null;
  const activeSegmentResults = activeSegment ? getSegmentResults(activeSegment) : [];

  // Онлайн-блок скрываем, как только появились итоговые таблицы сегментов.
  // После финиша он остаётся, пока итоговых результатов ещё нет.
  const showLive = !hasResults && (isLive || visibleLiveSegments.length > 0);

  // Обратный отсчёт до следующего автообновления онлайн-результатов.
  useEffect(() => {
    if (!isLive) {
      return undefined;
    }

    setSecondsLeft(liveInterval * 60);

    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [isLive, liveInterval]);

  // Автообновление онлайн-результатов по выбранному периоду.
  useEffect(() => {
    if (!isLive || secondsLeft > 0) {
      return;
    }

    dispatch(fetchSegmentsLive({ eventId }));
    setSecondsLeft(liveInterval * 60);
  }, [dispatch, eventId, isLive, liveInterval, secondsLeft]);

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

  // Ручное обновление онлайн-результатов: сбор данных из API Zwift запускают
  // администратор, организатор или модератор клуба.
  const handleLiveRefresh = async () => {
    setIsLiveUpdating(true);

    if (canManageLive) {
      await dispatch(fetchUpdateSegmentsLive({ eventId }));
    }

    await dispatch(fetchSegmentsLive({ eventId }));
    setSecondsLeft(liveInterval * 60);
    setIsLiveUpdating(false);
  };

  return (
    <>
      {/* Кнопки сегментов заезда: показывается таблица сегмента, чья кнопка активна. */}
      {!!segmentButtons.length && (
        <div className={styles.nav}>
          <NavBarButtons
            items={segmentButtons}
            activeId={activeSegment?.segmentId}
            onSelect={setSelectedSegmentId}
            ariaLabel="Сегмент заезда"
          />
        </div>
      )}

      {/* Выбор данных в таблицах сегментов: лучшие времена за заезд или за круг. */}
      {(canSelectLap || isAdmin) && (
        <div className={styles.top}>
          {canSelectLap && (
            <div className={styles.selectBox}>
              <select
                className={styles.select}
                aria-label="Показывать"
                value={activeLap ?? ''}
                onChange={(e) =>
                  setSelectedLap(e.target.value === '' ? null : Number(e.target.value))
                }
              >
                <option value="">За заезд</option>
                {lapNumbers.map((lap) => (
                  <option key={lap} value={lap}>
                    Круг {lap}
                  </option>
                ))}
              </select>

              {/* Стрелка как у кнопки «Данные CP» на странице результатов */}
              <IconOpenClose />
            </div>
          )}

          {/* Временная кнопка обновления данных по сегментам заезда (только для админа). */}
          {isAdmin && (
            <Button getClick={handleUpdateSegments} disabled={isUpdating}>
              {isUpdating ? 'Обновление…' : 'Обновить данные сегментов'}
            </Button>
          )}
        </div>
      )}

      {/* Онлайн-результаты идущего заезда. */}
      {showLive && (
        <section className={styles.live}>
          <div className={styles.live__head}>
            <h3 className={styles.live__title}>Онлайн-результаты на сегментах</h3>

            <div className={styles.live__status}>
              {liveUpdatedAt && (
                <div className={styles.live__badge}>
                  <span className={styles.live__badgeLabel}>обновлено в</span>
                  <span className={styles.live__badgeTimeRed}>{liveUpdatedAt}</span>
                </div>
              )}

              {isLive && (
                <div className={styles.live__badge}>
                  <span className={styles.live__badgeLabel}>до обновления</span>
                  <span className={styles.live__badgeTimeGreen}>
                    {formatCountdown(secondsLeft)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {canManageLive && (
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
          )}

          {/* Скелетон только при первой загрузке: при автообновлении таблицы не скрываем. */}
          <SkeletonTable status={live ? null : liveStatus} rows={10} height={40} />

          {liveStatus === 'rejected' && (
            <p className={styles.message}>
              Не удалось получить онлайн-результаты по сегментам заезда.
            </p>
          )}

          {liveStatus === 'resolved' && !visibleLiveSegments.length && (
            <p className={styles.message}>Сегменты пока никто не проехал.</p>
          )}

          {!!activeSegmentResults.length && (
            <div className={styles.list}>
              <TableSegments
                segment={activeSegment}
                results={activeSegmentResults}
                onRiderClick={setAthleteId}
              />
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

      {/* Таблица активного сегмента (лучшие времена за заезд или за выбранный круг). */}
      {hasResults && !!activeSegmentResults.length && (
        <div className={styles.list}>
          <TableSegments
            segment={activeSegment}
            results={activeSegmentResults}
            onRiderClick={setAthleteId}
          />
        </div>
      )}

      {hasResults && activeSegment && !activeSegmentResults.length && (
        <p className={styles.message}>На выбранном круге данных по этому сегменту нет.</p>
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
