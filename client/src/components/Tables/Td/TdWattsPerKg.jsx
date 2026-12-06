import { roundValue } from '../../../utils/round';
import { POWER_SOURCE_COLORS, POWER_SOURCE_TITLES } from '../../../utils/power-source';
import IconPower from '../../icons/IconPower';

import HighlightValueMax from './HighlightValueMax';
import styles from './Td.module.css';

/**
 * Ячейка удельной мощности за гонку с иконкой источника данных
 * (FIT-файл — тёмно-синяя, протокол Zwift — светло-зелёная).
 *
 * @param {Object} props - Пропсы компонента.
 * @param {string} props.valueAddition - Значение с добавкой (например, максимальное).
 * @param {'fit' | 'protocol' | null} [props.powerSource] - Источник данных о мощности.
 */
function TdWattsPerKg({ valueAddition, powerSource }) {
  const valueRounded = roundValue(valueAddition, 'hundred');

  return (
    <td>
      <div className={styles.powerCell}>
        <HighlightValueMax valueCPRounded={valueRounded} dimensionValue={'вт/кг'} />

        {powerSource && (
          <IconPower
            squareSize={21}
            color={POWER_SOURCE_COLORS[powerSource]}
            tooltip={POWER_SOURCE_TITLES[powerSource]}
          />
        )}
      </div>
    </td>
  );
}

export default TdWattsPerKg;
