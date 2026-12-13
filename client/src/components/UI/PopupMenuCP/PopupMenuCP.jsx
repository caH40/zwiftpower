import React from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { setColumnsCP } from '../../../redux/features/columnsCPSlice';
import { setRaceResultsColumnVisibility } from '../../../redux/features/columnsRaceResultsSlice';
import { RACE_RESULTS_COLUMN_GROUPS } from '../../../assets/raceResultsColumns';
import RCheckboxUni from '../ReduxUI/RCheckboxUni/RCheckboxUni';

import styles from './PopupMenuCP.module.css';

/**
 * Меню настройки столбцов таблицы результатов.
 * Для остальных таблиц (например, зарегистрированных участников) сохраняется
 * прежнее меню только с интервалами CP.
 */
function PopupMenuCP({ setIsOpened, fullConfig = false }) {
  const dispatch = useDispatch();
  const columnsCP = useSelector((state) => state.columnsCP.value);
  const columnsSettings = useSelector((state) => state.columnsRaceResults.value);

  if (!fullConfig) {
    return (
      <div className={styles.box} onMouseLeave={() => setIsOpened(false)}>
        {columnsCP.map((cp) => (
          <RCheckboxUni
            reducer={setColumnsCP}
            values={columnsCP}
            property={cp.nameInMenu}
            title={cp.nameInMenu}
            key={cp.id}
          />
        ))}
      </div>
    );
  }

  const menuGroups = RACE_RESULTS_COLUMN_GROUPS.flatMap((group) =>
    group.id === 'power'
      ? [group, { id: 'cp', title: 'Интервалы CP', isCpGroup: true }]
      : [group]
  );

  return (
    <div
      className={`${styles.box} ${styles.box__wide}`}
      onMouseLeave={() => setIsOpened(false)}
    >
      {menuGroups.map((group) => (
        <section className={styles.group} key={group.id}>
          <h4 className={styles.groupTitle}>{group.title}</h4>

          {group.isCpGroup
            ? columnsCP.map((cp) => (
                <label className={styles.checkboxLabel} key={cp.id}>
                  <input
                    type="checkbox"
                    checked={cp.isVisible}
                    onChange={(event) =>
                      dispatch(
                        setColumnsCP({
                          nameInMenu: cp.nameInMenu,
                          isVisible: event.target.checked,
                        })
                      )
                    }
                  />
                  <span>{cp.nameInMenu}</span>
                </label>
              ))
            : group.columns.map((column) => {
                const settingsColumn = columnsSettings
                  .find((settingsGroup) => settingsGroup.id === group.id)
                  ?.columns.find((item) => item.key === column.key);

                return (
                  <label className={styles.checkboxLabel} key={column.key}>
                    <input
                      type="checkbox"
                      checked={settingsColumn?.isVisible ?? true}
                      onChange={(event) =>
                        dispatch(
                          setRaceResultsColumnVisibility({
                            key: column.key,
                            isVisible: event.target.checked,
                          })
                        )
                      }
                    />
                    <span>{column.name}</span>
                  </label>
                );
              })}
        </section>
      ))}
    </div>
  );
}

export default PopupMenuCP;
