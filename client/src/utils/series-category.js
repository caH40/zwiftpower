import { lsPrefixSeries } from '../constants/localstorage';

const seriesCategoryKey = `${lsPrefixSeries}category`;

/**
 * Сохранённая категория результатов серии.
 * @returns {string | null} Категория из localStorage или null.
 */
export const getStoredSeriesCategory = () => localStorage.getItem(seriesCategoryKey);

/**
 * Сохранение выбранной категории результатов серии.
 * @param {string} category - Выбранная категория.
 */
export const setStoredSeriesCategory = (category) => {
  if (category) {
    localStorage.setItem(seriesCategoryKey, category);
  }
};
