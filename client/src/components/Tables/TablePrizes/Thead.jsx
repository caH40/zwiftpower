import ColumnName from '../Th/ColumnName';

import { prizesColumns } from './column-titles';

function Thead() {
  return (
    <thead>
      <tr>
        {prizesColumns.map((column) => (
          <th key={column.id}>
            <ColumnName columnName={column.name} />
          </th>
        ))}
      </tr>
    </thead>
  );
}

export default Thead;
