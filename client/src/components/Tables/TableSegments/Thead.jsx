import ColumnName from '../Th/ColumnName';

import { getSegmentsColumns } from './column-titles';

function Thead() {
  return (
    <thead>
      <tr>
        {getSegmentsColumns().map((column) => (
          <th key={column.id}>
            <ColumnName columnName={column.name} />
          </th>
        ))}
      </tr>
    </thead>
  );
}

export default Thead;
