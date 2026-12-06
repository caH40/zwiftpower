/**
 * массив интервалов для таблиц лидеров мощности
 */
export const intervalsForLeader = [
  { name: '15 сек', column: 15 },
  { name: '1 мин', column: 60 },
  { name: '5 мин', column: 300 },
  { name: '20 мин', column: 1200 },
];

/**
 * Варианты отображения мощности в таблице результатов (вт/кг или ватты).
 */
export const wattsButtons = [
  { name: 'вт/кг', column: 'wattsKg' },
  { name: 'ватты', column: 'watts' },
];

/**
 * Источники данных о мощности: FIT-файл или протокол Zwift.
 */
export const powerSourceButtons = [
  { name: 'fit', source: 'fit' },
  { name: 'live', source: 'protocol' },
];
