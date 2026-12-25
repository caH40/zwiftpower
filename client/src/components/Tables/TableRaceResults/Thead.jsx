import { useDispatch, useSelector } from 'react-redux';

import IconArrows from '../../icons/IconArrows';
import { sortColumnTable } from '../../../redux/features/sortTableSlice';
import ColumnName from '../Th/ColumnName';

import styles from '../Table.module.css';

// Названия столбцов для которых подключаются стрелки сортировки (кроме столбцов CP)
const columnsWithSorting = ['Время', 'Категория'];

function Thead({ columnsCP, showIndex, isAdmin }) {
  const dispatch = useDispatch();

  const setSortTable = (columnCPInterval) => {
    dispatch(sortColumnTable(columnCPInterval));
  };

  const activeSorting = useSelector((state) => state.sortTable.activeSorting);
  const columnsVisibility = useSelector((state) => state.columnsRaceResults.value);

  const visibleColumns = new Set(
    columnsVisibility.flatMap((group) =>
      group.columns.filter((column) => column.isVisible).map((column) => column.key)
    )
  );
  const isColumnVisible = (key) => visibleColumns.has(key);

  const headers = [
    ...(showIndex ? [{ key: 'index', name: '#', always: true }] : []),
    { key: 'rank', name: 'Место', always: true },
    { key: 'category', name: 'Категория' },
    { key: 'rider', name: 'Райдер', always: true },
    { key: 'team', name: 'Команда' },
    { key: 'time', name: 'Время', always: true },
    { key: 'gapLeader', name: 'Отставание от лидера' },
    { key: 'gapPrev', name: 'Отставание от райдера впереди' },
    { key: 'speed', name: 'Средняя скорость' },
    { key: 'wattsPerKg', name: 'Удельная средняя мощность за гонку' },
    { key: 'avgPower', name: 'Средняя мощность за гонку' },
    { key: 'normalizedPower', name: 'Нормализованная мощность' },
  ];

  const headersEnd = [
    { key: 'racingScore', name: 'Рейтинговые очки', tooltip: 'Гоночные рейтинговые очки' },
    { key: 'heartRate', name: 'Пульс' },
    { key: 'weight', name: 'Вес' },
    { key: 'height', name: 'Рост' },
    { key: 'age', name: 'Возраст' },
    { key: 'zpruPoints', name: 'ZPRU Очки', tooltip: 'zpru рейтинговые очки' },
    { key: 'different', name: 'Разное' },
    { key: 'comparison', name: 'Сравнение', always: true },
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
                <ColumnName columnName={column.name} />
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
          if (!column.always && !isColumnVisible(column.key)) {
            return null;
          }

          return (
            <th key={column.key}>
              <ColumnName columnName={column.name} tooltip={column.tooltip} />
            </th>
          );
        })}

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
