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
function PopupMenuCP({ setIsOpened, config = 'cp', anchorRef }) {
  const dispatch = useDispatch();
  const [menuPosition, setMenuPosition] = React.useState(null);

  // Меню позиционируется относительно кнопки, но не участвует в overflow
  // родительского блока: иначе при короткой таблице оно увеличивает высоту main
  // и у блока с шапкой и таблицей появляется вертикальная прокрутка.
  React.useLayoutEffect(() => {
    const anchor = anchorRef?.current;

    if (!anchor) {
      return undefined;
    }

    const updatePosition = () => {
      const rect = anchor.getBoundingClientRect();
      const top = rect.top + 40;
      const viewportHeight = document.documentElement.clientHeight;
      const footerTop = document.querySelector('footer')?.getBoundingClientRect().top;
      const bottomLimit = Math.min(viewportHeight, footerTop ?? viewportHeight) - 12;

      setMenuPosition({
        top,
        right: document.documentElement.clientWidth - rect.right + 5,
        width: config === 'cp' ? rect.width * 1.05 : undefined,
        maxHeight: Math.max(0, Math.min(bottomLimit - top, viewportHeight * 0.7)),
      });
    };

    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);

    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [anchorRef, config]);

  const columnsCP = useSelector((state) => state.columnsCP.value);
  const columnsSettings = useSelector((state) =>
    config === 'signedRiders'
      ? state.columnsSignedRiders.value
      : state.columnsRaceResults.value
  );
  if (!menuPosition) {
    return null;
  }

  const menuStyle = {
    position: 'fixed',
    top: menuPosition.top,
    right: menuPosition.right,
    maxHeight: menuPosition.maxHeight,
    ...(menuPosition.width ? { width: menuPosition.width } : {}),
  };

  if (config === 'cp') {
    return (
      <div
        className={styles.box}
        style={menuStyle}
        onMouseLeave={() => setIsOpened(false)}
      >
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

  return (
    <div className={`${styles.box} ${styles.box__wide}`} style={menuStyle}>
      {columnGroups.map((group) => (
        <section className={styles.group} key={group.id}>
          <h4 className={styles.groupTitle}>{group.title}</h4>

          {group.columns.map((column) => {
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
                <span>{column.nameInMenu || column.name}</span>
              </label>
            );
          })}
        </section>
      ))}
    </div>
  );
}

export default PopupMenuCP;
