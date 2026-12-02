import ColumnName from '../Th/ColumnName';

import styles from '../Table.module.css';

import { getSegmentsColumns } from './column-titles';

function Thead() {
  return (
    <thead>
      <tr>
        {getSegmentsColumns().map((column) => (
          <th key={column.id}>
            <div className={styles.th__box}>
              <ColumnName columnName={column.name} />
            </div>
          </th>
        ))}
      </tr>
    </thead>
  );
}

export default Thead;
