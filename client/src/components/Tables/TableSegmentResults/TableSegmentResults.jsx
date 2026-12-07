import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import classnames from 'classnames/bind';

import IconOpenClose from '../../icons/IconOpenClose';
import FinishTime from '../../FinishTime/FinishTime';
import HighlightValueMax from '../Td/HighlightValueMax';
import TdRider from '../Td/TdRider';
import ColumnName from '../Th/ColumnName';
import { secondesToTimeThousandths } from '../../../utils/date-convert';
import { getTimerLocal } from '../../../utils/date-local';

import styles from '../Table.module.css';

import ownStyles from './TableSegmentResults.module.css';

const cx = classnames.bind(styles);

// Столбцы таблицы результатов на сегменте.
const COLUMNS = ['Место', 'Время', 'Райдер', 'Мощность', 'Удельная мощность', 'Круг', 'Заезд'];
// Количество результатов, отображаемых до раскрытия таблицы.
const VISIBLE_RESULTS_COUNT = 10;

/**
 * Таблица лучших результатов райдеров на сегменте (с раскрытием остальных строк).
 *
 * @param {Object} props - Пропсы компонента.
 * @param {Array<Object>} props.results - Результаты райдеров.
 * @param {string} [props.caption] - Подпись таблицы.
 */
export default function TableSegmentResults({ results, caption }) {
  // Раскрыта ли скрытая часть таблицы.
  const [isOpened, setIsOpened] = useState(false);

  // zwiftId авторизованного райдера для подсвечивания его результата.
  const { zwiftId } = useSelector((state) => state.checkAuth.value.user);

  const hasHiddenResults = results.length > VISIBLE_RESULTS_COUNT;
  const visibleResults = isOpened ? results : results.slice(0, VISIBLE_RESULTS_COUNT);

  return (
    <table className={cx('table')}>
      {caption && <caption className={styles.caption}>{caption}</caption>}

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
        {visibleResults.map((result) => (
          <tr
            className={cx('hover', { current: zwiftId === result.athleteId })}
            key={result.athleteId}
          >
            <td>{result.place}</td>
            <td>
              <FinishTime time={secondesToTimeThousandths(result.elapsedSeconds * 1000)} />
            </td>
            <TdRider
              profile={{
                firstName: result.profile?.firstName ?? result.firstName ?? '—',
                lastName: result.profile?.lastName ?? result.lastName ?? '',
                imageSrc: result.profile?.imageSrc ?? null,
                countryAlpha3: result.profile?.countryAlpha3 ?? null,
                gender: result.profile?.gender ?? null,
              }}
              profileId={result.athleteId}
            />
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
            <td>{result.lap}</td>
            <td>
              <Link className={styles.link} to={`/race/results/${result.eventId}`}>
                <span className={ownStyles.event__full}>
                  {`${result.eventName || `Заезд ${result.eventId}`}${
                    result.eventStart ? ` · ${getTimerLocal(result.eventStart, 'DDMMYY')}` : ''
                  }`}
                </span>
                <span className={ownStyles.event__mobile}>Открыть</span>
              </Link>
            </td>
          </tr>
        ))}

        {hasHiddenResults && (
          <tr>
            <td className={ownStyles.expand} colSpan={COLUMNS.length}>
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
