import { Link } from 'react-router-dom';
import classnames from 'classnames/bind';

import { secondesToTimeThousandths } from '../../../utils/date-convert';

import styles from '../Table.module.css';

import Thead from './Thead';

const cx = classnames.bind(styles);

/**
 * Таблица лучших результатов по сегментам заезда.
 *
 * @param {Object} props - Пропсы компонента.
 * @param {Array<Object>} props.segments - Сегменты заезда с лучшими результатами.
 * @param {(athleteId: number) => void} props.onRiderClick - Обработчик клика по строке райдера.
 */
export default function TableSegments({ segments, onRiderClick }) {
  // Строки таблицы: лучший результат на каждом круге (или общий лучший, если кругов нет).
  const rows = segments.flatMap((segment) => {
    const laps = (segment.laps ?? []).filter((item) => item.best);

    if (!laps.length) {
      return segment.best
        ? [
            {
              key: `${segment.segmentId}-best`,
              segmentId: segment.segmentId,
              segmentName: segment.segmentName,
              lap: null,
              ...segment.best,
            },
          ]
        : [];
    }

    return laps.map((item) => ({
      key: `${segment.segmentId}-${item.lap}`,
      segmentId: segment.segmentId,
      segmentName: segment.segmentName,
      lap: item.lap,
      ...item.best,
    }));
  });

  return (
    <table className={cx('table')}>
      <caption className={styles.caption}>Лучшие результаты на сегментах заезда</caption>
      <Thead />
      <tbody>
        {rows.map((row) => (
          <tr
            className={styles.hover}
            key={row.key}
            onClick={() => onRiderClick?.(row.athleteId)}
            title="Показать все сегменты райдера"
          >
            <td>{row.segmentName || `Сегмент ${row.segmentId}`}</td>
            <td className={styles.centerTd}>{row.lap ?? '—'}</td>
            <td>{secondesToTimeThousandths(row.elapsedSeconds * 1000)}</td>
            <td>
              <Link
                className={styles.link}
                to={`/profile/${row.athleteId}/results`}
                onClick={(e) => e.stopPropagation()}
              >
                {`${row.firstName ?? ''} ${row.lastName ?? ''}`.trim() ||
                  `ZwiftId ${row.athleteId}`}
              </Link>
            </td>
            <td>{row.avgPower ?? '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
