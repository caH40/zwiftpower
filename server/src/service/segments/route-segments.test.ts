import { describe, expect, it } from 'vitest';

import { getSegmentsStartsOnRoutes } from './route-segments.js';

import type { TSegment } from '../../types/model.interface.js';

function makeSegment(name: string, id = name): TSegment {
  return {
    id,
    name,
    distanceInKilometers: null,
  } as unknown as TSegment;
}

describe('getSegmentsStartsOnRoutes', () => {
  it('возвращает место старта сегмента на маршруте с учётом лидина, а не его длину', () => {
    const segment = makeSegment('New York KOM Reverse', 'new-york-kom-rev');
    const starts = getSegmentsStartsOnRoutes([5103974], [segment]);

    // Lady Liberty: KOM начинается на 2.751 км маршрута + лидин 0.28 км = 3.031 км
    // от старта заезда (длина сегмента — 1.142 км).
    expect(starts.get(segment.id)).toEqual([3.031]);
  });

  it('возвращает место старта для каждого проезда сегмента', () => {
    const segment = makeSegment('Yorkshire Sprint Reverse', 'yorkshire-sprint-rev');
    const starts = getSegmentsStartsOnRoutes([87631443], [segment]);

    // Queens Highway After Party: лидин 2.764 км.
    expect(starts.get(segment.id)).toEqual([5.345, 8.333, 11.312, 14.3, 17.288]);
  });

  it('не добавляет сегменты, которых нет на маршруте', () => {
    const segment = makeSegment('Yorkshire KOM Reverse', 'yorkshire-kom-rev');
    const starts = getSegmentsStartsOnRoutes([5103974], [segment]);

    expect(starts.has(segment.id)).toBe(false);
  });
});
