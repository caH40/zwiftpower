import { CP_COLUMN_GROUP } from './cpColumns';

/**
 * Настройки столбцов таблицы результатов заезда.
 * Место, Райдер и Время всегда отображаются и в настройки не входят.
 * Интервалы CP добавляются в меню отдельной группой из columnsCPSlice.
 */
export const RACE_RESULTS_COLUMN_GROUPS = [
  {
    id: 'main',
    title: 'Основные',
    columns: [
      { key: 'category', name: 'Категория' },
      { key: 'team', name: 'Команда' },
    ],
  },
  {
    id: 'race',
    title: 'Гонка',
    columns: [
      { key: 'gapLeader', name: 'Отставание от лидера' },
      { key: 'gapPrev', name: 'Отставание от райдера впереди' },
      { key: 'speed', name: 'Средняя скорость' },
    ],
  },
  {
    id: 'power',
    title: 'Мощность',
    columns: [
      { key: 'wattsPerKg', name: 'Удельная средняя мощность за гонку' },
      { key: 'avgPower', name: 'Средняя мощность за гонку' },
      { key: 'normalizedPower', name: 'Нормализованная мощность' },
    ],
  },
  CP_COLUMN_GROUP,
  {
    id: 'rider',
    title: 'Райдер',
    columns: [
      { key: 'heartRate', name: 'Пульс' },
      { key: 'weight', name: 'Вес' },
      { key: 'height', name: 'Рост' },
      { key: 'age', name: 'Возраст' },
    ],
  },
  {
    id: 'rating',
    title: 'Рейтинг',
    columns: [
      { key: 'racingScore', name: 'Рейтинговые очки' },
      { key: 'zpruPoints', name: 'ZPRU Очки' },
    ],
  },
  {
    id: 'other',
    title: 'Прочее',
    columns: [
      { key: 'different', name: 'Разное' },
      { key: 'comparison', name: 'Сравнение' },
    ],
  },
];
