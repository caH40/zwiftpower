import { NavLink, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';

import { raceResultsBtn } from '../../../../assets/navigate-buttons';
import { getButtonClasses } from '../../../../utils/buttonClasses';

import styles from '../ButtonForFilter/ButtonForFilter.module.css';

/**
 * Навигация по страницам заезда: результаты, сегменты и сход.
 * У каждой страницы свой URL, активная ссылка определяется по маршруту.
 * Кнопка «Сход» показывается только если в заезде есть сошедшие райдеры.
 */
function FilterPageRaceResults() {
  const { eventId } = useParams();
  const { resultsPrepared = [], dnfTotal = 0 } = useSelector(
    (state) => state.fetchEventResult
  );

  // Количество сошедших приходит с сервера вместе со страницей результатов.
  const hasDnf = dnfTotal > 0 || resultsPrepared.some((result) => result.disqualification === 'DNF');
  const pages = raceResultsBtn.filter((page) => page.column !== 'dnf' || hasDnf);

  return (
    <nav>
      {pages.map((pageNested, index) => (
        <NavLink
          key={pageNested.id}
          to={`/race/${pageNested.column}/${eventId}`}
          className={({ isActive }) =>
            getButtonClasses({
              styles,
              index,
              quantityBtn: pages.length,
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
