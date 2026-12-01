/**
 * Столбцы таблицы сегмента заезда.
 *
 * @returns {Array<{ name: string, id: number }>} Столбцы таблицы.
 */
export const getSegmentsColumns = () => {
  return [
    { name: 'Место', id: 0 },
    { name: 'Время', id: 1 },
    { name: 'Райдер', id: 2 },
    { name: 'Мощность', id: 3 },
    { name: 'Круг', id: 4 },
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
