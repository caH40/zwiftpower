import { useNavigate, useSearchParams } from 'react-router-dom';

import IconRefresh from '../../icons/IconRefresh';
import IconModify from '../../icons/IconModify';
import { useSeriesOneFunctions } from '../../../hook/useSeriesOneFunctions';

import styles from './PopupMenuTable.module.css';

/**
 * Попап меню для управления Серией заездов.
 * Обновление итоговых таблиц.
 * Обновление/создание результатов этапов серии.
 */
function PopupMenuControlSeries({
  seriesId,
  stageOrders,
  setIsVisibleMenuControl,
  urlSlug,
  currentStageOrder,
}) {
  // Функция updateStageResults обновляет результаты этапа (order) серии заездов (seriesId).
  const { updateStageResults, updateGeneralClassification } = useSeriesOneFunctions();

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const raceQuery = searchParams.get('race');
  const raceId =
    raceQuery !== null && /^\d+$/.test(raceQuery) ? Number(raceQuery) : undefined;

  // Обработчик нажатия на кнопку обновления результатов этапа серии.
  const handleBtnUpdateStageResults = (e, seriesId, stageOrder) => {
    e.stopPropagation();
    setIsVisibleMenuControl(false);
    updateStageResults({
      seriesId,
      stageOrder,
      urlSlug,
      currentStageOrder,
      raceId,
    });
  };

  // Обработчик нажатия на кнопку обновления ГС.
  const handleBtnUpdateGC = (e, seriesId) => {
    e.stopPropagation();
    setIsVisibleMenuControl(false);
    updateGeneralClassification({
      seriesId,
      urlSlug,
    });
  };

  return (
    <div className={styles.popup} onMouseLeave={() => setIsVisibleMenuControl(false)}>
      <ul className={styles.list}>
        <li
          className={styles.item}
          onClick={() => navigate(`/organizer/series/edit/${seriesId}`)}
        >
          <IconModify squareSize={20} bgColor={'orange'} />
          <span className={styles.label}>Редактирование серии</span>
        </li>

        <li className={styles.item} onClick={(e) => handleBtnUpdateGC(e, seriesId)}>
          <IconRefresh squareSize={20} bgColor={'orange'} />
          <span className={styles.label}>Обновить ГС</span>
        </li>

        {stageOrders.map((order) => (
          <li
            className={styles.item}
            onClick={(e) => handleBtnUpdateStageResults(e, seriesId, order)}
            key={order}
          >
            <IconRefresh squareSize={20} />
            <span className={styles.label}>Обновить этап №{order}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default PopupMenuControlSeries;
