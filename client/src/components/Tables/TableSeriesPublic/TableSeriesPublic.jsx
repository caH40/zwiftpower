import { Link } from 'react-router-dom';

import { seriesTypes } from '../../../assets/options';
import { getTimerLocal } from '../../../utils/date-local';
import TdImage from '../Td/TdImage/TdImage';

import styles from '../Table.module.css';

import tableStyles from './TableSeriesPublic.module.css';

import Thead from './Thead';

/**
 * Название типа серии по значению из БД.
 * @param {string} type - Тип серии.
 * @returns {string} Название типа серии.
 */
const getSeriesTypeName = (type) =>
  seriesTypes.find((seriesType) => seriesType.value === type)?.name || type || '—';

/**
 * Таблица серий заездов на странице «Серии и Туры заездов» (вариант отображения «Таблица»).
 *
 * @param {Object} props - Пропсы.
 * @param {Array<Object>} props.series - Список серий.
 * @param {string} [props.title] - Подпись (название) таблицы.
 */
export default function TableSeriesPublic({ series = [], title }) {
  const dateNow = Date.now();

  return (
    <table className={styles.table}>
      <caption className={styles.caption}>{title}</caption>
      <Thead />
      <tbody>
        {series.map(
          ({ _id, name, type, urlSlug, posterUrls, organizer, dateStart, dateEnd }, index) => {
            // Завершённые серии открываются на результатах, остальные — на расписании (как в карточке).
            const page = new Date(dateEnd).getTime() < dateNow ? 'results' : 'schedule';

            return (
              <tr className={styles.hover} key={_id}>
                <td>{index + 1}</td>
                <td>
                  <Link
                    className={tableStyles.series}
                    to={`/series/${urlSlug?.toLowerCase()}/${page}`}
                  >
                    <TdImage
                      url={posterUrls?.small || posterUrls?.original}
                      width={100}
                      height={56}
                    />
                    <span className={tableStyles.name}>{name}</span>
                  </Link>
                </td>
                <td>{getSeriesTypeName(type)}</td>
                <td className={tableStyles.hideOnMobile}>{organizer?.name || '—'}</td>
                <td className={tableStyles.hideOnMobile}>
                  {getTimerLocal(dateStart, 'DDMMYY')}
                </td>
                <td className={tableStyles.hideOnMobile}>{getTimerLocal(dateEnd, 'DDMMYY')}</td>
              </tr>
            );
          }
        )}
      </tbody>
    </table>
  );
}
