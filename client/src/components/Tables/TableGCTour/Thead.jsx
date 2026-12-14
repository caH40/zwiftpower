import ColumnName from '../Th/ColumnName';

import styles from '../Table.module.css';

import {
  gCTourStageColumns,
  TableGCPointsColumnsStart,
  TableGCTourColumnsStart,
} from './column-titles';

function Thead({ isAdmin, stages, isPoints = false }) {
  const columnsStart = isPoints ? TableGCPointsColumnsStart : TableGCTourColumnsStart;

  return (
    <thead>
      <tr>
        {columnsStart.map((column) => (
          <th key={column.id}>
            <div className={styles.th__box}>
              <ColumnName columnName={column.name} />
            </div>
          </th>
        ))}

        {gCTourStageColumns(stages).map((column) => (
          <th key={column.id} style={{ minWidth: 90 }}>
            <ColumnName columnName={column.name} />
          </th>
        ))}

        {isAdmin && (
          <th>
            <ColumnName columnName={'Управление'} />
          </th>
        )}
      </tr>
    </thead>
  );
}

export default Thead;
