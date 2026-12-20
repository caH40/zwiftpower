import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router-dom';

import {
  fetchEventsForSeries,
  resetEventsForSeries,
} from '../../../../redux/features/api/eventsSlice';
import FormOrganizerSeriesCreate from '../../../../components/UI/FormOrganizerSeriesCreate/FormOrganizerSeriesCreate';
import { fetchGetOneSeriesOrganizer } from '../../../../redux/features/api/series/fetchSeries';
import MenuOrganizerSeries from '../../../../components/UI/Filters/MenuOrganizerSeries/MenuOrganizerSeries';
import { resetCurrentMenuItem } from '../../../../redux/features/menuOrganizerSeriesSlice';
import StagesSeriesEdit from '../../../../components/StagesSeriesEdit/StagesSeriesEdit';
import SeriesSegmentScoring from '../../../../components/SeriesSegmentScoring/SeriesSegmentScoring';
import UnderConstruction from '../../../../components/UnderConstruction/UnderConstruction';

import styles from './OrganizerSeriesCurrentEdit.module.css';

/**
 * Страница (лейаут) редактирования Серии заездов.
 */
export default function OrganizerSeriesCurrentEdit() {
  const { name } = useSelector((state) => state.menuOrganizerSeries.value);
  const { seriesId } = useParams();
  const [trigger, setTrigger] = useState(false);
  // Данные редактируемой серии.
  const { seriesOne } = useSelector((state) => state.seriesOrganizer);

  const dispatch = useDispatch();

  // Запрос на получение Эвентов Организатора.
  useEffect(() => {
    dispatch(fetchEventsForSeries());
    dispatch(fetchGetOneSeriesOrganizer({ seriesId }));

    return () => {
      dispatch(resetEventsForSeries());
      // dispatch(resetCurrentMenuItem());
    };
  }, [dispatch, seriesId, trigger]);

  const content = seriesOne?._id && {
    Главная: (
      <FormOrganizerSeriesCreate
        isCreating={false}
        seriesOne={seriesOne}
        setTrigger={setTrigger}
      />
    ),
    Этапы: (
      <StagesSeriesEdit
        setTrigger={setTrigger}
        stages={seriesOne.stages}
        seriesId={seriesOne._id}
        requiredForGeneralRule={seriesOne.requiredForGeneralRule}
      />
    ),
    'Сегментные зачёты': (
      <SeriesSegmentScoring
        seriesId={seriesOne._id}
        stages={seriesOne.stages}
        setTrigger={setTrigger}
      />
    ),
  };
  return (
    <section className={styles.wrapper}>
      <div className={styles.spacer__menu}>
        <MenuOrganizerSeries />
      </div>

      {seriesOne?._id && content[name]}
    </section>
  );
}
