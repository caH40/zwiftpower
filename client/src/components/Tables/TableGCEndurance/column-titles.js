export const TableGCTourColumnsStart = [
  { name: 'Место', id: 1 },
  { name: 'Категория', id: 2 },
  { name: 'Райдер', id: 3 },
  { name: 'Расстояние', id: 4, tooltip: 'Общее расстояние' },
  { name: 'Подъем', id: 5, tooltip: 'Общий набор высоты' },
  { name: 'Огонь', id: 6, tooltip: 'Затраченные калории' },
  { name: 'Время', id: 7, tooltip: 'Общее время' },
  { name: 'Финиш', id: 8, tooltip: 'Количество завершенных этапов' },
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
