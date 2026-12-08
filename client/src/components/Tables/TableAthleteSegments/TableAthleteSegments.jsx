import { Link } from 'react-router-dom';
import classnames from 'classnames/bind';

import ColumnName from '../Th/ColumnName';
import FinishTime from '../../FinishTime/FinishTime';
import HighlightValueMax from '../Td/HighlightValueMax';
import { secondesToTimeThousandths } from '../../../utils/date-convert';
import { getTimerLocal } from '../../../utils/date-local';

import styles from '../Table.module.css';

import ownStyles from './TableAthleteSegments.module.css';

const cx = classnames.bind(styles);

// Столбцы таблицы лучших результатов райдера на сегментах.
const COLUMNS = ['Сегмент', 'Время', 'Мощность', 'Удельная мощность', 'Круг', 'Заезд'];

/**
 * Таблица лучших результатов райдера на сегментах (страница «Сегменты» в профиле).
 *
 * @param {Object} props - Пропсы компонента.
 * @param {Array<Object>} props.segments - Лучшие результаты по сегментам.
 */
export default function TableAthleteSegments({ segments }) {
  return (
    <table className={cx('table')}>
      <thead>
        <tr>
          {COLUMNS.map((column) => (
            <th key={column}>
              <ColumnName columnName={column} />
            </th>
          ))}
        </tr>
      </thead>

      <tbody>
        {segments.map((segment) => (
          <tr className={styles.hover} key={segment.segmentId}>
            <td>
              <Link
                className={styles.link}
                to={`/race/statistics/segments/${segment.segmentId}`}
                title="Открыть страницу сегмента со всеми результатами"
              >
                {segment.segmentName || `Сегмент ${segment.segmentId}`}
              </Link>
            </td>
            <td>
              <FinishTime time={secondesToTimeThousandths(segment.elapsedSeconds * 1000)} />
            </td>
            <td>
              {segment.avgPower != null ? (
                <HighlightValueMax valueCPRounded={segment.avgPower} dimensionValue={'вт'} />
              ) : (
                '—'
              )}
            </td>
            <td>
              {segment.wattsPerKg != null ? (
                <HighlightValueMax
                  valueCPRounded={segment.wattsPerKg}
                  dimensionValue={'вт/кг'}
                />
              ) : (
                '—'
              )}
            </td>
            <td>{segment.lap}</td>
            <td>
              <Link className={styles.link} to={`/race/results/${segment.eventId}`}>
                <span className={ownStyles.event__full}>
                  {`${segment.eventName || `Заезд ${segment.eventId}`}${
                    segment.eventStart ? ` · ${getTimerLocal(segment.eventStart, 'DDMMYY')}` : ''
                  }`}
                </span>
                <span className={ownStyles.event__mobile}>Открыть</span>
              </Link>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
