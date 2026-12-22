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
