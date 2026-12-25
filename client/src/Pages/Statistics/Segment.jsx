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
import PaginationArrow from '../../components/UI/Pagination/PaginationArrow';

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
// Количество карт маршрутов, одновременно видимых в слайдере.
const ROUTE_SLIDER_PAGE_SIZE = 2;
// Горизонтальный промежуток между картами в слайдере, px.
const ROUTE_SLIDER_GAP = 12;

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
  const [activeRoutePage, setActiveRoutePage] = useState(0);

  const dispatch = useDispatch();
  const { segmentPage, segmentPageStatus, error } = useSelector((state) => state.segments);

  const segment = segmentPage?.segment;
  const routeSlides = segment?.routes ?? [];
  const routePageCount = Math.ceil(routeSlides.length / ROUTE_SLIDER_PAGE_SIZE);
  const activeRoutePageIndex = Math.min(activeRoutePage, Math.max(routePageCount - 1, 0));
  const visibleRoutes = routeSlides.slice(
    activeRoutePageIndex * ROUTE_SLIDER_PAGE_SIZE,
    (activeRoutePageIndex + 1) * ROUTE_SLIDER_PAGE_SIZE
  );
  const routeSliderTransform =
    activeRoutePageIndex === 0
      ? 'translateX(0)'
      : `translateX(calc(-${activeRoutePageIndex * 100}% - ${
          activeRoutePageIndex * ROUTE_SLIDER_GAP
        }px))`;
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
    setActiveRoutePage(0);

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

      {!!routeSlides.length && (
        <div
          className={styles.routeSlider}
          role="region"
          aria-roledescription="carousel"
          aria-label="Карты маршрутов сегмента"
        >
          <div className={styles.routeSliderViewport}>
            <div
              className={styles.routeSliderTrack}
              style={{ transform: routeSliderTransform }}
            >
              {routeSlides.map((route, index) => (
                <figure
                  className={styles.routeMap}
                  key={route.id}
                  aria-hidden={
                    index < activeRoutePageIndex * ROUTE_SLIDER_PAGE_SIZE ||
                    index >= (activeRoutePageIndex + 1) * ROUTE_SLIDER_PAGE_SIZE
                  }
                >
                  <img
                    src={route.imageUrl}
                    alt={`Карта маршрута ${route.name}`}
                    loading="lazy"
                    decoding="async"
                  />
                </figure>
              ))}
            </div>

            {routeSlides.length > 1 && (
              <>
                <PaginationArrow
                  direction="prev"
                  className={cn(
                    styles.routeSliderArrow,
                    styles.routeSliderArrowPrev
                  )}
                  ariaLabel="Предыдущие карты маршрутов"
                  disabled={activeRoutePageIndex === 0}
                  onClick={() => setActiveRoutePage(activeRoutePageIndex - 1)}
                />
                <PaginationArrow
                  direction="next"
                  className={cn(
                    styles.routeSliderArrow,
                    styles.routeSliderArrowNext
                  )}
                  ariaLabel="Следующие карты маршрутов"
                  disabled={activeRoutePageIndex === routePageCount - 1}
                  onClick={() => setActiveRoutePage(activeRoutePageIndex + 1)}
                />
              </>
            )}
          </div>

          <div className={styles.routeMapCaptions}>
            {visibleRoutes.map((route) => (
              <p className={styles.routeMapName} key={route.id}>
                {route.name}
              </p>
            ))}
          </div>

          {routePageCount > 1 && (
            <div className={styles.routeSliderDots}>
              {Array.from({ length: routePageCount }, (_, index) => (
                <button
                  type="button"
                  className={cn(styles.routeSliderDot, {
                    [styles.routeSliderDot_active]: index === activeRoutePageIndex,
                  })}
                  key={index}
                  aria-label={`Показать маршруты ${index * ROUTE_SLIDER_PAGE_SIZE + 1}–${Math.min(
                    (index + 1) * ROUTE_SLIDER_PAGE_SIZE,
                    routeSlides.length
                  )}`}
                  aria-current={index === activeRoutePageIndex ? 'true' : undefined}
                  onClick={() => setActiveRoutePage(index)}
                />
              ))}
            </div>
          )}
        </div>
      )}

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


