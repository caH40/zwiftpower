import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { setSeriesFilterCategory } from '../redux/features/seriesFilterCategorySlice';
import {
  getStoredSeriesCategory,
  setStoredSeriesCategory,
} from '../utils/series-category';

/**
 * Синхронизация выбранной категории с localStorage для страниц,
 * где категория не хранится в URL (генеральная классификация Tour/Endurance).
 */
export const useSeriesCategoryPreference = ({ categories, isActive, urlSlug }) => {
  const dispatch = useDispatch();
  const filterCategory = useSelector((state) => state.seriesFilterCategory.value);
  const hydratedUrlSlug = useRef(null);

  useEffect(() => {
    if (!isActive || !categories.length) {
      return;
    }

    if (hydratedUrlSlug.current !== urlSlug) {
      hydratedUrlSlug.current = urlSlug;

      const storedCategory = getStoredSeriesCategory();

      if (
        storedCategory &&
        categories.includes(storedCategory) &&
        storedCategory !== filterCategory.name
      ) {
        dispatch(setSeriesFilterCategory({ name: storedCategory, isActive: true }));
        return;
      }
    }

    setStoredSeriesCategory(filterCategory.name);
  }, [categories, dispatch, filterCategory.name, isActive, urlSlug]);
};
