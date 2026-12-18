import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';

import useTitle from '../../../hook/useTitle';
import CardRacePreview from '../../../components/CardRacePreview/CardRacePreview';
import { HelmetSeriesSchedule } from '../../../components/Helmets/HelmetSeriesSchedule';
import { getTimerLocal } from '../../../utils/date-local';
import { fetchGetStages } from '../../../redux/features/api/series/fetchSeries';
import { resetStages } from '../../../redux/features/api/series/seriesPublicSlice';
import { getStageLabels } from '../../../utils/stage-label';

import styles from './SeriesOneSchedule.module.css';

/**
 * Страница с расписанием этапов Серии заездов.
 */
export default function SeriesOneSchedule() {
  const { seriesPublicOne, stages } = useSelector((state) => state.seriesPublic);
  const { urlSlug } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const stageLabels = getStageLabels(seriesPublicOne?.stages);
  const sortedStages = [...(stages ?? [])].sort(
    (a, b) => a.order - b.order || new Date(a.eventStart) - new Date(b.eventStart)
  );
  const stagesByOrder = new Map();

  for (const stage of sortedStages) {
    const orderStages = stagesByOrder.get(stage.order) ?? [];
    orderStages.push(stage);
    stagesByOrder.set(stage.order, orderStages);
  }

  useTitle(seriesPublicOne?.name && `Этапы ${seriesPublicOne?.name}`);

  // Запрос данных по этапам в расписании (которые не стартовали);
  useEffect(() => {
    dispatch(fetchGetStages({ urlSlug, status: 'upcoming' }));

    return () => dispatch(resetStages());
  }, [urlSlug, dispatch]);

  const toLink = (id) => navigate(`/race/schedule/${id}`);

  return (
    seriesPublicOne && (
      <>
        <HelmetSeriesSchedule
          urlSlug={seriesPublicOne.urlSlug}
          name={seriesPublicOne.name}
          imageSrc={seriesPublicOne.posterUrls?.large}
          dateStart={getTimerLocal(seriesPublicOne.dateStart, 'DDMMYY')}
          dateEnd={getTimerLocal(seriesPublicOne.dateEnd, 'DDMMYY')}
          organizer={seriesPublicOne.organizer.name}
          description={seriesPublicOne.mission}
        />

        <div className={styles.wrapper}>
          {!!stages?.length &&
            sortedStages.map((eventPreview) => {
              const orderStages = stagesByOrder.get(eventPreview.order) ?? [];
              const raceNumber =
                orderStages.findIndex((stage) => stage.id === eventPreview.id) + 1;
              const stageLabel = stageLabels[eventPreview.order];

              return (
                <CardRacePreview
                  event={eventPreview}
                  key={eventPreview.id}
                  getClick={toLink}
                  stageLabel={
                    orderStages.length > 1
                      ? `${stageLabel || `Этап №${eventPreview.order}`} · Заезд ${raceNumber}`
                      : stageLabel
                  }
                />
              );
            })}
        </div>
      </>
    )
  );
}
