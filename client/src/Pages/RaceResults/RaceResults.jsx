import { useEffect, useState } from 'react';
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

import styles from './RaceResults.module.css';

// Уникальный ключ для идентификации сортировки таблицы в данном компоненте.
const COMPONENT_ID = 'RaceResults';

/**
 * Страница заезда: результаты, сегменты или сход. Страница определяется URL
 * (`/race/results/:eventId`, `/race/segments/:eventId`, `/race/dnf/:eventId`).
 *
 * @param {Object} props - Пропсы компонента.
 * @param {'results' | 'segments' | 'dnf'} [props.page] - Отображаемая страница заезда.
 */
function RaceResults({ page = 'results' }) {
  const { eventId } = useParams();

  const {
    eventData,
    resultsPrepared,
    quantityPages,
    status: statusFetchResults,
  } = useSelector((state) => state.fetchEventResult);
  const pageCurrent = page;
  const { eventPrizes } = useSelector((state) => state.prizes);

  // Номер страницы пагинации для вкладок «Результаты» и «Сход» (по 50 результатов).
  const [pageNumber, setPageNumber] = useState(1);
  const [pageNumberDnf, setPageNumberDnf] = useState(1);
  const isDnf = pageCurrent === 'dnf';
  const pageNested = isDnf ? pageNumberDnf : pageNumber;
  const setPageNested = isDnf ? setPageNumberDnf : setPageNumber;

  // При переходе на другой заезд пагинация начинается с первой страницы.
  const [eventIdCurrent, setEventIdCurrent] = useState(eventId);
  if (eventIdCurrent !== eventId) {
    setEventIdCurrent(eventId);
    setPageNumber(1);
    setPageNumberDnf(1);
  }

  useTitle('Результаты заезда');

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

  // Результаты заезда постранично, для вкладки «Сход» — только сошедшие райдеры.
  useEffect(() => {
    dispatch(fetchResultEvent({ eventId, page: pageNested, dnf: isDnf }));
  }, [eventId, pageNested, isDnf, dispatch]);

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
        <SkeletonDescEvent status={statusFetchResults} />
        <SkeletonSeriesAd status={statusFetchResults} />

        {eventData?.id && statusFetchResults === 'resolved' && (
          <DescriptionEventZwift event={eventData} eventId={eventId} />
        )}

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
            <NavBarResultsRaceTable results={resultsPrepared} hideDocsOnPage={true} />
          )}
        </nav>

        {/* Скелетон загрузки для Таблицы */}
        {pageCurrent !== 'segments' && (
          <SkeletonTable status={statusFetchResults} rows={20} height={40} />
        )}

        {pageCurrent === 'results' && !!resultsPrepared.length && (
          <>
            <section className={styles.wrapper__wide}>
              <TableRaceResults
                results={resultsPrepared.filter((result) => result.disqualification !== 'DNF')}
                event={eventData}
                status={statusFetchResults}
                docsOnPage={20}
              />
              <ServiceBox
                updated={eventData.updated}
                modifiedResults={eventData.modifiedResults}
              />
            </section>
            {quantityPages > 1 && (
              <Pagination
                quantityPages={quantityPages}
                page={pageNested}
                setPage={setPageNested}
              />
            )}
          </>
        )}

        {/* страница с лучшими результатами по сегментам заезда */}

        {pageCurrent === 'segments' && (
          <section className={styles.wrapper__wide}>
            <SegmentsResults eventId={eventId} event={eventData} />
          </section>
        )}

        {/* страница для дисквалификации результатов */}

        {pageCurrent === 'dnf' && statusFetchResults === 'resolved' && (          <>
            <section className={styles.wrapper__wide}>
              <TableRaceResults
                results={resultsPrepared.filter((result) => result.disqualification === 'DNF')}
                event={eventData}
              />
              <ServiceBox
                updated={eventData.updated}
                modifiedResults={eventData.modifiedResults}
              />
            </section>
            {quantityPages > 1 && (
              <Pagination
                quantityPages={quantityPages}
                page={pageNested}
                setPage={setPageNested}
              />
            )}
          </>
        )}
      </section>
    </>
  );
}

export default RaceResults;
