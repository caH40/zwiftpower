import { useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import cn from 'classnames';

import useTitle from '../../hook/useTitle';
import { fetchSegmentPage } from '../../redux/features/api/segments/fetchSegments';
import { resetSegmentPage } from '../../redux/features/api/segments/segmentsSlice';
import TableSegmentResults from '../../components/Tables/TableSegmentResults/TableSegmentResults';
import SkeletonTable from '../../components/SkeletonLoading/SkeletonTable/SkeletonTable';
import { HelmetComponent } from '../../components/Helmets/HelmetComponent';
import IconRaceType from '../../components/icons/IconRaceType';
import IconParamsWorld from '../../components/icons/Params/IconParamsWorld';
import IconParamsDistance from '../../components/icons/Params/IconParamsDistance';
import IconParamsAscent from '../../components/icons/Params/IconParamsAscent';
import IconParamsIncline from '../../components/icons/Params/IconParamsIncline';

import styles from './Segment.module.css';

// Подписи переключателя пола.
const GENDERS = [
  { value: 'male', label: 'Мужчины' },
  { value: 'female', label: 'Женщины' },
];

// Подписи типов сегментов.
const SEGMENT_TYPE_LABELS = {
  sprint: 'Спринт',
  climb: 'Подъём',
  lap: 'Круг',
  segment: 'Сегмент',
};

/**
 * Дистанция сегмента в километрах.
 *
 * @param {number|null} distance - Дистанция, км.
 * @returns {string} Форматированная дистанция.
 */
function formatDistance(distance) {
  return distance != null ? `${distance.toFixed(2)} км` : '—';
}

/**
 * Набор высоты на сегменте.
 *
 * @param {number|null} elevation - Набор высоты, м.
 * @returns {string} Форматированный набор высоты.
 */
function formatElevation(elevation) {
  return elevation != null ? `${Math.round(elevation)} м` : '—';
}

/**
 * Средний уклон сегмента.
 *
 * @param {number|null} incline - Уклон, %.
 * @returns {string} Форматированный уклон.
 */
function formatIncline(incline) {
  return incline != null ? `${incline.toFixed(1)} %` : '—';
}

/**
 * Страница сегмента: лучшие результаты всех райдеров на сегменте
 * с переключателем «Мужчины / Женщины».
 */
export default function Segment() {
  const { segmentId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const gender = searchParams.get('gender') === 'female' ? 'female' : 'male';

  const dispatch = useDispatch();
  const { segmentPage, segmentPageStatus, error } = useSelector((state) => state.segments);

  const segment = segmentPage?.segment;
  const genderLabel = GENDERS.find((item) => item.value === gender)?.label;

  useTitle(segment?.name ? `Сегмент ${segment.name}` : 'Сегмент');

  useEffect(() => {
    dispatch(fetchSegmentPage({ segmentId }));

    return () => dispatch(resetSegmentPage());
  }, [dispatch, segmentId]);

  const rows = (gender === 'female' ? segmentPage?.female : segmentPage?.male) ?? [];
  const rowsTotal = (gender === 'female' ? segmentPage?.femaleTotal : segmentPage?.maleTotal) ?? 0;

  return (
    <section>
      <HelmetComponent
        title={
          segment?.name
            ? `${segment.name} — результаты на сегменте в Zwift (Звифт)`
            : 'Сегмент в Zwift (Звифт) — результаты райдеров'
        }
        canonical={`/race/statistics/segments/${segmentId}`}
        description={
          segment?.name
            ? `Лучшие результаты райдеров на сегменте ${segment.name} в Zwift (Звифт): время, мощность и удельная мощность, раздельно среди мужчин и женщин.`
            : 'Лучшие результаты райдеров на сегменте в Zwift (Звифт): время, мощность и удельная мощность, раздельно среди мужчин и женщин.'
        }
        image="/images/open_graph/statistics.png"
      />


      <h2 className={styles.title}>{segment?.name ?? 'Сегмент'}</h2>

      {segment && (
        <div className={styles.meta}>
          <IconParamsWorld squareSize={18} />
          <span>
            {segment.worlds?.length
              ? segment.worlds.map((world) => world.name).join(', ')
              : '—'}
            {segment.direction === 'reverse' && ' · reverse'}
          </span>
        </div>
      )}

      {segment && (
        <>
          <div className={styles.stats}>
            <div className={styles.stat}>
              <div className={styles.statLabel}>
                <IconRaceType squareSize={18} />
                Тип
              </div>
              <span className={styles.statValue}>
                {SEGMENT_TYPE_LABELS[segment.type] ?? 'Сегмент'}
              </span>
            </div>
            <div className={styles.stat}>
              <div className={styles.statLabel}>
                <IconParamsDistance squareSize={18} />
                Дистанция
              </div>
              <span className={styles.statValue}>
                {formatDistance(segment.distanceInKilometers)}
              </span>
            </div>
            <div className={styles.stat}>
              <div className={styles.statLabel}>
                <IconParamsAscent squareSize={18} />
                Набор высоты
              </div>
              <span className={styles.statValue}>
                {formatElevation(segment.elevationGainInMeters)}
              </span>
            </div>
            <div className={styles.stat}>
              <div className={styles.statLabel}>
                <IconParamsIncline squareSize={18} />
                Средний уклон
              </div>
              <span className={styles.statValue}>
                {formatIncline(segment.avgInclineInPercent)}
              </span>
            </div>
          </div>

          <p className={styles.description}>
            {[
              SEGMENT_TYPE_LABELS[segment.type] ?? 'Сегмент',
              segment.distanceInKilometers != null
                ? `длина ${formatDistance(segment.distanceInKilometers)}`
                : null,
              segment.elevationGainInMeters != null
                ? `набор высоты ${formatElevation(segment.elevationGainInMeters)}`
                : null,
              segment.avgInclineInPercent != null
                ? `средний уклон ${formatIncline(segment.avgInclineInPercent)}`
                : null,
              segment.direction === 'reverse' ? 'обратное направление' : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </>
      )}

      <div className={styles.top}>
        <div className={styles.switch}>
          {GENDERS.map((item) => (
            <button
              type="button"
              key={item.value}
              className={cn(styles.switchButton, {
                [styles.switchButton_active]: gender === item.value,
              })}
              onClick={() => setSearchParams({ gender: item.value })}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <SkeletonTable status={segmentPageStatus} rows={11} height={40} />

      {segmentPageStatus === 'rejected' && (
        <p className={styles.message}>
          {error || 'Не удалось получить результаты на сегменте.'}
        </p>
      )}

      {segmentPageStatus === 'resolved' && !rows.length && (
        <p className={styles.message}>Результатов на сегменте нет.</p>
      )}

      {!!rows.length && (
        <TableSegmentResults
          results={rows}
          caption={`${genderLabel}: ${rowsTotal} результатов`}
        />
      )}
    </section>
  );
}


