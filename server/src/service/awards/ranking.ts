/** Порядок ранжирования: мощность — по убыванию, время на сегменте — по возрастанию. */
export type TRankingOrder = 'desc' | 'asc';

/** Элемент ранжированного списка. */
export type TRankedItem<T> = { item: T; value: number; place: number };

/**
 * Ранжирование с равенством значений: «три места» — это три ранга, а не три строки.
 * При равенстве значения райдеры получают одно и то же место, поэтому в результат
 * может попасть больше трёх записей (например, четыре райдера с одинаковым значением
 * на первом месте).
 *
 * @param {T[]} items - Список для ранжирования.
 * @param {(item: T) => number} getValue - Значение элемента.
 * @param {number} places - Количество мест.
 * @param {TRankingOrder} order - Порядок: по убыванию (мощность) или по возрастанию (время).
 * @returns {TRankedItem<T>[]} Элементы с местом и значением.
 */
export function rankWithTies<T>(
  items: T[],
  getValue: (item: T) => number,
  places: number,
  order: TRankingOrder
): TRankedItem<T>[] {
  if (!items.length || places < 1) {
    return [];
  }

  const sorted = [...items].sort((a, b) =>
    order === 'desc' ? getValue(b) - getValue(a) : getValue(a) - getValue(b)
  );

  const ranked: TRankedItem<T>[] = [];
  let prevValue: number | null = null;
  let prevPlace = 0;

  for (let index = 0; index < sorted.length; index++) {
    const value = getValue(sorted[index]);
    const place = prevValue !== null && value === prevValue ? prevPlace : index + 1;

    if (place > places) {
      break;
    }

    ranked.push({ item: sorted[index], value, place });
    prevValue = value;
    prevPlace = place;
  }

  return ranked;
}
