import FilterColumn from '../Filters/FilterColumn/FilterColumn';
import FilterWatts from '../Filters/FilterWatts/FilterWatts';
import PaginationSelect from '../PaginationSelect/PaginationSelect';
import { records } from '../../../assets/constants';

import styles from './NavBarSignedRiders.module.css';

/**
 * Фильтры отображения таблицы с зарегистрированными райдерами в Эвенте
 */
function NavBarSignedRiders({ docsOnPage, setDocsOnPage, setPage }) {
  return (
    <div className={styles.box}>
      <FilterWatts />
      <FilterColumn config="signedRiders" />
      <PaginationSelect
        docsOnPage={docsOnPage}
        setDocsOnPage={setDocsOnPage}
        records={records}
        setPage={setPage}
      />
    </div>
  );
}

export default NavBarSignedRiders;
