import { getTimerLocal } from '../../utils/date-local';
import { useResize } from '../../hook/use-resize';
import IconConnection from '../icons/IconConnection';
import IconEdit from '../icons/IconEdit';
import IconDelete from '../icons/IconDelete';
import CheckboxSimple from '../UI/Checkbox/CheckboxSimple';
import MyTooltip from '../../HOC/MyTooltip';

import styles from './StageSeriesCard.module.css';

/**
 * Карточка изменения параметров Этапа, добавленного в Серию заездов.
 * @param {Object} props - Пропсы компонента.
 * @param {String} props.name - Название Эвента (этапа Серии заездов).
 * @param {Number} props.order - Номер этапа.
 * @param {String} [props.stageLabel] - Название этапа.
 * @param {String} props.startEvent - Дата старта Эвента.
 * @param {any} props.handleEdit - Обработчик нажатия иконки редактирования.
 * @param {any} props.handleDelete - Обработчик нажатия иконки удаления.
 * @param {Boolean} props.connected - Показывать ли иконку связи со следующим заездом этого этапа
 * @param {Boolean} props.seriesId - _id Серии заездов.
 * @param {Boolean} props.loading - Дата старта Эвента.
 */
export default function StageSeriesCard({
  name,
  order,
  stageLabel,
  includeResults,
  eventStart,
  handleEdit,
  handleDelete,
  loading,
  stageId,
  seriesId,
  connected,
  disableTimeGapRule,
  requiredForGeneral,
  requiredForGeneralRule,
  raceNumber,
  raceCount,
  raceMode,
  checkCategoryInName,
  isStageGroupStart,
}) {
  // Размер иконки совпадения номера этапа: на узких экранах меньше, чтобы не наезжать на чекбоксы.
  const { width } = useResize();
  const connectionIconSize = width <= 576 ? 44 : 56;

  const stage = {
    name,
    eventStart,
    order,
    includeResults,
    stageId,
    label: stageLabel,
    seriesId,
    disableTimeGapRule,
    requiredForGeneral,
    raceMode,
    checkCategoryInName,
  };

  return (
    <section
      className={`${styles.wrapper} ${isStageGroupStart ? styles.wrapper__groupStart : ''}`}
    >
      <div className={styles.wrapper__top}>
        {/* Номер этапа */}
        <MyTooltip tooltip="Номер этапа" placement={'top'}>
          <div className={stageLabel ? `${styles.order} ${styles.order__label}` : styles.order}>
            {stageLabel || order}
          </div>
        </MyTooltip>

        {/* Название Эвента и дата старта */}
        <div className={styles.titles}>
          <h3 className={styles.title}>{name}</h3>
          <h3 className={styles.subtitle}>{getTimerLocal(eventStart, 'DDMMYYHm')}</h3>
          {raceCount > 1 && (
            <div className={styles.raceInfo}>
              Заезд {raceNumber} из {raceCount}
              {raceMode === 'combined' ? ' · общая таблица' : ' · отдельные протоколы'}
            </div>
          )}
        </div>
      </div>

      <div className={styles.box__checkbox}>
        {!requiredForGeneralRule && (
          <>
            <span>Обязательный этап для попадания в генеральный зачёт:</span>
            <CheckboxSimple loading={loading} checked={requiredForGeneral} disabled={true} />
          </>
        )}

        <span>Результаты учитываются:</span>
        <CheckboxSimple loading={loading} checked={includeResults} disabled={true} />

        <span>Отключено правило одинакового времени для группового финиша:</span>
        <CheckboxSimple loading={loading} checked={disableTimeGapRule} disabled={true} />

        <span>Проверка категории в имени райдера:</span>
        <CheckboxSimple loading={loading} checked={checkCategoryInName} disabled={true} />
      </div>

      {stageLabel && (
        <div className={styles.box__checkbox}>
          <span>Название Этапа:</span>
          <div className={styles.stage__label}>{stageLabel}</div>
        </div>
      )}

      <div className={styles.wrapper__values}>
        {/* Название этапа, если есть */}

        {/* Отображение  */}
        <div className={styles.box__iconConnection}>
          {connected && (
            <IconConnection
              tooltip={'Ещё один заезд этого этапа'}
              squareSize={connectionIconSize}
            />
          )}
        </div>
      </div>

      <div className={styles.box__icon}>
        <IconEdit getClick={() => handleEdit(stage)} squareSize={18} />
        <IconDelete getClick={() => handleDelete(stageId, 'delete', name)} squareSize={18} />
      </div>
    </section>
  );
}
