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
import { formatDistance, formatElevation, formatIncline } from '../../utils/segment';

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

  // Параметры сегмента: показываются только те, у которых есть значение.
  const params = [
    {
      id: 'type',
      Icon: IconRaceType,
      label: 'Тип',
      value: segment?.type ? SEGMENT_TYPE_LABELS[segment.type] ?? 'Сегмент' : null,
    },
    {
      id: 'distance',
      Icon: IconParamsDistance,
      label: 'Дистанция',
      value: formatDistance(segment?.distanceInKilometers),
    },
    {
      id: 'elevation',
      Icon: IconParamsAscent,
      label: 'Набор высоты',
      value: formatElevation(segment?.elevationGainInMeters),
    },
    {
      id: 'incline',
      Icon: IconParamsIncline,
      label: 'Средний уклон',
      value: formatIncline(segment?.avgInclineInPercent),
    },
  ].filter((param) => param.value != null);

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

      {segment && !!params.length && (
        <div className={styles.stats}>
          {params.map(({ id, Icon, label, value }) => (
            <div className={styles.stat} key={id}>
              <Icon squareSize={18} />
              <span className={styles.statLabel}>{label}</span>
              <span className={styles.statValue}>{value}</span>
            </div>
          ))}
        </div>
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


