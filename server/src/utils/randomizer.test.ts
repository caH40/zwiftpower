import { describe, it, expect } from 'vitest';

import { Randomizer } from './randomizer.js';

const randomizer = new Randomizer();

describe('Randomizer.selectRandomIds', () => {
  it('возвращает заданное количество значений', () => {
    const result = randomizer.selectRandomIds([1, 2, 3, 4, 5], 3);

    expect(result).toHaveLength(3);
  });

  it('не возвращает повторов', () => {
    const result = randomizer.selectRandomIds([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 10);

    expect(new Set(result).size).toBe(result.length);
  });

  it('выбирает значения только из переданного списка', () => {
    const ids = [11, 22, 33, 44, 55];
    const result = randomizer.selectRandomIds(ids, 2);

    result.forEach((id) => expect(ids).toContain(id));
  });

  it('не изменяет исходный список', () => {
    const ids = [1, 2, 3, 4, 5];
    const idsCopy = [...ids];

    randomizer.selectRandomIds(ids, 4);

    expect(ids).toEqual(idsCopy);
  });

  it('возвращает все значения, если победителей столько же, сколько участников', () => {
    const ids = [3, 1, 4, 1, 5, 9, 2, 6].map((id, index) => id * 10 + index);

    const result = randomizer.selectRandomIds(ids, ids.length);

    expect([...result].sort((a, b) => a - b)).toEqual([...ids].sort((a, b) => a - b));
  });

  it('возвращает пустой массив при пустом списке и нулевом количестве', () => {
    expect(randomizer.selectRandomIds([], 0)).toEqual([]);
  });

  it('распределяет первые места равномерно при большом количестве попыток', () => {
    const ids = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const attempts = 30000;

    const firstPlaces = new Map<number, number>(ids.map((id) => [id, 0]));

    for (let attempt = 0; attempt < attempts; attempt += 1) {
      const [winner] = randomizer.selectRandomIds(ids, 1);
      firstPlaces.set(winner, (firstPlaces.get(winner) || 0) + 1);
    }

    const expected = attempts / ids.length; // 3000 при равномерном распределении.
    const deviation = expected * 0.15; // Допустимое отклонение 15%.

    const distribution = ids.map((id) => ({
      zwiftId: id,
      побед: firstPlaces.get(id) || 0,
      'доля, %': Number((((firstPlaces.get(id) || 0) / attempts) * 100).toFixed(2)),
    }));

    // eslint-disable-next-line no-console
    console.log('Распределение первых мест за 30000 попыток:', distribution);

    ids.forEach((id) => {
      expect(firstPlaces.get(id) || 0).toBeGreaterThan(expected - deviation);
      expect(firstPlaces.get(id) || 0).toBeLessThan(expected + deviation);
    });
  });

  it('равномерно включает участников в число победителей при розыгрыше нескольких призов', () => {
    const ids = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const winnersCount = 3;
    const attempts = 30000;

    const winsCount = new Map<number, number>(ids.map((id) => [id, 0]));

    for (let attempt = 0; attempt < attempts; attempt += 1) {
      const winners = randomizer.selectRandomIds(ids, winnersCount);

      winners.forEach((id) => winsCount.set(id, (winsCount.get(id) || 0) + 1));
    }

    const expected = (attempts * winnersCount) / ids.length; // 9000 при равномерном распределении.
    const deviation = expected * 0.1; // Допустимое отклонение 10%.

    const distribution = ids.map((id) => ({
      zwiftId: id,
      'побед из 30000': winsCount.get(id) || 0,
      'доля, %': Number((((winsCount.get(id) || 0) / attempts) * 100).toFixed(2)),
    }));

    // eslint-disable-next-line no-console
    console.log('Распределение побед (3 приза) за 30000 попыток:', distribution);

    ids.forEach((id) => {
      expect(winsCount.get(id) || 0).toBeGreaterThan(expected - deviation);
      expect(winsCount.get(id) || 0).toBeLessThan(expected + deviation);
    });
  });

  it('равномерно распределяет места в призовой тройке', () => {
    const ids = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const attempts = 30000;

    // Сколько раз участник оказался на конкретном месте.
    const places = new Map<number, number[]>(ids.map((id) => [id, [0, 0, 0]]));

    for (let attempt = 0; attempt < attempts; attempt += 1) {
      const winners = randomizer.selectRandomIds(ids, 3);

      winners.forEach((id, index) => {
        const placesOfRider = places.get(id);
        if (placesOfRider) {
          placesOfRider[index] += 1;
        }
      });
    }

    const expected = attempts / ids.length; // 3000 для каждого места.
    const deviation = expected * 0.15; // Допустимое отклонение 15%.

    ids.forEach((id) => {
      const placesOfRider = places.get(id) || [];

      placesOfRider.forEach((count) => {
        expect(count).toBeGreaterThan(expected - deviation);
        expect(count).toBeLessThan(expected + deviation);
      });
    });
  });
});
