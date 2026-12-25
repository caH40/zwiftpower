import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import cn from 'classnames';
import { useSelector } from 'react-redux';

import { addClasses as cns } from '../../../utils/additional-classes';
import { createSeriesResultsButtons } from '../../../assets/series-buttons';
import { getButtonClasses } from '../../../utils/buttonClasses';
import { getStoredSeriesCategory } from '../../../utils/series-category';
import NavBarButtons from '../NavBarButtons/NavBarButtons';

import styles from './NavBarSeriesPublicResults.module.css';

/**
 * Кнопки для навигации между результатами Этапов серии и итоговыми таблицами.
 */
export default function NavBarSeriesPublicResults({
  urlSlug,
  orderedStages,
  stageLabels = {},
  addCls,
  showSummary = true,
}) {
  const allButtons = createSeriesResultsButtons(orderedStages, stageLabels);
  const buttons = showSummary
    ? allButtons
    : allButtons.filter((buttonLink) => buttonLink.page !== '');
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const filterCategory = useSelector((state) => state.seriesFilterCategory.value);
  const resultsBase = `/series/${urlSlug}/results`;
  const storedCategory = getStoredSeriesCategory();
  const category =
    filterCategory.isActive && filterCategory.name !== 'All'
      ? filterCategory.name
      : storedCategory || filterCategory.name;
  const categorySuffix = category ? `/${encodeURIComponent(category)}` : '';
  const isStageResults = pathname.startsWith(`${resultsBase}/stage/`);

  if (!buttons.length || !isStageResults) {
    return null;
  }

  const isCategoryResults =
    (pathname === resultsBase || pathname.startsWith(`${resultsBase}/`)) &&
    !pathname.startsWith(`${resultsBase}/stage/`);

  // Активная кнопка для выпадающего списка на узких экранах.
  const activeButton =
    buttons.find((buttonLink) => {
      const stagePath = `${resultsBase}${buttonLink.page}`;

      return buttonLink.page === ''
        ? isCategoryResults
        : pathname === stagePath || pathname.startsWith(`${stagePath}/`);
    }) ?? buttons[0];

  // Переход по выбранному в выпадающем списке пункту.
  const handleSelect = (id) => {
    const buttonLink = buttons.find((button) => button.id === id);

    if (buttonLink) {
      navigate(`${resultsBase}${buttonLink.page}${categorySuffix}`);
    }
  };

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
            to={`/series/${urlSlug}/results${buttonLink.page}${categorySuffix}`}
            key={buttonLink.id}
            end={true}
          >
            {buttonLink.name}
          </NavLink>
        ))}
      </div>

      {/* На узких экранах кнопки заменяются выпадающим списком */}
      <div className={styles.selectNav}>
        <NavBarButtons
          items={buttons.map(({ id, name }) => ({ id, name }))}
          activeId={activeButton.id}
          onSelect={handleSelect}
          ariaLabel="Результаты серии"
          selectButtonClassName={styles.selectButton}
          selectBoxClassName={styles.selectBox}
          fitLongestItem
        />
      </div>
    </nav>
  );
}
