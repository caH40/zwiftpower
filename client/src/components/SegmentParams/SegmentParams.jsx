import cn from 'classnames';

import IconRaceType from '../icons/IconRaceType';
import IconParamsDistance from '../icons/Params/IconParamsDistance';
import IconParamsAscent from '../icons/Params/IconParamsAscent';
import IconParamsIncline from '../icons/Params/IconParamsIncline';
import { formatDistance, formatElevation, formatIncline } from '../../utils/segment';

import styles from './SegmentParams.module.css';

// Подписи типов сегментов.
const SEGMENT_TYPE_LABELS = {
  sprint: 'Спринт',
  climb: 'Подъём',
  lap: 'Круг',
  segment: 'Сегмент',
};

/**
 * Строка параметров сегмента: тип, дистанция, набор высоты и средний уклон.
 * Параметры без значения не показываются.
 *
 * @param {Object} props - Пропсы компонента.
 * @param {Object|null} props.params - Параметры сегмента из справочника.
 * @param {number} [props.iconSize] - Размер иконок, px.
 * @param {string} [props.className] - Дополнительный класс обёртки.
 */
export default function SegmentParams({ params, iconSize = 18, className }) {
  const items = [
    {
      id: 'type',
      Icon: IconRaceType,
      label: 'Тип',
      value: params?.type ? SEGMENT_TYPE_LABELS[params.type] ?? 'Сегмент' : null,
    },
    {
      id: 'distance',
      Icon: IconParamsDistance,
      label: 'Дистанция',
      value: formatDistance(params?.distanceInKilometers),
    },
    {
      id: 'elevation',
      Icon: IconParamsAscent,
      label: 'Набор высоты',
      value: formatElevation(params?.elevationGainInMeters),
    },
    {
      id: 'incline',
      Icon: IconParamsIncline,
      label: 'Средний уклон',
      value: formatIncline(params?.avgInclineInPercent),
    },
  ].filter((item) => item.value != null);

  if (!items.length) {
    return null;
  }

  return (
    <div className={cn(styles.stats, className)}>
      {items.map(({ id, Icon, label, value }) => (
        <div className={styles.stat} key={id}>
          <Icon squareSize={iconSize} />
          <span className={styles.statLabel}>{label}</span>
          <span className={styles.statValue}>{value}</span>
        </div>
      ))}
    </div>
  );
}
