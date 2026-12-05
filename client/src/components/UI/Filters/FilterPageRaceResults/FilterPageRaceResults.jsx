import { NavLink, useParams } from 'react-router-dom';

import { raceResultsBtn } from '../../../../assets/navigate-buttons';
import { getButtonClasses } from '../../../../utils/buttonClasses';

import styles from '../ButtonForFilter/ButtonForFilter.module.css';

/**
 * Навигация по страницам заезда: результаты, сегменты и сход.
 * У каждой страницы свой URL, активная ссылка определяется по маршруту.
 */
function FilterPageRaceResults() {
  const { eventId } = useParams();

  return (
    <nav>
      {raceResultsBtn.map((pageNested, index) => (
        <NavLink
          key={pageNested.id}
          to={`/race/${pageNested.column}/${eventId}`}
          className={({ isActive }) =>
            getButtonClasses({
              styles,
              index,
              quantityBtn: raceResultsBtn.length,
              isActive,
            })
          }
        >
          {pageNested.name}
        </NavLink>
      ))}
    </nav>
  );
}

export default FilterPageRaceResults;
