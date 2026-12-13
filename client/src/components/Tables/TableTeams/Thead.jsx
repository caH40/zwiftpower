import IconArrows from '../../icons/IconArrows';
import ColumnName from '../Th/ColumnName';

import styles from '../Table.module.css';
import tableStyles from './TableTeams.module.css';

import { teamColumns } from './column-titles';

/**
 * Шапка таблицы команд: названия столбцов выводятся иконками (ColumnName),
 * сортировка по названию — стрелками в столбце «Команда», как в остальных таблицах сайта.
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
                <ColumnName columnName={column.name} tooltip={column.name} />
                <IconArrows
                  columnName={column.name}
                  getClick={getSort}
                  squareSize={16}
                  activeDate={{ isActive: true, isRaising }}
                />
              </div>
            ) : (
              <ColumnName columnName={column.name} tooltip={column.name} />
            )}
          </th>
        ))}
      </tr>
    </thead>
  );
}

export default Thead;
