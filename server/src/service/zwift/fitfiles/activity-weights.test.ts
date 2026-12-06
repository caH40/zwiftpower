import { describe, expect, test } from 'vitest';

import { getActivityWeight } from './activity-weights.js';

const weightsByEventId = new Map([[123, 95000]]);

describe('getActivityWeight', () => {
  test('берёт вес из протокола заезда', () => {
    expect(
      getActivityWeight({ eventId: 123, weightsByEventId, profileWeightInGrams: 60000 })
    ).toBe(95000);
  });

  test('для тренировки берёт текущий вес профиля', () => {
    expect(
      getActivityWeight({ eventId: null, weightsByEventId, profileWeightInGrams: 60000 })
    ).toBe(60000);
  });

  test('если заезда нет в протоколах — fallback на вес профиля', () => {
    expect(
      getActivityWeight({ eventId: 999, weightsByEventId, profileWeightInGrams: 60000 })
    ).toBe(60000);
  });

  test('некорректный вес протокола — fallback на вес профиля', () => {
    const weights = new Map([[555, 0]]);

    expect(
      getActivityWeight({
        eventId: 555,
        weightsByEventId: weights,
        profileWeightInGrams: 60000,
      })
    ).toBe(60000);
  });

  test('без корректного веса возвращает null', () => {
    expect(
      getActivityWeight({ eventId: null, weightsByEventId, profileWeightInGrams: undefined })
    ).toBeNull();
    expect(
      getActivityWeight({ eventId: null, weightsByEventId, profileWeightInGrams: 0 })
    ).toBeNull();
  });
});
