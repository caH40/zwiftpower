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
const COLUMNS = [
  { name: 'Сегмент' },
  { name: 'Время' },
  { name: 'Мощность' },
  { name: 'Удельная мощность' },
  {
    name: 'Место',
    tooltip: 'Место среди участников своего пола на этом сегменте',
  },
  { name: 'Заезд' },
];

/**
 * Группировка сегментов по мирам с сохранением порядка строк.
 *
 * @param {Array<Object>} segments - Лучшие результаты по сегментам.
 * @returns {Array<{ worldName: string, rows: Array<Object> }>} Группы по мирам.
 */
function groupByWorld(segments) {
  const groups = new Map();

  for (const segment of segments) {
    const worldName = segment.worldName || 'Другие миры';
    const rows = groups.get(worldName) ?? [];

    rows.push(segment);
    groups.set(worldName, rows);
  }

  return [...groups.entries()].map(([worldName, rows]) => ({ worldName, rows }));
}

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
            <th key={column.name}>
              <ColumnName columnName={column.name} tooltip={column.tooltip} />
            </th>
          ))}
        </tr>
      </thead>

      {groupByWorld(segments).map(({ worldName, rows }) => (
        <tbody key={worldName}>
          {/* Строка-разбивка с названием мира (оформление как у интервала лидеров). */}
          <tr>
            <td className={styles.td__interval} colSpan={COLUMNS.length}>
              {worldName}
            </td>
          </tr>

          {rows.map((segment) => (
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
              <td>{segment.place ?? '—'}</td>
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
      ))}
    </table>
  );
}
