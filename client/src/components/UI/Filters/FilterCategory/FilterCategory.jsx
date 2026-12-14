import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

import ButtonForFilter from '../ButtonForFilter/ButtonForFilter';
import { setFilterCategory } from '../../../../redux/features/filterCategorySlice';
import { plusCategories } from '../../../../assets/rule-category';
import { getButtonPositionClassName } from '../../../../utils/buttonClasses';

import styles from './FilterCategory.module.css';
import { getCategoriesSortedDry, sortCategories } from './categoriesSort';

function FilterCategory({
  results,
  categoriesFromFilters,
  showAll = true,
  getCategoryUrl,
}) {
  const categoryState = useSelector((state) => state.filterCategory.value);
  const navigate = useNavigate();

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

  return (
    <div className={styles.box}>
      {categories.map((category, index) => (
        <ButtonForFilter
          key={category}
          positionClassName={getButtonPositionClassName({
            index,
            quantityBtn: quantityCategories,
          })}
          active={categoryState.name === category}
          reducer={setFilterCategory}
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
  );
}

export default FilterCategory;
