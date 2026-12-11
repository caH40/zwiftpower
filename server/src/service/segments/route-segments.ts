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
