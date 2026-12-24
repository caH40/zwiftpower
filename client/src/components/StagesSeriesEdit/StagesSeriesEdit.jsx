import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import cn from 'classnames/bind';

import { getAlert } from '../../redux/features/alertMessageSlice';
import { fetchUpdateSeriesStages } from '../../redux/features/api/series/fetchSeries';
import { openPopupFormContainer } from '../../redux/features/popupFormContainerSlice';
import { getDuplicates } from '../../utils/duplicates';
import StagesInSeries from '../StagesInSeries/StagesInSeries';
import StageSeriesCard from '../StageSeriesCard/StageSeriesCard';

import styles from './StagesSeriesEdit.module.css';

const cx = cn.bind(styles);

/**
 * Компонент добавления/удаления и редактирования этапов в Серии заездов.
 * @param {Object} props - Пропсы компонента.
 * @param {Boolean} props.setTrigger - Триггер повторного для запроса (обновления) данных для формы и списка Эвентов.
 */
export default function StagesSeriesEdit({
  setTrigger,
  stages,
  seriesId,
  requiredForGeneralRule,
}) {
  // Повторяющиеся номера (order) этапов в Серии (0 не учитывается).
  const [duplicateStageNumber, setDuplicateStageNumber] = useState([]);

  // Эвенты, которые можно добавить в Серю как этапы.
  const { eventsForSeries } = useSelector((state) => state.fetchEvents);

  const dispatch = useDispatch();

  // Поиск номеров этапов, которые встречаются у двух и более этапов.
  useEffect(() => {
    if (!stages?.length) {
      return;
    }

    const duplicates = getDuplicates({
      elements: stages.map((elm) => elm.order),
      exception: 0,
    });

    setDuplicateStageNumber([...duplicates]);
  }, [stages]);

  // Обработчик нажатия на иконку добавления Эвента в Этапы Серии заездов.
  const handleClickForStage = async (eventId, action, eventName, targetOrder = 0) => {
    if (action === 'delete') {
      const response = window.confirm(
        `Вы действительно хотите удалить Этап: "${eventName}" из Серии заездов?`
      );
      if (!response) {
        const message = `Отмена удаления Этапа:  "${eventName}"`;
        dispatch(getAlert({ message, type: 'warning', isOpened: true }));

        return;
      }
    }

    if (action === 'add' && targetOrder > 0) {
      const targetStage = stages.find((stage) => stage.order === targetOrder);
      const targetLabel = targetStage?.label ? ` «${targetStage.label}»` : '';

      if (
        !window.confirm(
          `Добавить заезд «${eventName}» в этап №${targetOrder}${targetLabel}?`
        )
      ) {
        return;
      }
    }

    try {
      const stage = {
        event: eventId,
        order: targetOrder,
        label: '',
        includeResults: true,
        raceMode: 'separate',
        checkCategoryInName: true,
      };
      const res = await dispatch(fetchUpdateSeriesStages({ action, stage, seriesId })).unwrap();

      dispatch(getAlert({ message: res.message, type: 'success', isOpened: true }));

      setTrigger((prev) => !prev);
    } catch (error) {
      console.log(error); // eslint-disable-line
    }
  };

  // Обработчик нажатия на иконку редактирования параметров Этапа Серии заездов.
  const handleClickEditStage = (stage) => {
    dispatch(
      openPopupFormContainer({
        formType: 'editStageSeries',
        formProps: {
          stage,
          stages,
          seriesId,
          requiredForGeneralRule,
        },
      })
    );
  };

  const sortedStages = [...stages].sort((a, b) => {
    const orderA = a.order > 0 ? a.order : Number.MAX_SAFE_INTEGER;
    const orderB = b.order > 0 ? b.order : Number.MAX_SAFE_INTEGER;

    return orderA - orderB || new Date(a.eventStart) - new Date(b.eventStart);
  });

  return (
    <div className={styles.wrapper}>
      <h3 className={styles.title}>Этапы, добавленные в текущую серию</h3>
      <div className={styles.wrapper__stages}>
        {sortedStages.map((stage, index) => {
          const sameOrderStages =
            stage.order > 0
              ? sortedStages.filter((item) => item.order === stage.order)
              : [stage];
          const raceNumber =
            sameOrderStages.findIndex((item) => String(item._id) === String(stage._id)) + 1;
          const isStageGroupStart =
            index > 0 && sortedStages[index - 1].order !== stage.order;

          return (
            //  Карточка Этапа для контроля параметров.
            <StageSeriesCard
              key={stage._id}
              handleDelete={handleClickForStage}
              handleEdit={handleClickEditStage}
              name={stage.name}
              order={stage.order}
              stageLabel={stage.label}
              includeResults={stage.includeResults}
              eventStart={stage.eventStart}
              seriesId={seriesId}
              stageId={stage._id}
              connected={
                duplicateStageNumber.includes(stage.order) &&
                raceNumber < sameOrderStages.length
              }
              disableTimeGapRule={stage.disableTimeGapRule}
              requiredForGeneral={stage.requiredForGeneral}
              requiredForGeneralRule={requiredForGeneralRule}
              raceNumber={raceNumber}
              raceCount={sameOrderStages.length}
              raceMode={stage.raceMode ?? 'combined'}
              checkCategoryInName={stage.checkCategoryInName ?? true}
              isStageGroupStart={isStageGroupStart}
            />
          );
        })}
      </div>

      {/* Таблица со список Эвентов для возможного добавления как этапов в Серию */}
      <div className={cx('stages')}>
        <StagesInSeries
          stages={eventsForSeries}
          seriesStages={stages}
          action="add"
          handleAction={handleClickForStage}
        />
      </div>
    </div>
  );
}
