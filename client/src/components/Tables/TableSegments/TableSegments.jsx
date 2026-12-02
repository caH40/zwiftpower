import { useState } from 'react';
import { Link } from 'react-router-dom';
import classnames from 'classnames/bind';

import IconOpenClose from '../../icons/IconOpenClose';
import FinishTime from '../../FinishTime/FinishTime';
import HighlightValueMax from '../Td/HighlightValueMax';
import { secondesToTimeThousandths } from '../../../utils/date-convert';

import styles from '../Table.module.css';

import Thead from './Thead';

import ownStyles from './TableSegments.module.css';

const cx = classnames.bind(styles);

// Количество результатов, отображаемых до раскрытия таблицы.
const VISIBLE_RESULTS_COUNT = 10;

/**
 * Таблица лучших результатов райдеров на одном сегменте заезда.
 *
 * @param {Object} props - Пропсы компонента.
 * @param {Object} props.segment - Сегмент заезда с лучшими результатами райдеров.
 * @param {(athleteId: number) => void} props.onRiderClick - Обработчик клика по строке райдера.
 */
export default function TableSegments({ segment, onRiderClick }) {
  // Раскрыта ли скрытая часть таблицы.
  const [isOpened, setIsOpened] = useState(false);

  const results = segment.results ?? [];
  const hasHiddenResults = results.length > VISIBLE_RESULTS_COUNT;
  const visibleResults = isOpened ? results : results.slice(0, VISIBLE_RESULTS_COUNT);

  return (
    <table className={cx('table', ownStyles.tableLeft)}>
      <caption className={styles.caption}>
        {segment.segmentName || `Сегмент ${segment.segmentId}`}
      </caption>
      <Thead />
      <tbody>
        {visibleResults.map((result, index) => (
          <tr
            className={styles.hover}
            key={result.athleteId}
            onClick={() => onRiderClick?.(result.athleteId)}
            title="Показать все сегменты райдера"
          >
            <td className={styles.centerTd}>{index + 1}</td>
            <td>
              <FinishTime time={secondesToTimeThousandths(result.elapsedSeconds * 1000)} />
            </td>
            <td>
              <Link
                className={styles.link}
                to={`/profile/${result.athleteId}/results`}
                onClick={(e) => e.stopPropagation()}
              >
                {`${result.firstName ?? ''} ${result.lastName ?? ''}`.trim() ||
                  `ZwiftId ${result.athleteId}`}
              </Link>
            </td>
            <td>
              {result.avgPower != null ? (
                <HighlightValueMax valueCPRounded={result.avgPower} dimensionValue={'вт'} />
              ) : (
                '—'
              )}
            </td>
            <td>
              {result.wattsPerKg != null ? (
                <HighlightValueMax
                  valueCPRounded={result.wattsPerKg}
                  dimensionValue={'вт/кг'}
                />
              ) : (
                '—'
              )}
            </td>
            <td className={styles.centerTd}>{result.attempt}</td>
          </tr>
        ))}

        {hasHiddenResults && (
          <tr>
            <td className={ownStyles.expand} colSpan={6}>
              <div
                className={ownStyles.expand__icon}
                onClick={() => setIsOpened((prev) => !prev)}
                title={
                  isOpened ? 'Скрыть остальные результаты' : 'Показать остальные результаты'
                }
              >
                <IconOpenClose isOpened={isOpened} />
              </div>
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
