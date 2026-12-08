import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import classnames from 'classnames/bind';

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

/**
 * Таблица лучших результатов райдеров на сегменте (текущая страница результатов).
 *
 * @param {Object} props - Пропсы компонента.
 * @param {Array<Object>} props.results - Результаты райдеров на текущей странице.
 * @param {string} [props.caption] - Подпись таблицы.
 */
export default function TableSegmentResults({ results, caption }) {
  // zwiftId авторизованного райдера для подсвечивания его результата.
  const { zwiftId } = useSelector((state) => state.checkAuth.value.user);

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
        {results.map((result) => (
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
      </tbody>
    </table>
  );
}
