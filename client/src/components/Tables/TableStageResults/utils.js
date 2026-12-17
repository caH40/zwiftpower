import { createCategoryCaption } from '../../../utils/category-caption';
import { getTimerLocal } from '../../../utils/date-local';

/**
 * Формирование строки заголовка таблицы для результатов этапа серии заездов.
 * @param {object} params - Входящие параметры.
 * @param {string} params.name - Название этапа.
 * @param {string} params.stageOrder - Номер этапа.
 * @param {string} params.eventStart - Время старта основного (первого) заезда этапа серии в формате toISOString.
 */
export const getSeriesCaption = ({ stageName, stageOrder, stageStart, categoryLabel }) => {
  const eventStartStr = getTimerLocal(stageStart, 'DDMMYYHm');
  const stageTitle = stageName || `№${stageOrder}`;

  return `Результаты Этапа ${stageTitle}${
    categoryLabel ? '. ' + createCategoryCaption(categoryLabel) : '.'
  } Дата старта: ${eventStartStr}.`;
};
