import { describe, expect, test } from 'vitest';

import { userPowerDto } from './user-power.dto.js';

import { CriticalPower, PowerCurveSchema } from '../types/model.interface.js';

const point = (duration: number, value: number, date: number): CriticalPower => ({
  isVirtualPower: false,
  duration,
  value,
  date,
  name: 'Заезд',
  bannedForLeaderboard: false,
});

const buildPowerCurve = (
  pointsWatts: CriticalPower[],
  pointsWattsPerKg: CriticalPower[]
) =>
  ({
    zwiftId: 1,
    isMale: true,
    date: 1,
    pointsWatts,
    pointsWattsPerKg,
  }) as PowerCurveSchema;

describe('userPowerDto', () => {
  test('сохраняет вес точки, если он уже есть', () => {
    const powerCurve = buildPowerCurve(
      [point(5, 500, 111)],
      [{ ...point(5, 10, 111), weightInGrams: 50000 }]
    );

    const result = userPowerDto({ powerCurve, powerFromEvents: [] });

    expect(result.powerCurve?.pointsWattsPerKg[0].weightInGrams).toBe(50000);
  });

  test('вычисляет вес по ваттам и вт/кг одного и того же заезда', () => {
    const powerCurve = buildPowerCurve([point(5, 590, 111)], [point(5, 10, 111)]);

    const result = userPowerDto({ powerCurve, powerFromEvents: [] });

    expect(result.powerCurve?.pointsWattsPerKg[0].weightInGrams).toBe(59000);
  });

  test('не вычисляет вес, если максимумы из разных заездов', () => {
    const powerCurve = buildPowerCurve([point(5, 590, 111)], [point(5, 10, 222)]);

    const result = userPowerDto({ powerCurve, powerFromEvents: [] });

    expect(result.powerCurve?.pointsWattsPerKg[0].weightInGrams).toBeUndefined();
  });

  test('возвращает null без кривой мощности', () => {
    const result = userPowerDto({ powerCurve: null, powerFromEvents: [] });

    expect(result.powerCurve).toBeNull();
  });
});
