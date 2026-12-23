/**
 * Подсказка для очков, исключённых из личной генеральной классификации.
 */
export const excludedFromGCTooltip =
  'Личные очки не учитываются в генеральной классификации.';

/**
 * Сумма личных очков этапа, которые исключены из генеральной классификации.
 * @param {Array<{excludedFromGC?: boolean, finishPoints?: number}>} races - Заезды этапа.
 * @returns {number} Сумма исключённых очков.
 */
export const getExcludedStagePoints = (races = []) =>
  races.reduce(
    (sum, race) => sum + (race.excludedFromGC ? Number(race.finishPoints) || 0 : 0),
    0
  );

/**
 * Заезд этапа, в котором райдер заработал очки указанного вида.
 * @param {Array<Object>} races - Заезды этапа.
 * @param {boolean} excluded - true — исключённые из ГК очки, false — учитываемые.
 * @returns {Object|null} Заезд или null.
 */
export const getStageRaceWithPoints = (races = [], excluded = false) =>
  (races ?? []).find(
    (race) =>
      Boolean(race.excludedFromGC) === excluded &&
      (Number(race.finishPoints) || 0) > 0
  ) ?? null;

/**
 * Ссылка на результаты этапа в категории и заезде, где были заработаны очки.
 * @param {Object} params - Параметры ссылки.
 * @param {string} params.urlSlug - Url-сегмент серии.
 * @param {number} params.stageOrder - Номер этапа.
 * @param {Object|null} params.race - Заезд райдера, если известен.
 * @param {string} params.fallbackCategory - Категория, если у заезда она не указана.
 * @returns {string} Адрес страницы результатов этапа.
 */
export const getStageResultsLink = ({
  urlSlug,
  stageOrder,
  race = null,
  fallbackCategory = '',
}) => {
  const category = race?.category || fallbackCategory;
  const categoryPath = category ? `/${encodeURIComponent(category)}` : '';
  const raceQuery =
    race?.eventId == null
      ? ''
      : `?race=${encodeURIComponent(String(race.eventId))}`;

  return `/series/${urlSlug}/results/stage/${stageOrder}${categoryPath}${raceQuery}`;
};
