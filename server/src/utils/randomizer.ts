import { randomInt } from 'crypto';

/**
 * Случайный выбор значений (рандомайзер).
 */
export class Randomizer {
  /**
   * Случайный выбор заданного количества уникальных значений (частичный Fisher–Yates).
   *
   * @param ids - Список значений для выбора.
   * @param count - Сколько значений выбрать.
   * @returns Выбранные значения без повторов в случайном порядке.
   */
  public selectRandomIds = (ids: number[], count: number): number[] => {
    const array = [...ids];

    for (let i = 0; i < count; i += 1) {
      const j = randomInt(i, array.length);
      [array[i], array[j]] = [array[j], array[i]];
    }

    return array.slice(0, count);
  };
}
