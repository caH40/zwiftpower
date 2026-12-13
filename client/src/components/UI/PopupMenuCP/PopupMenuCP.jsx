import React from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { setColumnsCP } from '../../../redux/features/columnsCPSlice';
import { setRaceResultsColumnVisibility } from '../../../redux/features/columnsRaceResultsSlice';
import { setSignedRidersColumnVisibility } from '../../../redux/features/columnsSignedRidersSlice';
import { RACE_RESULTS_COLUMN_GROUPS } from '../../../assets/raceResultsColumns';
import { SIGNED_RIDERS_COLUMN_GROUPS } from '../../../assets/signedRidersColumns';
import RCheckboxUni from '../ReduxUI/RCheckboxUni/RCheckboxUni';
import checkboxStyles from '../ReduxUI/RCheckboxUni/RCheckboxUni.module.css';

import styles from './PopupMenuCP.module.css';

/**
 * Меню настройки столбцов таблицы.
 * config: 'cp' — только интервалы CP, 'raceResults' — результаты заезда,
 * 'signedRiders' — зарегистрированные участники.
 */
function PopupMenuCP({ setIsOpened, config = 'cp' }) {
  const dispatch = useDispatch();
  const columnsCP = useSelector((state) => state.columnsCP.value);
  const columnsSettings = useSelector((state) =>
    config === 'signedRiders'
      ? state.columnsSignedRiders.value
      : state.columnsRaceResults.value
  );

  if (config === 'cp') {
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

  const isSignedRiders = config === 'signedRiders';
  const columnGroups = isSignedRiders
    ? SIGNED_RIDERS_COLUMN_GROUPS
    : RACE_RESULTS_COLUMN_GROUPS;
  const setVisibility = isSignedRiders
    ? setSignedRidersColumnVisibility
    : setRaceResultsColumnVisibility;
  const cpAfterGroupId = isSignedRiders ? 'rating' : 'power';

  const menuGroups = columnGroups.flatMap((group) =>
    group.id === cpAfterGroupId
      ? [group, { id: 'cp', title: 'Интервалы CP', isCpGroup: true }]
      : [group]
  );

  return (
    <div className={`${styles.box} ${styles.box__wide}`}>
      {menuGroups.map((group) => (
        <section className={styles.group} key={group.id}>
          <h4 className={styles.groupTitle}>{group.title}</h4>

          {group.isCpGroup
            ? columnsCP.map((cp) => (
                <label className={checkboxStyles.label} key={cp.id}>
                  <input
                    className={checkboxStyles.input}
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
                  <label className={checkboxStyles.label} key={column.key}>
                    <input
                      className={checkboxStyles.input}
                      type="checkbox"
                      checked={settingsColumn?.isVisible ?? true}
                      onChange={(event) =>
                        dispatch(
                          setVisibility({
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
