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
import IconParamsWorld from '../../components/icons/Params/IconParamsWorld';
import SegmentParams from '../../components/SegmentParams/SegmentParams';
import { GENDERS } from '../../assets/genders';

import styles from './Segment.module.css';

// Варианты переключателя таблицы: общий зачёт и раздельно по полу.
const SEGMENT_GENDERS = [{ value: 'all', label: 'Все' }, ...GENDERS];

/**
 * Страница сегмента: лучшие результаты всех райдеров на сегменте
 * с переключателем «Все / Мужчины / Женщины».
 */
export default function Segment() {
  const { segmentId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const genderParam = searchParams.get('gender');
  const gender = SEGMENT_GENDERS.some((item) => item.value === genderParam)
    ? genderParam
    : 'male';

  const dispatch = useDispatch();
  const { segmentPage, segmentPageStatus, error } = useSelector((state) => state.segments);

  const segment = segmentPage?.segment;
  const genderLabel = SEGMENT_GENDERS.find((item) => item.value === gender)?.label;

  useTitle(segment?.name ? `Сегмент ${segment.name}` : 'Сегмент');

  useEffect(() => {
    dispatch(fetchSegmentPage({ segmentId }));

    return () => dispatch(resetSegmentPage());
  }, [dispatch, segmentId]);

  const rowsByGender = {
    all: segmentPage?.all,
    male: segmentPage?.male,
    female: segmentPage?.female,
  };
  const totalsByGender = {
    all: segmentPage?.allTotal,
    male: segmentPage?.maleTotal,
    female: segmentPage?.femaleTotal,
  };
  const rows = rowsByGender[gender] ?? [];
  const rowsTotal = totalsByGender[gender] ?? 0;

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

      {segment && <SegmentParams params={segment} className={styles.params} />}

      <div className={styles.top}>
        <div className={styles.switch}>
          {SEGMENT_GENDERS.map((item) => (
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


