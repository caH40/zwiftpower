// Разбор ссылки на источник розыгрыша: заезд, этап серии или генеральная классификация.

import { TPrizeSourceType } from '../types/prize.types.js';

export type TPrizeSourceLinkParsed = {
  type: TPrizeSourceType;
  eventId: number | null; // Zwift event id.
  seriesUrlSlug: string | null;
  stageOrder: number | null;
};

const raceResultsPattern = /^\/race\/results\/(\d+)\/?$/;
const stageResultsPattern = /^\/series\/([^/]+)\/results\/stage\/(\d+)\/?$/;
const gcResultsPattern = /^\/series\/([^/]+)\/results\/?$/;

/**
 * Разбирает ссылку на страницу протокола (абсолютный URL или путь).
 *
 * @param link - Ссылка на заезд, этап серии или генеральную классификацию.
 * @returns Параметры источника либо null, если ссылка не распознана.
 */
export const parsePrizeSourceLink = (link: string): TPrizeSourceLinkParsed | null => {
  if (!link) {
    return null;
  }

  const trimmed = link.trim();

  let pathname: string;
  try {
    pathname = trimmed.startsWith('http') ? new URL(trimmed).pathname : trimmed;
  } catch {
    return null;
  }

  const raceMatch = pathname.match(raceResultsPattern);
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
