import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import classnames from 'classnames/bind';

import { useSortSignedRiders } from '../../../hook/useSortSignedRiders';
import { tdHeight, tdLinkZP } from '../utils/td';
import { getAgeCategory } from '../../../utils/age';
import CategoryBox from '../../CategoryBox/CategoryBox';
import useLeader from '../../../hook/useLeaders';
import TdRider from '../Td/TdRider';
import TdCpWatts from '../Td/TdCpWatts';
import TdWeight from '../Td/TdWeight';
import CategoryRSBox from '../../CategoryRSBox/CategoryRSBox';
import TeamLogoBox from '../../TeamLogoBox/TeamLogoBox';

import styles from '../Table.module.css';

import Thead from './Thead';

const cx = classnames.bind(styles);

function TableSignedRiders({
  riders = [],
  event,
  page = 1,
  docsOnPage = null,
  onFilteredCount,
}) {
  const [getLeaders, getSweepers] = useLeader(event);
  const columnsVisibility = useSelector((state) => state.columnsSignedRiders.value);
  const { zwiftId } = useSelector((state) => state.checkAuth.value.user);

  const visibleColumns = new Set(
    columnsVisibility.flatMap((group) =>
      group.columns.filter((column) => column.isVisible).map((column) => column.key)
    )
  );
  const isColumnVisible = (key) => visibleColumns.has(key);
  const cpColumns = columnsVisibility.find((group) => group.id === 'cp')?.columns || [];

  // Сортировка и фильтрация таблицы.
  const ridersSortedAndFiltered = useSortSignedRiders(riders);
  const filteredCount = ridersSortedAndFiltered.length;

  useEffect(() => {
    onFilteredCount?.(filteredCount);
  }, [filteredCount, onFilteredCount]);

  const isPaginated = docsOnPage !== null && docsOnPage !== undefined;
  const limit = Number(docsOnPage) || 20;
  const startIndex = isPaginated ? (page - 1) * limit : 0;
  const paginatedRiders = isPaginated
    ? ridersSortedAndFiltered.slice(startIndex, startIndex + limit)
    : ridersSortedAndFiltered;

  // id ячеек столбца на который наведен курсор мышки.
  const [columnActive, setColumnActive] = useState(false);

  return (
    <table className={cx('table')}>
      <Thead columnsCP={cpColumns} />
      <tbody>
        {paginatedRiders.map((rider, index) => (
          <tr className={cx('hover', { current: zwiftId === rider.id })} key={rider._id}>
            <td>{startIndex + index + 1}</td>
            {isColumnVisible('category') && (
              <td>
                <CategoryBox showLabel={true} label={rider.subgroupLabel} circle={true} />
              </td>
            )}
            <TdRider
              profile={{ ...rider, gender: rider.male ? 'MALE' : 'FEMALE' }}
              profileId={rider.id}
              getLeaders={getLeaders}
              getSweepers={getSweepers}
            />

            {/* Принадлежность к команде */}
            {isColumnVisible('team') && (
              <td>
                {rider.team && (
                  <TeamLogoBox
                    team={rider.team}
                    background={rider.team.appearance?.badgeBackground}
                    color={rider.team.appearance?.badgeTextColor}
                  />
                )}
              </td>
            )}

            {isColumnVisible('racingScore') && (
              <td>
                <CategoryRSBox racingScore={rider.racingScore || 0} zwiftId={rider.id} />
              </td>
            )}

            {/* столбцы с CriticalPower */}
            {cpColumns.map((column, indexColumnCP) => {
              const id = `TdCpWatts-${indexColumnCP}`;

              if (column.isVisible) {
                return (
                  <TdCpWatts
                    cpBestEfforts={rider.cpBestEfforts}
                    interval={column.interval}
                    key={column.key}
                    id={id}
                    onMouseEnter={() => setColumnActive(id)}
                    onMouseLeave={() => setColumnActive(null)}
                    hoverEnabled={columnActive === id}
                  />
                );
              }
              return null;
            })}
            {isColumnVisible('weight') && (
              <TdWeight weight={rider.weight} zwiftId={rider.id} />
            )}
            {isColumnVisible('height') && <td>{tdHeight(rider.height / 10)}</td>}
            {isColumnVisible('age') && <td>{getAgeCategory(rider.age)}</td>}
            {isColumnVisible('zpLink') && (
              <td className={cx('link')}>{tdLinkZP(rider.id)}</td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default TableSignedRiders;
