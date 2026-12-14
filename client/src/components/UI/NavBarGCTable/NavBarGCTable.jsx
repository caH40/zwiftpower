import FilterCategory from '../Filters/FilterCategory/FilterCategory';

import styles from './NavBarGCTable.module.css';

function NavBarGCTable({ results, categoriesButton, showAll = true }) {
  return (
    <div className={styles.box}>
      <FilterCategory
        results={results}
        categoriesFromFilters={categoriesButton}
        showAll={showAll}
      />
    </div>
  );
}

export default NavBarGCTable;
