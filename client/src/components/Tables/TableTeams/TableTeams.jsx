import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import SimpleLogo from '../../SimpleLogo/SimpleLogo';

import styles from '../Table.module.css';

import tableStyles from './TableTeams.module.css';

import Thead from './Thead';

/**
 * Таблица команд в Звифте с сортировкой по названию.
 * Сортировка выполняется на клиенте: список команд небольшой и загружается целиком.
 *
 * @param {Object} props - Пропсы.
 * @param {Array<Object>} props.teams - Список команд.
 */
export default function TableTeams({ teams = [] }) {
  const [isRaising, setIsRaising] = useState(true);

  const getSort = () => setIsRaising((prev) => !prev);

  const sortedTeams = useMemo(
    () =>
      [...teams].sort((a, b) => {
        const result = (a.name || '').localeCompare(b.name || '', undefined, {
          sensitivity: 'base',
        });

        return isRaising ? result : -result;
      }),
    [teams, isRaising]
  );

  return (
    <table className={styles.table}>
      <caption className={styles.hidden}>Команды</caption>
      <Thead isRaising={isRaising} getSort={getSort} />
      <tbody>
        {sortedTeams.map(
          ({ _id, name, shortName, urlSlug, logoUrls, description, totalMembers }, index) => (
            <tr className={styles.hover} key={_id}>
              <td>{index + 1}</td>
              <td>
                <Link className={tableStyles.team} to={`/teams/${urlSlug}/members`}>
                  <SimpleLogo name={name} sources={logoUrls} squareSize={28} />
                  <span>{name}</span>
                </Link>
              </td>
              <td>{shortName}</td>
              <td>{totalMembers}</td>
              <td
                className={`${tableStyles.description} ${tableStyles.hideOnMobile}`}
                title={description || undefined}
              >
                {description || '—'}
              </td>
            </tr>
          )
        )}
      </tbody>
    </table>
  );
}
