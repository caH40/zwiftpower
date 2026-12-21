import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Outlet, useParams } from 'react-router-dom';

import {
  fetchEventsForSeries,
  resetEventsForSeries,
} from '../../../../redux/features/api/eventsSlice';
import { fetchGetOneSeriesOrganizer } from '../../../../redux/features/api/series/fetchSeries';
import MenuOrganizerSeries from '../../../../components/UI/Filters/MenuOrganizerSeries/MenuOrganizerSeries';

import styles from './OrganizerSeriesCurrentEdit.module.css';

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

  return (
    <section className={styles.wrapper}>
      <div className={styles.spacer__menu}>
        <MenuOrganizerSeries />
      </div>

      {seriesOne?._id && <Outlet context={{ seriesOne, setTrigger, trigger }} />}
    </section>
  );
}
