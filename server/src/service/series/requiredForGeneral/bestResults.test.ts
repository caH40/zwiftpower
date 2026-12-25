import { describe, expect, it } from 'vitest';

import { getExcludedStageOrdersByBestResults } from './bestResults.js';

import type { TStagesResultsForGC } from '../../../types/mongodb-response.types.js';

const createResult = ({
  order,
  points,
  duration = 100000,
  ...overrides
}: {
  order: number;
  points: number;
  duration?: number;
} & Partial<TStagesResultsForGC>): TStagesResultsForGC =>
  ({
    order,
    eventId: 1000 + order,
    profileId: 1,
    profileData: null,
    activityData: {
      durationInMilliseconds: duration,
      subgroupLabel: 'E',
      segmentDistanceInCentimeters: 0,
      segmentDistanceInMeters: 1500,
      elevationInMeters: 10,
      calories: 50,
      endDate: '2026-12-17T17:00:00.000Z',
    },
    category: 'E',
    rank: { category: 1, absolute: 1 },
    points: { personalPoints: points },
    disqualification: null,
    teamSquadAtRace: null,
    excludedFromGC: false,
    ...overrides,
  }) as TStagesResultsForGC;

const getExcluded = ({
  results,
  isPoints = true,
  rule = 'oneOfPairs',
  requiredStageGroups = [[1, 4]],
  scoringStageOrders = [1, 4],
}: {
  results: TStagesResultsForGC[];
  isPoints?: boolean;
  rule?: 'oneOfPairs' | null;
  requiredStageGroups?: number[][];
  scoringStageOrders?: number[];
}): number[] =>
  getExcludedStageOrdersByBestResults({
    rule,
    requiredStageGroups,
    scoringStageOrders,
    results,
    isPoints,
  });

describe('getExcludedStageOrdersByBestResults', () => {
  it('применяется только к алгоритму oneOfPairs', () => {
    expect(
      getExcluded({
        rule: null,
        results: [createResult({ order: 1, points: 100 }), createResult({ order: 4, points: 80 })],
      })
    ).toEqual([]);

    expect(
      getExcluded({
        rule: 'anotherRule' as 'oneOfPairs',
        results: [createResult({ order: 1, points: 100 }), createResult({ order: 4, points: 80 })],
      })
    ).toEqual([]);
  });

  it('в классификации по очкам исключает этап с меньшим количеством очков', () => {
    expect(
      getExcluded({
        results: [createResult({ order: 1, points: 100 }), createResult({ order: 4, points: 80 })],
      })
    ).toEqual([4]);

    expect(
      getExcluded({
        results: [createResult({ order: 1, points: 80 }), createResult({ order: 4, points: 100 })],
      })
    ).toEqual([1]);
  });

  it('при равных очках оставляет этап с меньшим временем', () => {
    expect(
      getExcluded({
        results: [
          createResult({ order: 1, points: 100, duration: 120000 }),
          createResult({ order: 4, points: 100, duration: 110000 }),
        ],
      })
    ).toEqual([1]);
  });

  it('в классификации по времени исключает этап с большим временем', () => {
    expect(
      getExcluded({
        isPoints: false,
        results: [
          createResult({ order: 1, points: 100, duration: 120000 }),
          createResult({ order: 4, points: 0, duration: 110000 }),
        ],
      })
    ).toEqual([1]);
  });

  it('не исключает единственный завершённый этап пары', () => {
    expect(getExcluded({ results: [createResult({ order: 1, points: 100 })] })).toEqual([]);
  });

  it('не исключает этапы, пока в паре завершены не все этапы', () => {
    expect(
      getExcluded({
        results: [
          createResult({ order: 1, points: 100 }),
          createResult({ order: 2, points: 100 }),
        ],
        requiredStageGroups: [
          [1, 4],
          [3, 6],
        ],
      })
    ).toEqual([]);
  });

  it('суммирует независимые заезды одного этапа перед сравнением', () => {
    expect(
      getExcluded({
        results: [
          createResult({ order: 1, points: 50 }),
          createResult({ order: 1, points: 50 }),
          createResult({ order: 4, points: 90 }),
        ],
      })
    ).toEqual([4]);
  });

  it('не выбирает лучший результат среди уже исключённых из ГК', () => {
    expect(
      getExcluded({
        results: [
          createResult({ order: 1, points: 100, excludedFromGC: true }),
          createResult({ order: 4, points: 80 }),
        ],
      })
    ).toEqual([]);
  });

  it('не учитывает результаты этапов, выключенных из классификации', () => {
    expect(
      getExcluded({
        results: [createResult({ order: 1, points: 100 }), createResult({ order: 4, points: 80 })],
        scoringStageOrders: [1],
      })
    ).toEqual([]);
  });

  it('не исключает результаты, если группа обязательных этапов состоит из одного этапа', () => {
    expect(
      getExcluded({
        results: [createResult({ order: 1, points: 100 }), createResult({ order: 4, points: 80 })],
        requiredStageGroups: [[1], [4]],
      })
    ).toEqual([]);
  });
});
