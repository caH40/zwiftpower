// Разбор ссылки на источник розыгрыша: заезд, этап серии или генеральная классификация.

const raceResultsPattern = /^\/race\/results\/(\d+)\/?$/;
const raceSchedulePattern = /^\/race\/schedule\/(\d+)\/?$/;
const stageResultsPattern = /^\/series\/([^/]+)\/results\/stage\/(\d+)\/?$/;
const gcResultsPattern = /^\/series\/([^/]+)\/results\/?$/;

/**
 * Приводит ссылку к пути: поддерживает абсолютный URL, путь и адрес без схемы.
 *
 * @param {string} link - Ссылка на страницу протокола.
 * @returns {string|null} Путь страницы либо null, если ссылку не удалось разобрать.
 */
const getPathname = (link) => {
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
 * Разбирает ссылку на страницу протокола и возвращает данные источника.
 *
 * @param {string} link - Ссылка на заезд, этап серии или генеральную классификацию.
 * @returns {Object|null} Данные источника либо null, если ссылка не распознана.
 */
export const parsePrizeSourceLink = (link) => {
  const pathname = getPathname(link);

  if (!pathname) {
    return null;
  }

  const raceMatch = pathname.match(raceResultsPattern) || pathname.match(raceSchedulePattern);
  if (raceMatch) {
    const [, eventId] = raceMatch;

    return {
      type: 'event',
      typeLabel: 'Заезд',
      eventId: Number(eventId),
      seriesUrlSlug: null,
      stageOrder: null,
    };
  }

  const stageMatch = pathname.match(stageResultsPattern);
  if (stageMatch) {
    const [, seriesUrlSlug, stageOrder] = stageMatch;

    return {
      type: 'stage',
      typeLabel: 'Этап',
      eventId: null,
      seriesUrlSlug,
      stageOrder: Number(stageOrder),
    };
  }

  const gcMatch = pathname.match(gcResultsPattern);
  if (gcMatch) {
    const [, seriesUrlSlug] = gcMatch;

    return {
      type: 'gc',
      typeLabel: 'Генеральная классификация',
      eventId: null,
      seriesUrlSlug,
      stageOrder: null,
    };
  }

  return null;
};
