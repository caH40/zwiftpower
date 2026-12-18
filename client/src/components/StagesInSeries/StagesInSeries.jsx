import { useMemo, useState } from 'react';

import { getTimerLocal } from '../../utils/date-local';
import IconAdd from '../icons/IconAdd';
import IconDelete from '../icons/IconDelete';
import selectStyles from '../UI/SimpleSelect/SimpleSelect.module.css';
// import SelectNumbers from '../UI/SelectNumbers/SelectNumbers';

import styles from './StagesInSeries.module.css';

// Массив значений номеров этапов для выбора в селекте.
const orders = Array(15)
  .fill(null)
  .map((_, index) => index + 1);

/**
 * Блок отображения добавленных Эвентов (этапов) в серию заездов для формы редактирования Серии.
 *
 * @param {object} props
 * @param {{_id: string, eventStart: string, name: string}[]} props.stages - Данные Эвентов.
 * @param {'delete' | 'add'} props.action - Тип действия (удаление или добавление).
 * @param {function} props.handleAction - Обработчик нажатия.
 */
export default function StagesInSeries({
  stages,
  action,
  handleAction,
  loading,
  seriesStages = [],
}) {
  const [targetOrders, setTargetOrders] = useState({});

  const actionData = useMemo(
    () => ({
      delete: { title: 'Этапы в Серии', icon: IconDelete, isVisibleOrder: true },
      add: { title: 'Эвенты для добавления в Серию', icon: IconAdd, isVisibleOrder: false },
    }),
    []
  );

  const { title, icon: IconComponent, isVisibleOrder } = actionData[action];
  const availableOrders = useMemo(
    () =>
      [...new Set(seriesStages.filter((stage) => stage.order > 0).map((stage) => stage.order))].sort(
        (a, b) => a - b
      ),
    [seriesStages]
  );

  return (
    <section className={styles.wrapper}>
      <h3 className={styles.title}>{title}</h3>
      <div className={styles.wrapper__stages}>
        {/* Шапка таблицы */}
        <div className={`${styles.stage} ${!isVisibleOrder ? styles.stage__add : ''}`}>
          <span className={styles.column__name}>Дата</span>
          <span className={styles.column__name}>Название</span>
          {isVisibleOrder && <span className={styles.column__name}>Этап</span>}
          <span className={styles.column__name}>Упр.</span>
        </div>

        {/* Тело таблицы */}
        {stages.map((stage) => (
          <div
            className={`${styles.stage} ${!isVisibleOrder ? styles.stage__add : ''}`}
            key={stage._id}
          >
            <div className={styles.date}>{getTimerLocal(stage.eventStart, 'DDMMYYHm')}</div>
            <div className={styles.name}>{stage.name}</div>
            {
              isVisibleOrder && stage.order
              // <div className={styles.name}>
              //   <SelectNumbers options={orders} defaultValue={stage.order} />
              // </div>
            }
            <div className={styles.control}>
              {action === 'add' && (
                <div className={selectStyles.wrapper__select}>
                  <select
                    className={selectStyles.select}
                    value={targetOrders[stage._id] ?? 0}
                    onChange={(event) =>
                      setTargetOrders((previous) => ({
                        ...previous,
                        [stage._id]: Number(event.target.value),
                      }))
                    }
                    aria-label="Куда добавить заезд"
                  >
                    <option value={0}>Новый этап</option>
                    {availableOrders.map((order) => {
                      const targetStage = seriesStages.find((item) => item.order === order);
                      return (
                        <option key={order} value={order}>
                          {targetStage?.label
                            ? `Этап «${targetStage.label}»`
                            : `В этап №${order}`}
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}
              <IconComponent
                squareSize={18}
                getClick={() =>
                  handleAction(stage._id, action, stage.name, targetOrders[stage._id] ?? 0)
                }
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
