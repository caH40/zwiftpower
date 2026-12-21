import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';

import TableSegments from '../Tables/TableSegments/TableSegments';
import PopupSegmentsAthlete from '../PopupSegmentsAthlete/PopupSegmentsAthlete';
import SkeletonTable from '../SkeletonLoading/SkeletonTable/SkeletonTable';
import SegmentParams from '../SegmentParams/SegmentParams';
import Button from '../UI/Button/Button';
import IconOpenClose from '../icons/IconOpenClose';
import NavBarButtons from '../UI/NavBarButtons/NavBarButtons';
import buttonStyles from '../UI/Filters/ButtonForFilter/ButtonForFilter.module.css';
import { GENDERS } from '../../assets/genders';
import { getButtonClasses } from '../../utils/buttonClasses';
import { getAlert } from '../../redux/features/alertMessageSlice';
import {
  fetchSegmentsBest,
  fetchSegmentsLive,
  fetchUpdateSegments,
  fetchUpdateSegmentsLive,
} from '../../redux/features/api/segments/fetchSegments';
import { resetSegments } from '../../redux/features/api/segments/segmentsSlice';

import styles from './SegmentsResults.module.css';

// Варианты страниц таблиц сегментов: все результаты и раздельно по полу.
const GENDER_OPTIONS = [{ value: 'all', label: 'Все' }, ...GENDERS];

/** Пол результата райдера на сегменте. */
function getResultGender(result) {
  const gender = result?.profile?.gender;

  if (typeof gender === 'string') {
    const value = gender.toLowerCase();

    if (value === 'male' || value === 'female') {
      return value;
    }
  }

  if (result?.male === true) {
    return 'male';
  }

  if (result?.male === false) {
    return 'female';
  }

  return null;
}

/** Результаты выбранного пола. */
function filterResultsByGender(results, gender) {
  if (!results?.length) {
    return [];
  }

  if (gender === 'all') {
    return results;
  }

  return results.filter((result) => getResultGender(result) === gender);
}

/** Сегменты с результатами выбранного пола. */
function filterSegmentsByGender(segments, gender) {
  if (gender === 'all') {
    return segments ?? [];
  }

  return (segments ?? [])
    .map((segment) => ({
      ...segment,
      results: filterResultsByGender(segment.results, gender),
      laps: (segment.laps ?? [])
        .map((lap) => ({
          ...lap,
          results: filterResultsByGender(lap.results, gender),
        }))
        .filter((lap) => lap.results.length > 0),
    }))
    .filter(
      (segment) =>
        segment.results.length > 0 || segment.laps.some((lap) => lap.results.length > 0)
    );
}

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
 * Ключ прохождения сегмента: круг и номер попытки внутри круга.
 *
 * @param {Object} item - Прохождение из ответа API.
 * @returns {string} Ключ прохождения.
 */
function getPassageKey(item) {
  return `${item.lap}:${item.pass ?? 1}`;
}

/**
 * Варианты выбора прохождений сегмента: круг + попытка.
 *
 * @param {Object} segment - Сегмент заезда с результатами.
 * @returns {Array<{ key: string, lap: number, pass: number, passCount: number }>} Варианты.
 */
function getSegmentPassageOptions(segment) {
  const options = new Map();

  for (const item of segment.laps ?? []) {
    if (!item.results?.length) {
      continue;
    }

    const pass = item.pass ?? 1;
    const key = getPassageKey(item);

    if (!options.has(key)) {
      options.set(key, {
        key,
        lap: item.lap,
        pass,
        passCount: item.passCount ?? segment.passCount ?? 1,
      });
    }
  }

  return [...options.values()].sort((a, b) => a.lap - b.lap || a.pass - b.pass);
}

/**
 * Подпись варианта прохождения в селекте.
 *
 * @param {Object} option - Вариант прохождения.
 * @returns {string} Подпись.
 */
function getPassageOptionLabel(option) {
  if (option.passCount > 1) {
    return `Круг ${option.lap} / попытка ${option.pass}`;
  }

  return `Круг ${option.lap}`;
}

/**
 * Результаты сегмента для выбранного прохождения.
 * Без выбранного прохождения возвращаются лучшие результаты за весь заезд.
 *
 * @param {Object} segment - Сегмент заезда с результатами.
 * @param {string|null} passageKey - Ключ выбранного прохождения.
 * @returns {Array<Object>} Результаты для таблицы.
 */
function getPassageResults(segment, passageKey) {
  if (passageKey == null) {
    return segment.results ?? [];
  }

  return (
    segment.laps?.find((item) => getPassageKey(item) === passageKey)?.results ?? []
  );
}

/**
 * Блок с лучшими результатами райдеров по сегментам заезда (страница результатов, вкладка «Сегменты»).
 * Для идущего заезда дополнительно показываются онлайн-результаты с автообновлением.
 *
 * @param {Object} props - Пропсы компонента.
 * @param {string|number} props.eventId - Id заезда в Zwift.
 * @param {Object} [props.event] - Данные заезда (организатор, клуб).
 * @param {'all' | 'male' | 'female'} [props.gender] - Таблица результатов по полу.
 */
export default function SegmentsResults({ eventId, event, gender = 'all' }) {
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
  // Выбранное прохождение сегмента: null — лучшие времена за весь заезд.
  const [selectedPassage, setSelectedPassage] = useState(null);
  // Выбранный кнопкой сегмент заезда: null — первый сегмент в списке.
  const [selectedSegmentId, setSelectedSegmentId] = useState(null);

  useEffect(() => {
    dispatch(fetchSegmentsBest({ eventId }));
    dispatch(fetchSegmentsLive({ eventId }));

    return () => dispatch(resetSegments());
  }, [dispatch, eventId]);

  const genderLabel =
    GENDER_OPTIONS.find((option) => option.value === gender)?.label ?? 'Все';
  const segments = filterSegmentsByGender(best?.segments, gender);
  const segmentsWithResults = segments.filter((segment) => segment.results?.length);
  const hasResults = segmentsWithResults.length > 0;

  // Онлайн-результаты текущего заезда.
  const isLive = Boolean(live?.isLive);
  const liveSegments = filterSegmentsByGender(live?.segments, gender);
  const liveUpdatedAt = live?.updatedAt
    ? new Date(live.updatedAt).toLocaleTimeString('ru-RU')
    : null;

  // Сегменты с результатами: хотя бы одно прохождение.
  const visibleLiveSegments = liveSegments.filter(
    (segment) =>
      (segment.results?.length ?? 0) > 0 ||
      (segment.laps ?? []).some((lap) => lap.results?.length)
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

  // Варианты прохождений активного сегмента и выбранный вариант.
  const passageOptions = activeSegment
    ? getSegmentPassageOptions(activeSegment)
    : [];
  const activePassage = passageOptions.some((option) => option.key === selectedPassage)
    ? selectedPassage
    : null;
  const activeResults = activeSegment
    ? getPassageResults(activeSegment, activePassage)
    : [];
  const canSelectPassage = passageOptions.length > 0;

  // Заголовок сегмента и таблица выбранного прохождения.
  const renderSegmentTable = (segment, results) => (
    <>
      <div className={styles.segmentHead}>
        <Link
          className={styles.segmentLink}
          to={`/race/statistics/segments/${segment.segmentId}`}
          title="Открыть страницу сегмента со всеми результатами"
        >
          {segment.segmentName || `Сегмент ${segment.segmentId}`}
        </Link>
        <SegmentParams params={segment.params} iconSize={16} />
      </div>

      <TableSegments
        segment={segment}
        results={results}
        onRiderClick={setAthleteId}
        showCaption={false}
      />
    </>
  );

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
      {/* Страницы таблиц сегментов: все результаты и раздельно по полу. */}
      <div className={styles.genderNav}>
        {GENDER_OPTIONS.map((option, index) => (
          <Link
            key={option.value}
            to={
              option.value === 'all'
                ? `/race/segments/${eventId}`
                : `/race/segments/${eventId}/${option.value}`
            }
            className={getButtonClasses({
              styles: buttonStyles,
              index,
              quantityBtn: GENDER_OPTIONS.length,
              isActive: gender === option.value,
            })}
            aria-current={gender === option.value ? 'page' : undefined}
          >
            {option.label}
          </Link>
        ))}
      </div>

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

      {/* Выбор данных в таблице сегмента: за заезд или конкретный круг и попытка. */}
      {(canSelectPassage || isAdmin) && (
        <div className={styles.top}>
          {canSelectPassage && (
            <div className={styles.selectBox}>
              <select
                className={styles.select}
                aria-label="Показывать"
                value={activePassage ?? ''}
                onChange={(e) => setSelectedPassage(e.target.value || null)}
              >
                <option value="">За заезд</option>
                {passageOptions.map((option) => (
                  <option key={option.key} value={option.key}>
                    {getPassageOptionLabel(option)}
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
            <p className={styles.message}>
              {gender === 'all'
                ? 'Сегменты пока никто не проехал.'
                : `У группы «${genderLabel}» пока нет онлайн-результатов на сегментах.`}
            </p>
          )}

          {!!activeResults.length && (
            <div className={styles.list}>
              {renderSegmentTable(activeSegment, activeResults)}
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
        <p className={styles.message}>
          {gender === 'all'
            ? 'Данных по сегментам заезда нет.'
            : `У группы «${genderLabel}» данных по сегментам заезда нет.`}
        </p>
      )}

      {/* Таблица выбранного прохождения активного сегмента. */}
      {hasResults && !!activeResults.length && (
        <div className={styles.list}>
          {renderSegmentTable(activeSegment, activeResults)}
        </div>
      )}

      {hasResults && activeSegment && !activeResults.length && (
        <p className={styles.message}>
          Для выбранного круга и попытки данных по этому сегменту нет.
        </p>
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
