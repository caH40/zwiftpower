export const TableGCTourColumnsStart = [
  { name: 'Место', id: 0 },
  { name: 'Категория', id: 1 },
  { name: 'Райдер', id: 2 },
  { name: 'Команда', id: 3 },
  { name: 'Время', id: 4 },
  { name: 'Отставание от лидера', id: 5 },
  { name: 'Отставание от райдера впереди', id: 6 },
];

export const TableGCPointsColumnsStart = [
  { name: 'Место', id: 0 },
  { name: 'Категория', id: 1 },
  { name: 'Райдер', id: 2 },
  { name: 'Команда', id: 3 },
  { name: 'Очки', id: 4 },
];

/**
 * @param {Array<{stageOrder: number, name?: string}>} stages - Массив объектов этапов.
 * @param {number} stages[].stageOrder - Порядковый номер этапа (начиная с 0).
 * @param {string} [stages[].name] - Необязательное название этапа.
 * @returns {Array<{name: string, id: number}>} Массив объектов колонок.
 */
export const gCTourStageColumns = (stages = []) =>
  stages.map(({ stageOrder, name }, index) => {
    const id = stageOrder === 0 ? 1000 + index : '100' + stageOrder + index;

    return {
      name: name || `Этап №${stageOrder}`,
      id,
    };
  });
