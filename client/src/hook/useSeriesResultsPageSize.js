import { useSyncExternalStore } from 'react';

import { lsPrefixSeries } from '../constants/localstorage';

const pageSizeKey = `${lsPrefixSeries}pageSize`;
const defaultPageSize = '20';
const listeners = new Set();
let currentPageSize;
let isInitialized = false;

const getSnapshot = () => {
  if (!isInitialized) {
    currentPageSize = localStorage.getItem(pageSizeKey) || defaultPageSize;
    isInitialized = true;
  }

  return currentPageSize;
};

const subscribe = (listener) => {
  listeners.add(listener);

  return () => listeners.delete(listener);
};

const setPageSize = (value) => {
  currentPageSize = value;
  isInitialized = true;
  localStorage.setItem(pageSizeKey, value);

  for (const listener of listeners) {
    listener();
  }
};

/**
 * Размер страницы таблиц результатов серии, общий для всех страниц серии
 * и сохраняемый в localStorage.
 */
export const useSeriesResultsPageSize = () => {
  const docsOnPage = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  return { docsOnPage, setDocsOnPage: setPageSize };
};
