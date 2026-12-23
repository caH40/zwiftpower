import { plusCategories } from '../assets/rule-category';

/**
 * Подсказка для очков, исключённых из личной генеральной классификации.
 */
export const excludedFromGCTooltip =
  'Очки не учитываются в ГК: этап пройден до смены категории.';

/**
 * Подсказка для очков, исключённых из ГК из-за перевода в другую категорию.
 * @param {Object} params - Параметры подсказки.
 * @param {string|null} [params.previousCategory] - Прежняя категория райдера.
 * @param {string|null} [params.currentCategory] - Категория после перевода.
 * @returns {string} Текст подсказки.
 */
export const getExcludedFromGCTooltip = ({
  previousCategory = null,
  currentCategory = null,
} = {}) => {
  const previous = plusCategories[previousCategory] ?? previousCategory;
  const current = plusCategories[currentCategory] ?? currentCategory;

  if (previous && current && previous !== current) {
    return `Очки не учитываются в ГК из-за перевода из ${previous} в ${current}.`;
  }

  return excludedFromGCTooltip;
};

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
