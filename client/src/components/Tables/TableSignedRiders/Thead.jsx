import { useDispatch, useSelector } from 'react-redux';

import styles from '../Table.module.css';

import IconArrows from '../../icons/IconArrows';
import ColumnName from '../Th/ColumnName';
import { sortColumnTable } from '../../../redux/features/sortTableSlice';

// Названия столбцов для которых подключаются стрелки сортировки (кроме столбцов CP)
const columnsWithSorting = ['Категория', 'Рейтинговые очки'];

function Thead({ columnsCP }) {
  const dispatch = useDispatch();

  const setSortTable = (columnCPInterval) => {
    dispatch(sortColumnTable(columnCPInterval));
  };

  // Подсвечивания стрелки, указывающей текущую сортировку.
  const activeSorting = useSelector((state) => state.sortTable.activeSorting);
  const columnsVisibility = useSelector((state) => state.columnsSignedRiders.value);

  const visibleColumns = new Set(
    columnsVisibility.flatMap((group) =>
      group.columns.filter((column) => column.isVisible).map((column) => column.key)
    )
  );
  const isColumnVisible = (key) => visibleColumns.has(key);

  const headers = [
    { key: 'index', name: '#', always: true },
    { key: 'category', name: 'Категория' },
    { key: 'rider', name: 'Райдер', always: true },
    { key: 'team', name: 'Команда' },
    {
      key: 'racingScore',
      name: 'Рейтинговые очки',
      tooltip: 'Гоночные рейтинговые очки',
    },
  ];

  const headersEnd = [
    { key: 'weight', name: 'Вес' },
    { key: 'height', name: 'Рост' },
    { key: 'age', name: 'Возраст' },
    { key: 'zpLink', name: 'zp.com' },
  ];

  return (
    <thead>
      <tr>
        {headers.map((column) => {
          if (!column.always && !isColumnVisible(column.key)) {
            return null;
          }

          return (
            <th key={column.key}>
              <div className={styles.th__box}>
                <ColumnName columnName={column.name} tooltip={column.tooltip} />
                {columnsWithSorting.includes(column.name) && (
                  <IconArrows
                    columnName={column.name}
                    getClick={setSortTable}
                    squareSize={16}
                    activeDate={{
                      isActive: column.name === activeSorting?.columnName,
                      isRasing: activeSorting?.isRasing,
                    }}
                  />
                )}
              </div>
            </th>
          );
        })}

        {columnsCP.map((column) => {
          if (column.isVisible) {
            return (
              <th key={column.key}>
                <div className={styles.th__box}>
                  <span>{column.name}</span>
                  <IconArrows
                    columnName={column.interval}
                    getClick={setSortTable}
                    squareSize={16}
                    activeDate={{
                      isActive: column.interval === activeSorting?.columnName,
                      isRasing: activeSorting?.isRasing,
                    }}
                  />
                </div>
              </th>
            );
          }
          return null;
        })}

        {headersEnd.map((column) => {
          if (!isColumnVisible(column.key)) {
            return null;
          }

          return (
            <th key={column.key}>
              <ColumnName columnName={column.name} />
            </th>
          );
        })}
      </tr>
    </thead>
  );
}

export default Thead;
