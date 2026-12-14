import { CP_COLUMN_GROUP } from './cpColumns';

/**
 * Настройки столбцов таблицы зарегистрированных участников.
 * «#» и «Райдер» всегда отображаются и в настройки не входят.
 * Интервалы CP добавляются в меню отдельной группой из columnsCPSlice.
 */
export const SIGNED_RIDERS_COLUMN_GROUPS = [
  {
    id: 'main',
    title: 'Основные',
    columns: [
      { key: 'category', name: 'Категория' },
      { key: 'team', name: 'Команда' },
    ],
  },
  {
    id: 'rating',
    title: 'Рейтинг',
    columns: [{ key: 'racingScore', name: 'Рейтинговые очки' }],
  },
  CP_COLUMN_GROUP,
  {
    id: 'rider',
    title: 'Райдер',
    columns: [
      { key: 'weight', name: 'Вес' },
      { key: 'height', name: 'Рост' },
      { key: 'age', name: 'Возраст' },
    ],
  },
  {
    id: 'other',
    title: 'Прочее',
    columns: [{ key: 'zpLink', name: 'zp.com' }],
  },
];
