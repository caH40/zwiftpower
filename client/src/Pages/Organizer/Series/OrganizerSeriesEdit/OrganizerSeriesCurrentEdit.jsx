import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Outlet, useParams } from 'react-router-dom';

import {
  fetchEventsForSeries,
  resetEventsForSeries,
} from '../../../../redux/features/api/eventsSlice';
import { fetchGetOneSeriesOrganizer } from '../../../../redux/features/api/series/fetchSeries';
import MenuOrganizerSeries from '../../../../components/UI/Filters/MenuOrganizerSeries/MenuOrganizerSeries';
import SeriesSettings from '../../../../components/SeriesSettings/SeriesSettings';
import { getTimerLocal } from '../../../../utils/date-local';
import { getEventStatus } from '../../../../utils/status';

import styles from './OrganizerSeriesCurrentEdit.module.css';

const statusLabels = {
  upcoming: 'Запланирована',
  ongoing: 'Идёт',
  completed: 'Завершена',
};

/**
 * Страница (лейаут) редактирования Серии заездов.
 */
export default function OrganizerSeriesCurrentEdit() {
  const { seriesId } = useParams();
  const [trigger, setTrigger] = useState(false);
  // Данные редактируемой серии.
  const { seriesOne } = useSelector((state) => state.seriesOrganizer);

  const dispatch = useDispatch();

  // Запрос на получение Эвентов Организатора и данных серии.
  useEffect(() => {
    dispatch(fetchEventsForSeries());
    dispatch(fetchGetOneSeriesOrganizer({ seriesId }));

    return () => {
      dispatch(resetEventsForSeries());
    };
  }, [dispatch, seriesId, trigger]);

  const status = seriesOne?.isFinished
    ? 'completed'
    : seriesOne
      ? getEventStatus(seriesOne.dateStart, seriesOne.dateEnd)
      : null;
  const logoUrl = seriesOne?.logoUrls?.original || seriesOne?.logoUrls?.small;
  const posterUrl = seriesOne?.posterUrls?.small || seriesOne?.posterUrls?.original;

  return (
    <section className={styles.wrapper}>
      {seriesOne?._id && (
        <header className={styles.header}>
          {posterUrl && (
            <div
              className={styles.poster}
              style={{ backgroundImage: `url("${posterUrl}")` }}
              aria-hidden="true"
            />
          )}
          <div className={styles.overlay} aria-hidden="true" />

          <div className={styles.content}>
            <div className={styles.logoBox}>
              {logoUrl ? (
                <img
                  className={styles.logo}
                  src={logoUrl}
                  alt={`Логотип серии ${seriesOne.name}`}
                />
              ) : (
                <span className={styles.logoLetter}>{seriesOne.name?.charAt(0) || 'S'}</span>
              )}
            </div>

            <div className={styles.info}>
              <div className={styles.titleRow}>
                <h2 className={styles.title}>{seriesOne.name}</h2>
                {status && (
                  <span className={`${styles.status} ${styles[`status_${status}`]}`}>
                    {statusLabels[status]}
                  </span>
                )}
              </div>

              <div className={styles.meta}>
                <span className={styles.dates}>
                  {`${getTimerLocal(seriesOne.dateStart)} - ${getTimerLocal(
                    seriesOne.dateEnd
                  )}`}
                </span>
              </div>
            </div>
          </div>

          <SeriesSettings series={seriesOne} variant="header" />
        </header>
      )}

      <div className={styles.spacer__menu}>
        <MenuOrganizerSeries />
      </div>

      {seriesOne?._id && <Outlet context={{ seriesOne, setTrigger, trigger }} />}
    </section>
  );
}
