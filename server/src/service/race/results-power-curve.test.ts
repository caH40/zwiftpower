import { describe, expect, it } from 'vitest';

import {
  buildPowerDurations,
  getBestEffortsForDurations,
  parsePowerInWatts,
} from './results-power-curve.js';

describe('buildPowerDurations', () => {
  it('использует заданные шаги до конца заезда', () => {
    const durations = buildPowerDurations(6500);

    expect(durations[0]).toBe(1);
    expect(durations[29]).toBe(30);
    expect(durations[30]).toBe(35);
    expect(durations[35]).toBe(60);
    expect(durations[36]).toBe(70);
    expect(durations[41]).toBe(120);
    expect(durations[42]).toBe(150);
    expect(durations[57]).toBe(600);
    expect(durations[58]).toBe(660);
    expect(durations.at(-4)).toBe(5700);
    expect(durations.at(-3)).toBe(6000);
    expect(durations.at(-2)).toBe(6300);
    expect(durations.at(-1)).toBe(6500);
  });

  it('добавляет фактическую длительность заезда, если она не кратна шагу', () => {
    expect(buildPowerDurations(33).slice(-2)).toEqual([30, 33]);
    expect(buildPowerDurations(0)).toEqual([]);
  });
});

describe('getBestEffortsForDurations', () => {
  it('находит лучшую среднюю мощность для каждого интервала', () => {
    expect(getBestEffortsForDurations([100, 200, 300, 400], 80, [1, 2, 3, 4])).toEqual([
      { duration: 1, watts: 400, wattsKg: 5 },
      { duration: 2, watts: 350, wattsKg: 4.38 },
      { duration: 3, watts: 300, wattsKg: 3.75 },
      { duration: 4, watts: 250, wattsKg: 3.13 },
    ]);
  });

  it('возвращает null для Вт/кг без корректного веса', () => {
    expect(getBestEffortsForDurations([100, 200], 0, [2])).toEqual([
      { duration: 2, watts: 150, wattsKg: null },
    ]);
  });

  it('не допускает рост мощности с увеличением длительности интервала', () => {
    // Среднее за 2 секунды здесь 5, а за 3 секунды — 6.67 из-за высоких
    // значений на краях окна. Кривая должна быть невозрастающей.
    expect(getBestEffortsForDurations([10, 0, 10], 10, [1, 2, 3])).toEqual([
      { duration: 1, watts: 10, wattsKg: 1 },
      { duration: 2, watts: 7, wattsKg: 0.67 },
      { duration: 3, watts: 7, wattsKg: 0.67 },
    ]);
  });

  it('разбирает посекундный массив мощности и не падает на некорректном значении', () => {
    expect(parsePowerInWatts('[100,200,null]')).toEqual([100, 200, 0]);
    expect(parsePowerInWatts('not-json')).toEqual([]);
  });
});
