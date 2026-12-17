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
