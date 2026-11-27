// Разбор ссылки на источник розыгрыша: заезд, этап серии или генеральная классификация.

const raceResultsPattern = /^\/race\/results\/(\d+)\/?$/;
const stageResultsPattern = /^\/series\/([^/]+)\/results\/stage\/(\d+)\/?$/;
const gcResultsPattern = /^\/series\/([^/]+)\/results\/?$/;

/**
 * Разбирает ссылку на страницу протокола и возвращает данные источника.
 *
 * @param {string} link - Ссылка на заезд, этап серии или генеральную классификацию.
 * @returns {Object|null} Данные источника либо null, если ссылка не распознана.
 */
export const parsePrizeSourceLink = (link) => {
  if (!link) {
    return null;
  }

  const trimmed = link.trim();

  let pathname;
  try {
    pathname = trimmed.startsWith('http') ? new URL(trimmed).pathname : trimmed;
  } catch {
    return null;
  }

  const raceMatch = pathname.match(raceResultsPattern);
  if (raceMatch) {
    const [, eventId] = raceMatch;

    return {
      type: 'event',
      typeLabel: 'Заезд',
      id: eventId,
      name: `Заезд ${eventId}`,
      seriesName: '—',
      stage: '—',
      general: '—',
    };
  }

  const stageMatch = pathname.match(stageResultsPattern);
  if (stageMatch) {
    const [, seriesUrlSlug, stageOrder] = stageMatch;

    return {
      type: 'stage',
      typeLabel: 'Этап',
      id: `${seriesUrlSlug} / этап ${stageOrder}`,
      name: `${seriesUrlSlug} — этап ${stageOrder}`,
      seriesName: seriesUrlSlug,
      stage: stageOrder,
      general: '—',
    };
  }

  const gcMatch = pathname.match(gcResultsPattern);
  if (gcMatch) {
    const [, seriesUrlSlug] = gcMatch;

    return {
      type: 'gc',
      typeLabel: 'Генеральная классификация',
      id: seriesUrlSlug,
      name: `${seriesUrlSlug} — генеральная классификация`,
      seriesName: seriesUrlSlug,
      stage: '—',
      general: 'Генеральная классификация',
    };
  }

  return null;
};
