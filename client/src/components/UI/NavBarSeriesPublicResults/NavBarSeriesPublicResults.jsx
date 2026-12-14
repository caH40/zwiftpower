import { NavLink, useLocation } from 'react-router-dom';
import cn from 'classnames';

import { addClasses as cns } from '../../../utils/additional-classes';
import { createSeriesResultsButtons } from '../../../assets/series-buttons';
import { getButtonClasses } from '../../../utils/buttonClasses';

import styles from './NavBarSeriesPublicResults.module.css';

/**
 * Кнопки для навигации между результатами Этапов серии и итоговыми таблицами.
 */
export default function NavBarSeriesPublicResults({ urlSlug, orderedStages, addCls }) {
  const buttons = createSeriesResultsButtons(orderedStages);
  const { pathname } = useLocation();

  const resultsBase = `/series/${urlSlug}/results`;
  const isCategoryResults =
    (pathname === resultsBase || pathname.startsWith(`${resultsBase}/`)) &&
    !pathname.startsWith(`${resultsBase}/stage/`);

  return (
    <nav className={cn(styles.wrapper, cns(styles, addCls))}>
      <div className={styles.wrapper__buttons}>
        {buttons.map((buttonLink, index) => (
          <NavLink
            className={({ isActive }) => {
              const stagePath = `${resultsBase}${buttonLink.page}`;
              const isButtonActive =
                buttonLink.page === ''
                  ? isCategoryResults
                  : pathname === stagePath || pathname.startsWith(`${stagePath}/`);

              return getButtonClasses({
                isActive: isButtonActive,
                index,
                styles,
                quantityBtn: buttons.length,
              });
            }}
            to={`/series/${urlSlug}/results${buttonLink.page}`}
            key={buttonLink.id}
            end={true}
          >
            {buttonLink.name}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
