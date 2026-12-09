import { useSelector } from 'react-redux';

import ButtonForFilter from '../ButtonForFilter/ButtonForFilter';
import { setWattsCategory } from '../../../../redux/features/filterWattsSlice';
import { setPowerSource } from '../../../../redux/features/filterPowerSourceSlice';
import { getButtonPositionClassName } from '../../../../utils/buttonClasses';
import { powerSourceButtons, wattsButtons } from '../../../../assets/filters';

import styles from './FilterWatts.module.css';

/**
 * Фильтры отображения мощности: вт/кг или ватты и, при необходимости,
 * источник данных о мощности (FIT-файл или протокол Zwift).
 * @param {Object} props
 * @param {boolean} [props.showPowerSource] показывать переключатель источника мощности
 */
function FilterWatts({ showPowerSource = false }) {
  const wattsState = useSelector((state) => state.filterWatts.value);
  const powerSource = useSelector((state) => state.filterPowerSource.value);

  return (
    <div className={styles.box}>
      {/* Переключение отображения мощности: вт/кг или ватты */}
      <div className={styles.group}>
        {wattsButtons.map((wattsButton, index) => (
          <ButtonForFilter
            key={wattsButton.name}
            positionClassName={getButtonPositionClassName({
              index,
              quantityBtn: wattsButtons.length,
            })}
            active={wattsState.name === wattsButton.name}
            reducer={setWattsCategory}
          >
            {wattsButton.name}
          </ButtonForFilter>
        ))}
      </div>

      {/* Источник данных о мощности: FIT-файл или протокол Zwift.
          Показывается только на странице результатов заезда. */}
      {showPowerSource && (
        <div className={styles.group}>
          {powerSourceButtons.map((powerSourceButton, index) => (
            <ButtonForFilter
              key={powerSourceButton.source}
              positionClassName={getButtonPositionClassName({
                index,
                quantityBtn: powerSourceButtons.length,
              })}
              active={powerSource === powerSourceButton.source}
              reducer={setPowerSource}
            >
              {powerSourceButton.name}
            </ButtonForFilter>
          ))}
        </div>
      )}
    </div>
  );
}

export default FilterWatts;
