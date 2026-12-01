/**
 * Столбцы таблицы сегментов заезда.
 *
 * @returns {Array<{ name: string, id: number }>} Столбцы таблицы.
 */
export const getSegmentsColumns = () => {
  return [
    { name: 'Сегмент', id: 0 },
    { name: 'Круг', id: 1 },
    { name: 'Время', id: 2 },
    { name: 'Райдер', id: 3 },
    { name: 'Мощность', id: 4 },
  ];
};

export const segmentsColumns = getSegmentsColumns();

/**
 * Столбцы таблицы сегментов атлета.
 *
 * @returns {Array<{ name: string, id: number }>} Столбцы таблицы.
 */
export const getAthleteSegmentsColumns = () => {
  return [
    { name: 'Сегмент', id: 0 },
    { name: 'Круг', id: 1 },
    { name: 'Время', id: 2 },
    { name: 'Мощность', id: 3 },
  ];
};

export const athleteSegmentsColumns = getAthleteSegmentsColumns();
