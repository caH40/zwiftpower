import { useDispatch, useSelector } from 'react-redux';
import { useEffect } from 'react';

import { fetchGetSeriesOrganizer } from '../../../../redux/features/api/series/fetchSeries';
import TableSeriesOrganizer from '../../../../components/Tables/TableSeriesOrganizer/TableSeriesOrganizer';

import styles from './OrganizerSeriesList.module.css';

/**
 * Страница со всеми сериями заездов, созданных Организатором.
 */
export default function OrganizerSeriesList({ organizerId }) {
  const { series } = useSelector((state) => state.seriesOrganizer);

  const dispatch = useDispatch();
  const currentSeries = series?.filter((item) => !item.isFinished) ?? [];
  const finishedSeries = series?.filter((item) => item.isFinished) ?? [];

  useEffect(() => {
    dispatch(fetchGetSeriesOrganizer({ organizerId }));
  }, []);

  return (
    <section className={styles.wrapper}>
      {!!currentSeries.length && (
        <div className={styles.tableBlock}>
          <TableSeriesOrganizer
            series={currentSeries}
            organizerId={organizerId}
            title="Текущие серии"
          />
        </div>
      )}

      {!!finishedSeries.length && (
        <div className={styles.tableBlock}>
          <TableSeriesOrganizer
            series={finishedSeries}
            organizerId={organizerId}
            title="Завершённые серии"
          />
        </div>
      )}

      {!series?.length && <p className={styles.empty}>Серий заездов пока нет.</p>}
    </section>
  );
}
