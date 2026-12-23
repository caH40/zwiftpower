import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';

import { HelmetSignedRiders } from '../../components/Helmets/HelmetSignedRiders';
import { resetSortColumnTable, setSortColumnTable } from '../../redux/features/sortTableSlice';
import {
  fetchEventPreview,
  resetPreviewEventData,
} from '../../redux/features/api/eventPreviewSlice';
import { fetchPrizesByEvent } from '../../redux/features/api/prizes/fetchPrizesByEvent';
import { resetEventPrizes } from '../../redux/features/api/prizes/prizesSlice';
import useTitle from '../../hook/useTitle';
import TableSignedRiders from '../../components/Tables/TableSignedRiders/TableSignedRiders';
import DescriptionEventZwift from '../../components/DescriptionEventZwift/DescriptionEventZwift';
import ServiceBox from '../../components/ServiceBox/ServiceBox';
import NavBarSignedRiders from '../../components/UI/NavBarSignedRiders/NavBarSignedRiders';
import SignedRidersLinks from '../../components/SignedRidersLinks/SignedRidersLinks';
import SkeletonDescEvent from '../../components/SkeletonLoading/SkeletonDescEvent/SkeletonDescEvent';
import SkeletonTable from '../../components/SkeletonLoading/SkeletonTable/SkeletonTable';
import AdSeriesSolo from '../../components/AdSeries/AdSeriesSolo';
import SkeletonSeriesAd from '../../components/SkeletonLoading/SkeletonSeriesAd/SkeletonSeriesAd';
import ButtonDraw from '../../components/UI/ButtonDraw/ButtonDraw';
import Pagination from '../../components/UI/Pagination/Pagination';
import { lsPrefixSignedRiders } from '../../constants/localstorage';

import styles from './SignedRiders.module.css';

// Уникальный ключ для идентификации сортировки таблицы в данном компоненте.
const COMPONENT_ID = 'SignedRiders';
const localStoragePageSizeKey = `${lsPrefixSignedRiders}pageSize`;

/**
 * Страница с описанием Эвента и таблицей зарегистрированных райдеров.
 */
function SignedRiders() {
  const { event, status: statusFetchEventPreview } = useSelector(
    (state) => state.fetchEventPreview
  );
  const { eventPrizes } = useSelector((state) => state.prizes);
  const navigate = useNavigate();
  // const { isScreenLg: isDesktop } = useResize();

  const dispatch = useDispatch();
  useTitle('Зарегистрированные участники');
  const { eventId } = useParams();
  const [page, setPage] = useState(1);
  const [docsOnPage, setDocsOnPage] = useState(
    () => localStorage.getItem(localStoragePageSizeKey) || 20
  );
  const [filteredCount, setFilteredCount] = useState(0);

  const limit = Number(docsOnPage) || 20;
  const quantityPages = Math.max(1, Math.ceil(filteredCount / limit));

  useEffect(() => {
    localStorage.setItem(localStoragePageSizeKey, docsOnPage);
  }, [docsOnPage]);

  useEffect(() => {
    setPage(1);
  }, [eventId]);

  useEffect(() => {
    if (page > quantityPages) {
      setPage(quantityPages);
    }
  }, [page, quantityPages]);

  useEffect(() => {
    dispatch(
      setSortColumnTable({ columnName: 'Категория', isRasing: true, componentId: COMPONENT_ID })
    );
    dispatch(fetchEventPreview(eventId));
    dispatch(fetchPrizesByEvent({ eventId }));

    return () => {
      dispatch(resetPreviewEventData());
      dispatch(resetEventPrizes());
      dispatch(resetSortColumnTable());
    };
  }, [eventId, dispatch]);

  useEffect(() => {
    if (event.started) {
      navigate(`/race/results/${eventId}`, { replace: true });
    }
  }, [event, navigate, eventId]);

  return (
    <>
      <HelmetSignedRiders
        eventId={eventId}
        image={event.imageUrl}
        name={event.name}
        eventStart={event.eventStart}
        organizer={event.organizer}
        typeRaceCustom={event.typeRaceCustom}
      />

      <div className={styles.wrapper}>
        {/* Скелетон загрузки для Постера */}
        <SkeletonDescEvent status={statusFetchEventPreview} />
        <SkeletonSeriesAd status={statusFetchEventPreview} />

        {event?.id && !event.started && statusFetchEventPreview === 'resolved' && (
          <>
            <DescriptionEventZwift event={event} forSchedule={true} />

            <SignedRidersLinks
              eventId={event.id}
              clubName={event.clubName}
              microserviceExternalResourceId={event.microserviceExternalResourceId}
              microserviceEventVisibility={event.microserviceEventVisibility}
            />

            {event?.seriesId?.urlSlug && (
              <div className={styles.wrapper__series}>
                <AdSeriesSolo urlSlug={event.seriesId?.urlSlug} pageType="schedule" />
              </div>
            )}

            {!!eventPrizes.length && (
              <div className={styles.box__draw}>
                <ButtonDraw href={`/race/draws/${eventId}`}>Розыгрыш призов</ButtonDraw>
              </div>
            )}

            <NavBarSignedRiders
              docsOnPage={docsOnPage}
              setDocsOnPage={setDocsOnPage}
              setPage={setPage}
            />
          </>
        )}

        {/* Скелетон загрузки для Таблицы */}
        <SkeletonTable status={statusFetchEventPreview} rows={20} height={40} />

        {event?.id && !event.started && statusFetchEventPreview === 'resolved' && (
          <>
            <section className={styles.wrapper__wide}>
              <TableSignedRiders
                riders={event.signedRiders}
                event={event}
                page={page}
                docsOnPage={docsOnPage}
                onFilteredCount={setFilteredCount}
              />
            </section>

            <ServiceBox updated={event.updated} />

            {quantityPages > 1 && (
              <Pagination
                quantityPages={quantityPages}
                page={page}
                setPage={setPage}
              />
            )}
          </>
        )}
      </div>
    </>
  );
}

export default SignedRiders;
