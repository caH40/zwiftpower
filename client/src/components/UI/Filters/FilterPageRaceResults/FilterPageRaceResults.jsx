import { useSelector } from 'react-redux';

import ButtonForFilter from '../ButtonForFilter/ButtonForFilter';
import { setRaceResultsPage } from '../../../../redux/features/filterRaceResultsPageSlice';
import { raceResultsBtn } from '../../../../assets/navigate-buttons';
import { getButtonPositionClassName } from '../../../../utils/buttonClasses';
import { useUserRole } from '../../../../hook/useUserRole';

/**
 * Выбор отображения страницы с результатами Эвента: финишировавших райдеров,
 * сегменты заезда (только для админа) или сошедших райдеров.
 */
function FilterPageRaceResults() {
  const intervalState = useSelector((state) => state.filterRaceResultsPage.value);
  const { isAdmin } = useUserRole();

  // Кнопка сегментов отображается только администратору.
  const buttons = raceResultsBtn.filter(
    (pageNested) => pageNested.column !== 'segments' || isAdmin
  );

  return (
    <nav>
      {buttons.map((pageNested, index) => {
        return (
          <ButtonForFilter
            key={pageNested.id}
            positionClassName={getButtonPositionClassName({
              index,
              quantityBtn: buttons.length,
            })}
            active={intervalState.name === pageNested.name}
            reducer={setRaceResultsPage}
          >
            {pageNested.name}
          </ButtonForFilter>
        );
      })}
    </nav>
  );
}

export default FilterPageRaceResults;
