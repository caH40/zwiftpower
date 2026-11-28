/**
 * Столбцы таблицы розыгрышей призов.
 *
 * @param {Object} [params] - Параметры таблицы.
 * @param {boolean} [params.withOrganizer] - Показывать столбец с организатором.
 * @param {boolean} [params.withActions] - Показывать столбцы редактирования и удаления.
 * @returns {Array<{ name: string, id: number }>} Столбцы таблицы.
 */
export const getPrizesColumns = ({ withOrganizer = false, withActions = true } = {}) => {
  const columns = [
    { name: '№', id: 0 },
    { name: 'Изображение', id: 1 },
    { name: 'Название', id: 2 },
  ];

  if (withOrganizer) {
    columns.push({ name: 'Организатор', id: 12 });
  }

  columns.push(
    { name: 'Приз', id: 3 },
    { name: 'Описание', id: 4 },
    { name: 'Призов', id: 5 },
    { name: 'Статус', id: 6 },
    { name: 'Дата', id: 7 },
    { name: 'Розыгрыш', id: 8 }
  );

  if (withActions) {
    columns.push({ name: 'Ред.', id: 9 }, { name: 'Удл.', id: 10 });
  }

  return columns;
};

export const prizesColumns = getPrizesColumns();
