import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

import ButtonForFilter from '../ButtonForFilter/ButtonForFilter';
import NavBarButtons from '../../NavBarButtons/NavBarButtons';
import { setFilterCategory } from '../../../../redux/features/filterCategorySlice';
import { setSeriesFilterCategory } from '../../../../redux/features/seriesFilterCategorySlice';
import { plusCategories } from '../../../../assets/rule-category';
import { getButtonPositionClassName } from '../../../../utils/buttonClasses';

import styles from './FilterCategory.module.css';
import { getCategoriesSortedDry, sortCategories } from './categoriesSort';

function FilterCategory({
  results,
  categoriesFromFilters,
  showAll = true,
  getCategoryUrl,
  isSeriesCategory = false,
}) {
  const categoryState = useSelector((state) =>
    isSeriesCategory
      ? state.seriesFilterCategory.value
      : state.filterCategory.value
  );
  const categoryReducer = isSeriesCategory
    ? setSeriesFilterCategory
    : setFilterCategory;
  const navigate = useNavigate();
  const dispatch = useDispatch();

  // Категории всего протокола приходят с сервера; если их нет — берём со страницы.
  const categories = categoriesFromFilters?.length
    ? [
        ...sortCategories(categoriesFromFilters.filter((category) => category !== 'All')),
        ...(showAll ? ['All'] : []),
      ]
    : getCategoriesSortedDry({
        results,
        getCategory: (r) => r.subgroupLabel,
        needAbsolute: showAll,
      });
  const quantityCategories = categories.length;

  // Выбор категории в выпадающем списке на узких экранах.
  const handleSelect = (category) => {
    if (getCategoryUrl) {
      navigate(getCategoryUrl(category));
      return;
    }

    dispatch(categoryReducer({ name: category, isActive: true }));
  };

  return (
    <div className={styles.box}>
      <div className={styles.buttons}>
        {categories.map((category, index) => (
          <ButtonForFilter
            key={category}
            positionClassName={getButtonPositionClassName({
              index,
              quantityBtn: quantityCategories,
            })}
            active={categoryState.name === category}
            reducer={categoryReducer}
            getClick={
              getCategoryUrl
                ? () => navigate(getCategoryUrl(category))
                : undefined
            }
            label={plusCategories[category] ?? category}
          >
            {category}
          </ButtonForFilter>
        ))}
      </div>

      {/* На узких экранах кнопки категорий заменяются выпадающим списком */}
      <div className={styles.selectNav}>
        <NavBarButtons
          items={categories.map((category) => ({
            id: category,
            name: plusCategories[category] ?? category,
          }))}
          activeId={categoryState.name}
          onSelect={handleSelect}
          ariaLabel="Группа"
          selectButtonClassName={styles.selectButton}
          selectBoxClassName={styles.selectBox}
          fitLongestItem
        />
      </div>
    </div>
  );
}

export default FilterCategory;
