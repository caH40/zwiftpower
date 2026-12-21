/**
 * Названия этапов серии по номеру этапа (label из настроек этапа).
 * @param {Array<{order: number, name?: string}>} stages - Этапы серии.
 * @returns {Record<number, string>} Словарь «номер этапа → название» (только для этапов с названием).
 */
export const getStageLabels = (stages = []) =>
  stages.reduce((labels, stage) => {
    const label = stage.name?.trim();

    if (label && !labels[stage.order]) {
      labels[stage.order] = label;
    }

    return labels;
  }, {});

/**
 * Номера этапов, результаты которых учитываются в генеральной классификации.
 * @param {Array<{order: number, includeResults?: boolean}>} stages - Этапы серии.
 * @returns {number[]} Номера этапов, включённых в генеральную классификацию.
 */
export const getGCStageOrders = (stages = []) => [
  ...new Set(
    stages
      .filter((stage) => stage.includeResults)
      .map((stage) => stage.order)
  ),
].sort((a, b) => a - b);
