import IconArrows from '../../icons/IconArrows';

import styles from '../Table.module.css';
import tableStyles from './TableTeams.module.css';

import { teamColumns } from './column-titles';

/**
 * Шапка таблицы команд. Сортировка по названию — стрелками в столбце «Команда»,
 * как в остальных таблицах сайта.
 */
function Thead({ isRaising, getSort }) {
  return (
    <thead>
      <tr>
        {teamColumns.map((column) => (
          <th
            key={column.id}
            className={column.hideOnMobile ? tableStyles.hideOnMobile : undefined}
          >
            {column.sortable ? (
              <div className={styles.th__box}>
                <span>{column.name}</span>
                <IconArrows
                  columnName={column.name}
                  getClick={getSort}
                  squareSize={16}
                  activeDate={{ isActive: true, isRaising }}
                />
              </div>
            ) : (
              column.name
            )}
          </th>
        ))}
      </tr>
    </thead>
  );
}

export default Thead;
