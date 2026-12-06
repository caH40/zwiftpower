import { sortColumnsCP } from './critical-power';
import { sortCategory } from './riders_signed/category';
import { sortColumnsTime } from './time-total';

/**
 * Сортировка таблицы в зависимости от выбранного столбца и направления (возрастание/убывание)
 * @param {*} data таблица данных
 * @param {*} activeSorting выбранный столбец и направление сортировки
 * @param {*} filterWatts положение переключателя вт/кг — ватты
 * @param {'fit' | 'protocol'} powerSource источник данных о мощности
 */
export const sortTable = (data, activeSorting, filterWatts, powerSource = 'fit') => {
  // Сортировка не применяется, пока не выбрано направление/столбец (например, при первом рендере).
  if (!activeSorting) {
    return data;
  }

  // выбор сортировки watts или watsPerKg
  const powerTarget = filterWatts.column;

  // выбор сортировщика в зависимости от столбца по которому происходит сортировка
  switch (activeSorting.columnName) {
    case 'Время':
      return sortColumnsTime(data, activeSorting, powerTarget);
    case 'Категория':
      return sortCategory(data, activeSorting);

    default:
      return sortColumnsCP(data, activeSorting, powerTarget, powerSource);
  }
};
