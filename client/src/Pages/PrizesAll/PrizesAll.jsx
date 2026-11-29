import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { fetchPrizesAll } from '../../redux/features/api/prizes/fetchPrizesAll';
import { resetAllPrizes } from '../../redux/features/api/prizes/prizesSlice';
import { HelmetComponent } from '../../components/Helmets/HelmetComponent';
import { PRIZES_ALL_HELMET_PROPS } from '../../assets/helmet-props';
import TablePrizes from '../../components/Tables/TablePrizes/TablePrizes';
import Pagination from '../../components/UI/Pagination/Pagination';
import SkeletonTable from '../../components/SkeletonLoading/SkeletonTable/SkeletonTable';
import { getTimerLocal } from '../../utils/date-local';
import useTitle from '../../hook/useTitle';

import styles from './PrizesAll.module.css';

// Количество розыгрышей на странице.
const docsOnPage = 20;

// Подписи видов источника для таблицы.
const sourceLabels = {
  event: 'заезд',
  stage: 'этап',
  gc: 'генерал',
};

// Подписи статусов розыгрыша для таблицы.
const statusLabels = {
  pending: 'Не разыгран',
  approval: 'На утверждении',
  finished: 'Завершён',
};

/**
 * Ссылка на страницу протокола-источника розыгрыша.
 *
 * @param {Object} source - Данные источника.
 * @returns {string} Ссылка на страницу протокола.
 */
const getSourceUrl = (source) => {
  if (source.type === 'event') {
    return `/race/results/${source.eventId}`;
  }

  if (source.type === 'stage') {
    return `/series/${source.seriesUrlSlug}/results/stage/${source.stageOrder}`;
  }

  return `/series/${source.seriesUrlSlug}/results`;
};

/**
 * Ссылка на страницу розыгрыша по источнику.
 *
 * @param {Object} source - Данные источника.
 * @returns {string} Ссылка на страницу розыгрыша.
 */
const getDrawUrl = (source) => {
  if (source.type === 'event') {
    return `/race/draws/${source.eventId}`;
  }

  if (source.type === 'stage') {
    return `/series/${source.seriesUrlSlug}/draws/stage/${source.stageOrder}`;
  }

  return `/series/${source.seriesUrlSlug}/draws`;
};

/**
 * Страница со всеми розыгрышами призов от всех организаторов.
 */
export default function PrizesAll() {
  const dispatch = useDispatch();
  const { allPrizes, allQuantityPages, allTotalItems, statusAll } = useSelector(
    (state) => state.prizes
  );

  const [page, setPage] = useState(1);

  useTitle('Розыгрыши призов');

  // Получение всех розыгрышей призов от всех организаторов.
  useEffect(() => {
    dispatch(fetchPrizesAll({ page, docsOnPage }));
  }, [dispatch, page]);

  useEffect(() => {
    return () => dispatch(resetAllPrizes());
  }, [dispatch]);

  const rows = allPrizes.map((prize) => ({
    id: prize._id,
    number: prize.number,
    name: prize.source.name,
    sourceUrl: getSourceUrl(prize.source),
    sourceLabel: sourceLabels[prize.source.type] || prize.source.type,
    sourceDate: prize.sourceDate ? getTimerLocal(prize.sourceDate, 'DDMMYYHm') : '',
    imageUrl: prize.source.imageUrl,
    organizerName: prize.organizerName,
    organizerUrl: prize.organizerUrl,
    organizerLogoUrls: prize.organizerLogoUrls,
    prizeName: prize.prizeName,
    prizeUrl: prize.prizeUrl,
    description: prize.rules || '—',
    prizeQuantity: prize.quantity,
    statusLabel: statusLabels[prize.status] || '—',
    drawnDate: prize.drawnAt ? getTimerLocal(prize.drawnAt, 'DDMMYYHm') : '—',
    drawUrl: getDrawUrl(prize.source),
  }));

  return (
    <section className={styles.wrapper}>
      <HelmetComponent {...PRIZES_ALL_HELMET_PROPS} />

      <h2 className={styles.title}>Розыгрыши призов</h2>

      <p className={styles.subtitle}>
        Все розыгрыши призов от организаторов заездов и серий: заезды, этапы и генеральные
        классификации.{' '}
        {statusAll === 'resolved' && allTotalItems > 0 && (
          <span className={styles.counter}>Всего розыгрышей: {allTotalItems}</span>
        )}
      </p>

      <SkeletonTable status={statusAll} rows={10} height={40} />

      {statusAll === 'resolved' && !rows.length && (
        <p className={styles.message}>Розыгрыши призов пока не созданы.</p>
      )}

      {!!rows.length && (
        <>
          <div className={styles.wrapper__table}>
            <TablePrizes draws={rows} withOrganizer={true} withActions={false} />
          </div>

          {allQuantityPages > 1 && (
            <div className={styles.wrapper__pagination}>
              <Pagination
                quantityPages={allQuantityPages}
                page={page}
                setPage={setPage}
              />
            </div>
          )}
        </>
      )}
    </section>
  );
}
