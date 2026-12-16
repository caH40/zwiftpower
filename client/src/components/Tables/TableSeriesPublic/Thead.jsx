import ColumnName from '../Th/ColumnName';

import tableStyles from './TableSeriesPublic.module.css';

import { seriesPublicColumns } from './column-titles';

/**
 * Шапка таблицы серий заездов: названия столбцов выводятся иконками (ColumnName).
 */
function Thead() {
  return (
    <thead>
      <tr>
        {seriesPublicColumns.map(({ id, name, Icon, hideOnMobile }) => (
          <th key={id} className={hideOnMobile ? tableStyles.hideOnMobile : undefined}>
            {Icon ? <Icon tooltip={name} /> : <ColumnName columnName={name} tooltip={name} />}
          </th>
        ))}
      </tr>
    </thead>
  );
}

export default Thead;
