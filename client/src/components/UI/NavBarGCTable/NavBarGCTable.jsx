import FilterCategory from '../Filters/FilterCategory/FilterCategory';

import styles from './NavBarGCTable.module.css';

function NavBarGCTable({ results, categoriesButton, showAll = true, getCategoryUrl }) {
  return (
    <div className={styles.box}>
      <FilterCategory
        results={results}
        categoriesFromFilters={categoriesButton}
        showAll={showAll}
        getCategoryUrl={getCategoryUrl}
      />
    </div>
  );
}

export default NavBarGCTable;
