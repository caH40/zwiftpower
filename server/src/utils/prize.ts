// Разбор ссылки на источник розыгрыша: заезд, этап серии или генеральная классификация.

import { TPrizeSourceType } from '../types/prize.types.js';

export type TPrizeSourceLinkParsed = {
  type: TPrizeSourceType;
  eventId: number | null; // Zwift event id.
  seriesUrlSlug: string | null;
  stageOrder: number | null;
};

const raceResultsPattern = /^\/race\/results\/(\d+)\/?$/;
const raceSchedulePattern = /^\/race\/schedule\/(\d+)\/?$/;
const stageResultsPattern = /^\/series\/([^/]+)\/results\/stage\/(\d+)\/?$/;
const gcResultsPattern = /^\/series\/([^/]+)\/results\/?$/;

/**
 * Приводит ссылку к пути: поддерживает абсолютный URL, путь и адрес без схемы
 * (например, `zwiftpower.ru/race/results/1`).
 *
 * @param link - Ссылка на страницу протокола.
 * @returns Путь страницы либо null, если ссылку не удалось разобрать.
 */
const getPathname = (link: string): string | null => {
  const trimmed = link.trim();

  if (!trimmed) {
    return null;
  }

  try {
    if (/^https?:\/\//i.test(trimmed)) {
      return new URL(trimmed).pathname;
    }

    if (trimmed.startsWith('/')) {
      return trimmed;
    }

    return new URL(`http://${trimmed}`).pathname;
  } catch {
    return null;
  }
};

/**
 * Разбирает ссылку на страницу протокола (абсолютный URL или путь).
 *
 * @param link - Ссылка на заезд, этап серии или генеральную классификацию.
 * @returns Параметры источника либо null, если ссылка не распознана.
 */
export const parsePrizeSourceLink = (link: string): TPrizeSourceLinkParsed | null => {
  const pathname = getPathname(link);

  if (!pathname) {
    return null;
  }

  const raceMatch = pathname.match(raceResultsPattern) || pathname.match(raceSchedulePattern);
  if (raceMatch) {
    return {
      type: 'event',
      eventId: Number(raceMatch[1]),
      seriesUrlSlug: null,
      stageOrder: null,
    };
  }

  const stageMatch = pathname.match(stageResultsPattern);
  if (stageMatch) {
    return {
      type: 'stage',
      eventId: null,
      seriesUrlSlug: stageMatch[1],
      stageOrder: Number(stageMatch[2]),
    };
  }

  const gcMatch = pathname.match(gcResultsPattern);
  if (gcMatch) {
    return {
      type: 'gc',
      eventId: null,
      seriesUrlSlug: gcMatch[1],
      stageOrder: null,
    };
  }

  return null;
};
