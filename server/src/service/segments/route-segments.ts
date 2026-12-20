import { routes } from '../../assets/zwift/lib/cjs/routes.js';

import type { TSegment } from '../../types/model.interface.js';

/** Вхождение сегмента в маршрут из локального справочника. */
type TRouteSegmentOccurrence = {
  from: number;
  to: number;
  segment: string;
};

/** Маршрут из локального справочника (используемые поля). */
type TRoute = {
  id: number;
  leadInDistance?: number | null;
  segmentsOnRoute?: TRouteSegmentOccurrence[];
};

/** Допустимое расхождение длины сегмента при сопоставлении с маршрутом. */
const DISTANCE_TOLERANCE = 0.03;

/**
 * Приведение названия сегмента к slug, как в справочнике маршрутов.
 *
 * @param {string} name - Название сегмента.
 * @returns {string} Slug сегмента.
 */
export function toSegmentSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\breverse\b/g, 'rev')
    .replace(/\bforward\b/g, '')
    .replace(/\./g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Сегмент с подходящей длиной из списка кандидатов.
 * Если подходящих несколько и явного лидера нет, сопоставление не выполняется.
 *
 * @param {TSegment[]} candidates - Кандидаты.
 * @param {number} length - Длина вхождения сегмента в маршрут, км.
 * @returns {TSegment | null} Найденный сегмент.
 */
function findByDistance(candidates: TSegment[], length: number): TSegment | null {
  if (!Number.isFinite(length) || length <= 0) {
    return null;
  }

  const matched = candidates
    .filter((segment) => {
      const distance = segment.distanceInKilometers;

      return distance != null && Math.abs(distance - length) / length <= DISTANCE_TOLERANCE;
    })
    .sort(
      (a, b) =>
        Math.abs((a.distanceInKilometers ?? 0) - length) -
        Math.abs((b.distanceInKilometers ?? 0) - length)
    );

  if (matched.length === 1) {
    return matched[0];
  }

  if (matched.length > 1) {
    const [first, second] = matched;
    const firstDiff = Math.abs((first.distanceInKilometers ?? 0) - length);
    const secondDiff = Math.abs((second.distanceInKilometers ?? 0) - length);

    if (firstDiff * 2 <= secondDiff) {
      return first;
    }
  }

  return null;
}

/**
 * Сегмент маршрута по названию-слагу. Если слаг не совпал или подходит
 * несколько сегментов, используется длина вхождения (в пределах 3%).
 *
 * @param {TSegment[]} segments - Сегменты справочника на маршруте.
 * @param {TRouteSegmentOccurrence} occurrence - Вхождение сегмента в маршрут.
 * @returns {TSegment | null} Найденный сегмент.
 */
function findSegment(
  segments: TSegment[],
  occurrence: TRouteSegmentOccurrence
): TSegment | null {
  const occurrenceLength = occurrence.to - occurrence.from;
  const bySlug = segments.filter(
    (segment) => toSegmentSlug(segment.name ?? '') === occurrence.segment
  );

  if (bySlug.length === 1) {
    return bySlug[0];
  }

  if (bySlug.length > 1) {
    return findByDistance(bySlug, occurrenceLength);
  }

  return findByDistance(segments, occurrenceLength);
}

/**
 * Сколько раз каждый сегмент маршрута проезжается за один круг.
 * Один и тот же сегмент может встречаться в маршруте несколько раз
 * (например, KOM на «Dust In The Wind» — дважды за круг).
 *
 * @param {number} routeId - Id маршрута Zwift.
 * @param {TSegment[]} segments - Сегменты справочника, которые есть на маршруте.
 * @returns {Map<string, number>} Id сегмента → количество прохождений за круг.
 */
export function getSegmentPassCounts(
  routeId: number,
  segments: TSegment[]
): Map<string, number> {
  const counts = new Map<string, number>(segments.map((segment) => [segment.id, 1]));
  const route = (routes as TRoute[]).find((item) => item.id === routeId);
  const occurrences = route?.segmentsOnRoute ?? [];

  if (!occurrences.length) {
    return counts;
  }

  const found = new Map<string, number>();

  for (const occurrence of occurrences) {
    const segment = findSegment(segments, occurrence);

    if (!segment) {
      continue;
    }

    found.set(segment.id, (found.get(segment.id) ?? 0) + 1);
  }

  // По умолчанию сегмент считается проезжаемым один раз за круг.
  for (const segment of segments) {
    counts.set(segment.id, found.get(segment.id) ?? 1);
  }

  return counts;
}

/**
 * Порядок сегментов на маршрутах (как участники проезжают их от старта).
 * Возвращает id сегментов в порядке первого появления на маршрутах.
 *
 * @param {number[]} routeIds - Id маршрутов Zwift.
 * @param {TSegment[]} segments - Сегменты (из справочника), которые есть на маршрутах.
 * @returns {string[]} Id сегментов в порядке проезда.
 */
export function getSegmentsOrderOnRoutes(routeIds: number[], segments: TSegment[]): string[] {
  const ordered: string[] = [];
  const seen = new Set<string>();

  for (const routeId of routeIds) {
    const route = (routes as TRoute[]).find((item) => item.id === routeId);
    // Вхождения сегментов в маршрут отсортированы по километру от старта (from).
    const occurrences = [...(route?.segmentsOnRoute ?? [])].sort(
      (a, b) => (a.from ?? Number.MAX_SAFE_INTEGER) - (b.from ?? Number.MAX_SAFE_INTEGER)
    );

    for (const occurrence of occurrences) {
      const segment = findSegment(segments, occurrence);

      if (!segment || seen.has(segment.id)) {
        continue;
      }

      seen.add(segment.id);
      ordered.push(segment.id);
    }
  }

  return ordered;
}

/**
 * Километры старта сегмента на маршрутах с учётом лидина (подводки к маршруту):
 * по одному значению на каждое вхождение (проезд) — [км проезда 1, км проезда 2, ...].
 * `occurrence.from` в справочнике маршрутов указан от старта самого маршрута,
 * поэтому к нему прибавляется leadInDistance маршрута.
 *
 * @param {number[]} routeIds - Id маршрутов Zwift.
 * @param {TSegment[]} segments - Сегменты (из справочника), которые есть на маршрутах.
 * @returns {Map<string, number[]>} Id сегмента → километры старта по проездам.
 */
export function getSegmentsStartsOnRoutes(
  routeIds: number[],
  segments: TSegment[]
): Map<string, number[]> {
  const result = new Map<string, Set<number>>();

  for (const routeId of routeIds) {
    const route = (routes as TRoute[]).find((item) => item.id === routeId);
    const leadIn = Number(route?.leadInDistance) || 0;
    const occurrences = [...(route?.segmentsOnRoute ?? [])].sort(
      (a, b) => (a.from ?? Number.MAX_SAFE_INTEGER) - (b.from ?? Number.MAX_SAFE_INTEGER)
    );

    for (const occurrence of occurrences) {
      const segment = findSegment(segments, occurrence);

      if (!segment || occurrence.from == null) {
        continue;
      }

      const starts = result.get(segment.id) ?? new Set<number>();
      starts.add(Number((leadIn + occurrence.from).toFixed(3)));
      result.set(segment.id, starts);
    }
  }

  return new Map(
    [...result.entries()].map(([id, starts]) => [id, [...starts].sort((a, b) => a - b)])
  );
}
