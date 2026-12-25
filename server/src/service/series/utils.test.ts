import { describe, expect, test } from 'vitest';

import { createStagesForRider } from './utils.js';

import type { TStagesResultsForGC } from '../../types/mongodb-response.types.js';

const createResult = (overrides: Partial<TStagesResultsForGC> = {}): TStagesResultsForGC =>
  ({
    order: 1,
    eventId: 100,
    profileId: 1,
    profileData: { firstName: 'Test', lastName: 'Rider' },
    activityData: {
      durationInMilliseconds: 100000,
      subgroupLabel: 'E',
      segmentDistanceInCentimeters: 0,
      segmentDistanceInMeters: 1500,
      elevationInMeters: 10,
      calories: 50,
      endDate: '2026-12-17T17:00:00.000Z',
    },
    category: 'E',
    rank: { category: 1, absolute: 1 },
    points: { personalPoints: 100 },
    disqualification: null,
    teamSquadAtRace: null,
    excludedFromGC: false,
    ...overrides,
  }) as TStagesResultsForGC;

describe('createStagesForRider', () => {
  test('складывает показатели и очки независимых заездов одного этапа', () => {
    const results = [
      createResult({ eventId: 100, points: { personalPoints: 100 } }),
      createResult({
        eventId: 101,
        points: { personalPoints: 90 },
        activityData: {
          ...createResult().activityData,
          durationInMilliseconds: 120000,
        },
      }),
    ];

    const [stage] = createStagesForRider({ allStageOrders: [1], results });

    expect(stage.finishPoints).toBe(190);
    expect(stage.durationInMilliseconds).toBe(220000);
    expect('races' in stage ? stage.races : []).toHaveLength(2);
    expect('races' in stage ? stage.races?.map((race) => race.eventId) : []).toEqual([
      100, 101,
    ]);
  });

  test('не учитывает в суммах этапа результат, исключённый из ГК', () => {
    const results = [
      createResult({ eventId: 100, points: { personalPoints: 100 } }),
      createResult({
        eventId: 101,
        points: { personalPoints: 90 },
        excludedFromGC: true,
      }),
    ];

    const [stage] = createStagesForRider({ allStageOrders: [1], results });

    expect(stage.finishPoints).toBe(100);
    expect(stage.durationInMilliseconds).toBe(100000);
    expect('races' in stage ? stage.races?.[1].excludedFromGC : undefined).toBe(true);
  });

  test('исключает из сумм этап, не засчитанный как худший результат из обязательной пары', () => {
    const results = [
      createResult({ order: 1, points: { personalPoints: 100 } }),
      createResult({ order: 4, points: { personalPoints: 80 } }),
    ];

    const [stage1] = createStagesForRider({
      allStageOrders: [1],
      results,
      excludedStageOrders: [1],
    });
    const [stage4] = createStagesForRider({
      allStageOrders: [4],
      results,
      excludedStageOrders: [1],
    });

    expect(stage1.finishPoints).toBe(0);
    expect('races' in stage1 ? stage1.races?.[0].excludedFromGC : undefined).toBe(true);
    expect('races' in stage1 ? stage1.races?.[0].excludedFromGCReason : undefined).toBe(
      'bestOfPair'
    );
    expect(stage4.finishPoints).toBe(80);
    expect('races' in stage4 ? stage4.races?.[0].excludedFromGC : undefined).toBe(false);
    expect('races' in stage4 ? stage4.races?.[0].excludedFromGCReason : undefined).toBeUndefined();
  });

  test('причина исключения из ГК по смене категории имеет приоритет над лучшим результатом пары', () => {
    const results = [
      createResult({ order: 1, excludedFromGC: true, points: { personalPoints: 100 } }),
    ];

    const [stage] = createStagesForRider({
      allStageOrders: [1],
      results,
      excludedStageOrders: [1],
    });

    expect('races' in stage ? stage.races?.[0].excludedFromGCReason : undefined).toBe(
      'categoryChange'
    );
  });

  test('возвращает пустой этап, если у райдера нет результатов', () => {
    const [stage] = createStagesForRider({
      allStageOrders: [2],
      results: [createResult({ order: 1 })],
    });

    expect(stage.stageOrder).toBe(2);
    expect(stage.finishPoints).toBe(0);
    expect('races' in stage ? stage.races : []).toEqual([]);
  });
});
