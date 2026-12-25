import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';

import useTitle from '../../hook/useTitle';
import TableRaceResults from '../../components/Tables/TableRaceResults/TableRaceResults';
import DescriptionEventZwift from '../../components/DescriptionEventZwift/DescriptionEventZwift';
import NavBarResultsRaceTable from '../../components/UI/NavBarResultsRaceTable/NavBarResultsRaceTable';
import { resetFilterCategory } from '../../redux/features/filterCategorySlice';
import { fetchResultEvent, resetResults } from '../../redux/features/api/eventResultSlice';
import { resetSortColumnTable, setSortColumnTable } from '../../redux/features/sortTableSlice';
import ServiceBox from '../../components/ServiceBox/ServiceBox';
import { HelmetRaceResults } from '../../components/Helmets/HelmetRaceResults';
import NavBarResultsRace from '../../components/UI/NavBarResultsRace/NavBarResultsRace';
import SkeletonDescEvent from '../../components/SkeletonLoading/SkeletonDescEvent/SkeletonDescEvent';
import SkeletonTable from '../../components/SkeletonLoading/SkeletonTable/SkeletonTable';
import AdSeriesSolo from '../../components/AdSeries/AdSeriesSolo';
import SkeletonSeriesAd from '../../components/SkeletonLoading/SkeletonSeriesAd/SkeletonSeriesAd';
import ButtonDraw from '../../components/UI/ButtonDraw/ButtonDraw';
import SegmentsResults from '../../components/SegmentsResults/SegmentsResults';
import { fetchPrizesByEvent } from '../../redux/features/api/prizes/fetchPrizesByEvent';
import { resetEventPrizes } from '../../redux/features/api/prizes/prizesSlice';
import { resetPowerSource } from '../../redux/features/filterPowerSourceSlice';
import Pagination from '../../components/UI/Pagination/Pagination';
import { lsPrefixRaceResults } from '../../constants/localstorage';

import styles from './RaceResults.module.css';

// Уникальный ключ для идентификации сортировки таблицы в данном компоненте.
const COMPONENT_ID = 'RaceResults';
const localStoragePageSizeKey = `${lsPrefixRaceResults}pageSize`;

/**
 * Страница заезда: результаты, сегменты или сход. Страница определяется URL
 * (`/race/results/:eventId`, `/race/segments/:eventId`, `/race/dnf/:eventId`).
 *
 * @param {Object} props - Пропсы компонента.
 * @param {'results' | 'segments' | 'dnf'} [props.page] - Отображаемая страница заезда.
 */
function RaceResults({ page = 'results', gender = 'all' }) {
  const { eventId } = useParams();

  const {
    eventData,
    resultsPrepared,
    resultsDnf,
    categories,
    quantityPages,
    status: statusFetchResults,
  } = useSelector((state) => state.fetchEventResult);
  // Выбранная категория протокола: фильтрация и пагинация выполняются на сервере.
  const { name: categoryName } = useSelector((state) => state.filterCategory.value);
  const category = categoryName === 'All' ? undefined : categoryName;
  const categoryRef = useRef(category);
  const pageCurrent = page;
  const { eventPrizes } = useSelector((state) => state.prizes);

  // Номер страницы пагинации результатов заезда (по 50 результатов).
  const [pageNumber, setPageNumber] = useState(1);
  const [docsOnPage, setDocsOnPage] = useState(
    () => localStorage.getItem(localStoragePageSizeKey) || 50
  );
  // В режиме сравнения таблица сама ограничивает набор строк выбранными райдерами.
  const [isComparingResults, setIsComparingResults] = useState(false);

  // При переходе на другой заезд пагинация начинается с первой страницы.
  const [eventIdCurrent, setEventIdCurrent] = useState(eventId);
  if (eventIdCurrent !== eventId) {
    setEventIdCurrent(eventId);
    setPageNumber(1);
  }

  useTitle('Результаты заезда');

  useEffect(() => {
    localStorage.setItem(localStoragePageSizeKey, docsOnPage);
  }, [docsOnPage]);

  useEffect(() => {
    setIsComparingResults(false);
  }, [eventId, pageCurrent, categoryName, docsOnPage]);

  // Данные уже загружены именно для этого заезда.
  const isEventDataActual =
    Boolean(eventData?.id) && String(eventData.id) === String(eventId);

  // Скелетоны показываются только при первой загрузке заезда: при смене вкладок
  // и страниц пагинации данные уже есть, и страница не должна уходить в загрузку.
  const isInitialLoading = statusFetchResults === 'loading' && !isEventDataActual;
  const statusForSkeletons = isInitialLoading ? 'loading' : 'resolved';

  const dispatch = useDispatch();

  useEffect(() => {
    // При открытии страницы всегда показываются данные из FIT-файла.
    dispatch(resetPowerSource());
    dispatch(
      setSortColumnTable({ columnName: 'Время', isRasing: true, componentId: COMPONENT_ID })
    );
    dispatch(fetchPrizesByEvent({ eventId }));

    return () => {
      dispatch(resetFilterCategory());
      dispatch(resetResults());
      dispatch(resetSortColumnTable());
      dispatch(resetEventPrizes());
    };
  }, [eventId, dispatch]);

  // Результаты заезда постранично. Сошедшие райдеры приходят в том же ответе,
  // поэтому переключение вкладок «Результаты»/«Сход» не вызывает повторную загрузку.
  // При смене категории сначала возвращаемся на первую страницу, затем запрашиваем
  // отфильтрованный протокол — количество страниц считает сервер.
  useEffect(() => {
    if (categoryRef.current !== category) {
      categoryRef.current = category;

      if (pageNumber !== 1) {
        setPageNumber(1);
        return;
      }
    }

    dispatch(fetchResultEvent({ eventId, page: pageNumber, category, docsOnPage }));
  }, [eventId, pageNumber, category, docsOnPage, dispatch]);

  useEffect(() => {
    if (['classicGroup', 'newbies'].includes(eventData.typeRaceCustom)) {
      dispatch(
        setSortColumnTable({
          columnName: 'Категория',
          isRasing: true,
          componentId: COMPONENT_ID,
        })
      );
    }
  }, [eventData, dispatch]);

  return (
    <>
      <HelmetRaceResults
        eventId={eventId}
        page={pageCurrent}
        image={eventData.imageUrl}
        name={eventData.name}
        eventStart={eventData.eventStart}
        organizer={eventData.organizer}
        typeRaceCustom={eventData.typeRaceCustom}
      />

      <section className={styles.wrapper}>
        {/* Скелетон загрузки для Постера */}
        <SkeletonDescEvent status={statusForSkeletons} />
        <SkeletonSeriesAd status={statusForSkeletons} />

        {isEventDataActual && <DescriptionEventZwift event={eventData} eventId={eventId} />}

        {eventData?.seriesId?.urlSlug && (
          <div className={styles.wrapper__series}>
            <AdSeriesSolo urlSlug={eventData.seriesId?.urlSlug} pageType="results" />
          </div>
        )}

        {!!eventPrizes.length && (
          <div className={styles.box__draw}>
            <ButtonDraw href={`/race/draws/${eventId}`}>Розыгрыш призов</ButtonDraw>
          </div>
        )}

        <nav className={styles.block__nav}>
          {/* Переключение между страницами: Результаты, Сегменты (админ) и Сход */}
          <NavBarResultsRace />

          {/* Фильтры данных в таблице (для вкладок результатов и схода) */}
          {pageCurrent !== 'segments' && (
            <NavBarResultsRaceTable
              results={resultsPrepared}
              categoriesButton={categories}
              docsOnPage={docsOnPage}
              setDocsOnPage={setDocsOnPage}
              setPage={setPageNumber}
              hideDocsOnPage={pageCurrent !== 'results'}
              showPowerSource={true}
              fullColumnSettings={true}
            />
          )}
        </nav>

        {/* Скелетон загрузки для Таблицы */}
        {pageCurrent !== 'segments' && (
          <SkeletonTable status={statusForSkeletons} rows={+docsOnPage} height={40} />
        )}

        {pageCurrent === 'results' && isEventDataActual && !!resultsPrepared.length && (
          <>
            <section className={styles.wrapper__wide}>
              <TableRaceResults
                results={resultsPrepared.filter((result) => result.disqualification !== 'DNF')}
                event={eventData}
                status={statusFetchResults}
                docsOnPage={20}
                selectionKey={`${eventId}:${categoryName ?? 'All'}:${pageCurrent}:${docsOnPage}`}
                onComparisonChange={setIsComparingResults}
              />
            </section>
            <ServiceBox
              updated={eventData.updated}
              modifiedResults={eventData.modifiedResults}
            />
            {quantityPages > 1 && !isComparingResults && (
              <Pagination quantityPages={quantityPages} page={pageNumber} setPage={setPageNumber} />
            )}
          </>
        )}

        {/* страница с лучшими результатами по сегментам заезда */}

        {pageCurrent === 'segments' && (
          <section className={styles.wrapper__wide}>
            <SegmentsResults eventId={eventId} event={eventData} gender={gender} />
          </section>
        )}

        {/* страница для дисквалификации результатов: сошедшие приходят в общем ответе */}

        {pageCurrent === 'dnf' && isEventDataActual && !!resultsDnf.length && (
          <>
            <section className={styles.wrapper__wide}>
              <TableRaceResults
                results={resultsDnf}
                event={eventData}
                selectionKey={`${eventId}:${categoryName ?? 'All'}:${pageCurrent}:${docsOnPage}`}
                onComparisonChange={setIsComparingResults}
              />
            </section>
            <ServiceBox
              updated={eventData.updated}
              modifiedResults={eventData.modifiedResults}
            />
          </>
        )}
      </section>
    </>
  );
}

export default RaceResults;
