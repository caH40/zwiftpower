import { filterColumn } from '../../../utils/table';
import ColumnName from '../Th/ColumnName';

import styles from '../Table.module.css';

import {
  raceResultsColumnsCP,
  raceResultsColumnsEnd,
  raceResultsColumnsStart,
} from './column-titles';

function Thead({ isSeriesCreator, isAdmin, hiddenColumns }) {
  return (
    <thead>
      <tr>
        {filterColumn(raceResultsColumnsStart, hiddenColumns).map((column) => (
          <th key={column.id}>
            <div className={styles.th__box}>
              <ColumnName columnName={column.name} tooltip={column.tooltip} />
            </div>
          </th>
        ))}

        {raceResultsColumnsCP.map((column) => (
          <th key={column.id}>
            <div className={styles.th__box}>
              <span>{column.name}</span>
            </div>
          </th>
        ))}
        {raceResultsColumnsEnd.map((column) => (
          <th key={column.id} className={column.name === 'Разное' ? styles.onlyContent : undefined}>
            <ColumnName columnName={column.name} tooltip={column.tooltip} />
          </th>
        ))}

        {(isSeriesCreator || isAdmin) && (
          <th>
            <ColumnName columnName={'Управление'} />
          </th>
        )}
      </tr>
    </thead>
  );
}

export default Thead;
