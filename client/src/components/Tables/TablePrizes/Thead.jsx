import ColumnName from '../Th/ColumnName';

import { getPrizesColumns } from './column-titles';

function Thead({ withOrganizer = false, withActions = true }) {
  const columns = getPrizesColumns({ withOrganizer, withActions });

  return (
    <thead>
      <tr>
        {columns.map((column) => (
          <th key={column.id}>
            <ColumnName columnName={column.name} />
          </th>
        ))}
      </tr>
    </thead>
  );
}

export default Thead;
