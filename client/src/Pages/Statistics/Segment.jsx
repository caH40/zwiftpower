import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import cn from 'classnames';

import useTitle from '../../hook/useTitle';
import { fetchSegmentPage } from '../../redux/features/api/segments/fetchSegments';
import { resetSegmentPage } from '../../redux/features/api/segments/segmentsSlice';
import TableSegmentResults from '../../components/Tables/TableSegmentResults/TableSegmentResults';
import Pagination from '../../components/UI/Pagination/Pagination';
import PaginationSelect from '../../components/UI/PaginationSelect/PaginationSelect';
import SkeletonTable from '../../components/SkeletonLoading/SkeletonTable/SkeletonTable';
import { HelmetComponent } from '../../components/Helmets/HelmetComponent';
import IconParamsWorld from '../../components/icons/Params/IconParamsWorld';
import SegmentParams from '../../components/SegmentParams/SegmentParams';
import { GENDERS } from '../../assets/genders';
import { records } from '../../assets/constants';
import { lsPrefixSegment } from '../../constants/localstorage';

import styles from './Segment.module.css';

// Варианты переключателя таблицы: общий зачёт и раздельно по полу.
const SEGMENT_GENDERS = [{ value: 'all', label: 'Все' }, ...GENDERS];
// Варианты фильтра результатов по дате заезда, дни.
const PERIODS = [
  { value: 90, label: '90 дней' },
  { value: 30, label: '30 дней' },
  { value: 7, label: '7 дней' },
];
// Ключ localStorage для выбранного количества строк на странице.
const localStoragePageSizeKey = `${lsPrefixSegment}pageSize`;

/**
 * Страница сегмента: лучшие результаты всех райдеров на сегменте
 * с переключателем «Все / Мужчины / Женщины» и пагинацией.
 */
export default function Segment() {
  const { segmentId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const genderParam = searchParams.get('gender');
  // По умолчанию открывается таблица «Все» (общий зачёт).
  const gender = SEGMENT_GENDERS.some((item) => item.value === genderParam)
    ? genderParam
    : 'all';

  const [page, setPage] = useState(1);
  const initialDocsOnPage = localStorage.getItem(localStoragePageSizeKey) || 20;
  const [docsOnPage, setDocsOnPage] = useState(initialDocsOnPage);
  const [periodDays, setPeriodDays] = useState(90);

  const dispatch = useDispatch();
  const { segmentPage, segmentPageStatus, error } = useSelector((state) => state.segments);

  const segment = segmentPage?.segment;
  const genderLabel = SEGMENT_GENDERS.find((item) => item.value === gender)?.label;

  useTitle(segment?.name ? `Сегмент ${segment.name}` : 'Сегмент');

  // Запрос данных при изменении таблицы, периода, страницы или количества строк.
  useEffect(() => {
    localStorage.setItem(localStoragePageSizeKey, docsOnPage);

    dispatch(
      fetchSegmentPage({
        segmentId,
        gender,
        page,
        docsOnPage,
        period: periodDays,
      })
    );
  }, [dispatch, segmentId, gender, page, docsOnPage, periodDays]);

  useEffect(() => {
    return () => dispatch(resetSegmentPage());
  }, [dispatch, segmentId]);

  const rows = segmentPage?.results ?? [];
  const rowsTotal = segmentPage?.total ?? 0;
  const quantityPages = segmentPage?.quantityPages ?? 0;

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
          {PERIODS.map((item) => (
            <button
              type="button"
              key={item.value}
              className={cn(styles.switchButton, {
                [styles.switchButton_active]: periodDays === item.value,
              })}
              onClick={() => {
                setPeriodDays(item.value);
                setPage(1);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className={styles.controls}>
          <div className={styles.switch}>
            {SEGMENT_GENDERS.map((item) => (
              <button
                type="button"
                key={item.value}
                className={cn(styles.switchButton, {
                  [styles.switchButton_active]: gender === item.value,
                })}
                onClick={() => {
                  setSearchParams({ gender: item.value });
                  setPage(1);
                }}
              >
                {item.label}
              </button>
            ))}
          </div>

          <PaginationSelect
            docsOnPage={docsOnPage}
            setDocsOnPage={setDocsOnPage}
            records={records}
            setPage={setPage}
          />
        </div>
      </div>

      <SkeletonTable status={segmentPageStatus} rows={+docsOnPage} height={40} />

      {segmentPageStatus === 'rejected' && (
        <p className={styles.message}>
          {error || 'Не удалось получить результаты на сегменте.'}
        </p>
      )}

      {segmentPageStatus === 'resolved' && !rows.length && (
        <p className={styles.message}>За выбранный период результатов на сегменте нет.</p>
      )}

      {segmentPageStatus === 'resolved' && !!rows.length && (
        <TableSegmentResults
          results={rows}
          caption={`${genderLabel}: ${rowsTotal} результатов`}
        />
      )}

      {quantityPages > 1 && (
        <Pagination quantityPages={quantityPages} page={page} setPage={setPage} />
      )}
    </section>
  );
}


