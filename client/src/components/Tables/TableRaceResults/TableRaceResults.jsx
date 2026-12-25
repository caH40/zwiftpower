import { Link } from 'react-router-dom';
import { Suspense, lazy, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import classnames from 'classnames/bind';

import { useShowIndex } from '../../../hook/useShowIndex';
import { useSortResults } from '../../../hook/useSortResults';
import { getAgeCategory } from '../../../utils/age';
import { tdHeartRate, tdHeight, tdTime, tdWatts } from '../utils/td';
import IconEdit from '../../icons/IconEdit';
import IconComparisonRow from '../../icons/IconComparisonRow';
import useLeader from '../../../hook/useLeaders';
import CategoryRSBox from '../../CategoryRSBox/CategoryRSBox';
import TdCpWatts from '../Td/TdCpWatts';
import CategoryBox from '../../CategoryBox/CategoryBox';
import TdRider from '../Td/TdRider';
import TdGap from '../Td/TdGap';
import TdWattsPerKg from '../Td/TdWattsPerKg';
import TdRank from '../Td/TdRank';
import TdDifferent from '../Td/TdDifferent';
import TdSpeed from '../Td/TdSpeed';
import NPandVIBox from '../../NPandVIBox/NPandVIBox';
import TdWeight from '../Td/TdWeight';
import TeamLogoBox from '../../TeamLogoBox/TeamLogoBox';
import { getCpBestEfforts, getPowerSource } from '../../../utils/power-source';
import ButtonForFilter from '../../UI/Filters/ButtonForFilter/ButtonForFilter';
import { getButtonPositionClassName } from '../../../utils/buttonClasses';

import styles from '../Table.module.css';

import Thead from './Thead';
import { getCaption } from './utils';
import tableStyles from './TableRaceResults.module.css';

const cx = classnames.bind(styles);

// График с Chart.js загружается отдельным чанком только после первого выбора райдера.
const RaceResultsPowerComparison = lazy(() =>
  import('../../Charts/RaceResultsPowerComparison/RaceResultsPowerComparison')
);

function TableRaceResults({ results, event, selectionKey, onComparisonChange }) {
  const { role } = useSelector((state) => state.checkAuth.value.user);
  const isAdmin = ['admin'].includes(role);
  // показывать сквозную нумерацию в таблице
  const [showIndex, setShowIndex] = useState(false);

  // id ячеек столбца на который наведен курсор мышки.
  const [columnActive, setColumnActive] = useState(false);
  // Выбранные строки и режим сравнения сохраняются при переходе между страницами
  // таблицы, но сбрасываются при смене заезда, категории или количества строк.
  const [selectedResults, setSelectedResults] = useState(() => new Map());
  const [isComparing, setIsComparing] = useState(false);

  const columnsVisibility = useSelector((state) => state.columnsRaceResults.value);
  const powerSource = useSelector((state) => state.filterPowerSource.value);
  const { zwiftId } = useSelector((state) => state.checkAuth.value.user);

  const visibleColumns = new Set(
    columnsVisibility.flatMap((group) =>
      group.columns.filter((column) => column.isVisible).map((column) => column.key)
    )
  );
  const isColumnVisible = (key) => visibleColumns.has(key);
  const cpColumns = columnsVisibility.find((group) => group.id === 'cp')?.columns || [];

  const [getLeaders, getSweepers] = useLeader(event);

  useShowIndex(setShowIndex, event.typeRaceCustom);

  useEffect(() => {
    setSelectedResults(new Map());
    setIsComparing(false);
  }, [selectionKey]);

  useEffect(() => {
    onComparisonChange?.(isComparing);
  }, [isComparing, onComparisonChange]);

  const toggleResult = (result) => {
    const resultKey = String(result.profileId);
    const nextSelectedResults = new Map(selectedResults);

    if (nextSelectedResults.has(resultKey)) {
      nextSelectedResults.delete(resultKey);
    } else {
      nextSelectedResults.set(resultKey, result);
    }

    setSelectedResults(nextSelectedResults);

    if (isComparing && nextSelectedResults.size === 0) {
      setIsComparing(false);
    }
  };

  const clearSelection = () => {
    setSelectedResults(new Map());
    setIsComparing(false);
  };

  // В режиме сравнения таблица показывает только выбранных райдеров, в том числе
  // выбранных на других страницах протокола.
  const sourceResults = isComparing ? [...selectedResults.values()] : results;

  // Сортировка и фильтрация таблицы в зависимости от включенных фильтров.
  const resultSortedAndFiltered = useSortResults(sourceResults, event.typeRaceCustom);

  return (
    <>
      {!!selectedResults.size && (
        <Suspense fallback={null}>
          <RaceResultsPowerComparison selectedResults={selectedResults} eventId={event.id} />
        </Suspense>
      )}

      {!!selectedResults.size && (
        <div
          className={tableStyles.toggleBar}
          role="group"
          aria-label="Отображение выбранных райдеров"
        >
          <ButtonForFilter
            positionClassName={getButtonPositionClassName({ index: 0, quantityBtn: 3 })}
            active={!isComparing}
            getClick={() => setIsComparing(false)}
          >
            Все
          </ButtonForFilter>
          <ButtonForFilter
            positionClassName={getButtonPositionClassName({ index: 1, quantityBtn: 3 })}
            active={isComparing}
            getClick={() => setIsComparing(true)}
          >
            Отмеченные
          </ButtonForFilter>
          <ButtonForFilter
            positionClassName={getButtonPositionClassName({ index: 2, quantityBtn: 3 })}
            getClick={clearSelection}
          >
            Сброс
          </ButtonForFilter>
        </div>
      )}

      <div className={tableStyles.tableWrap}>
      <table className={cx('table')}>
      <caption className={cx('caption', 'hidden')}>{getCaption(event)}</caption>
      <Thead columnsCP={cpColumns} showIndex={showIndex} isAdmin={isAdmin} />

      <tbody>
        {resultSortedAndFiltered?.map((result, index) => {
          const profile = result.profileData;
          const isDsq = result.isDisqualification;
          const resultKey = String(result.profileId);
          const isSelected = selectedResults.has(resultKey);
          // CP и источник мощности, выбранные переключателем «фит / протокол».
          const cpBestEfforts = getCpBestEfforts(result, powerSource);
          const powerSourceCurrent = getPowerSource(result, powerSource);

          return (
            <tr
              className={cx('hover', { current: zwiftId === result.profileId })}
              key={result._id}
            >
              {showIndex && <td className={cx('centerTd')}>{index + 1}</td>}

              <td className={styles.centerTd}>
                <TdRank
                  value={result.rankEvent}
                  disqualification={isDsq ? { label: result.disqualification } : null}
                />
              </td>

              {isColumnVisible('category') && (
                <td>
                  <CategoryBox showLabel={true} label={result.subgroupLabel} circle={true} />
                </td>
              )}

              <TdRider
                profile={profile}
                profileId={result.profileId}
                getLeaders={getLeaders}
                getSweepers={getSweepers}
              />

              {/* Принадлежность к команде */}
              {isColumnVisible('team') && (
                <td>
                  {profile.team && (
                    <TeamLogoBox
                      team={profile.team}
                      background={profile.team?.appearance?.badgeBackground}
                      color={profile.team?.appearance?.badgeTextColor}
                    />
                  )}
                </td>
              )}

              <td>{tdTime(result.activityData.durationInMilliseconds.addition)}</td>
              {isColumnVisible('gapLeader') && <TdGap gap={result.gap} dsq={isDsq} />}
              {isColumnVisible('gapPrev') && <TdGap gap={result.gapPrev} dsq={isDsq} />}
              {isColumnVisible('speed') && <TdSpeed speed={result.speed} />}

              {isColumnVisible('wattsPerKg') && (
                <TdWattsPerKg
                  valueAddition={result.wattsPerKg.addition}
                  powerSource={powerSourceCurrent}
                />
              )}

              {isColumnVisible('avgPower') && (
                <td>{tdWatts(result.sensorData.avgWatts.addition)}</td>
              )}
              {isColumnVisible('normalizedPower') && (
                <td>
                  <NPandVIBox
                    variabilityIndex={result.variabilityIndex}
                    normalizedPower={result.normalizedPower}
                  />
                </td>
              )}

              {cpColumns.map((column, indexColumnCP) => {
                const id = `TdCpWatts-${indexColumnCP}`;

                if (column.isVisible) {
                  return (
                    <TdCpWatts
                      cpBestEfforts={cpBestEfforts}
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

              {isColumnVisible('racingScore') && (
                <td>
                  <CategoryRSBox
                    racingScore={result.profileData.racingScore || 0}
                    zwiftId={result.profileId}
                  />
                </td>
              )}

              {isColumnVisible('heartRate') && (
                <td>{tdHeartRate(result.sensorData.heartRateData.avgHeartRate.addition)}</td>
              )}
              {isColumnVisible('weight') && (
                <TdWeight weight={profile.weightInGrams.addition} zwiftId={result.profileId} />
              )}
              {isColumnVisible('height') && (
                <td>{tdHeight(profile.heightInCentimeters.addition)}</td>
              )}
              {isColumnVisible('age') && <td>{getAgeCategory(profile.age)}</td>}

              {/* zpruPoints */}
              {isColumnVisible('zpruPoints') && (
                <td>{result.points?.zpruFinishPoints || null}</td>
              )}

              {isColumnVisible('different') && (
                <TdDifferent isPairedSteeringDevice={result.sensorData.pairedSteeringDevice} />
              )}

              {isColumnVisible('comparison') && (
                <td className={tableStyles.compareCell}>
                  <IconComparisonRow
                    isActive={isSelected}
                    getClick={() => toggleResult(result)}
                    ariaLabel={`${isSelected ? 'Убрать' : 'Добавить'} райдера ${
                      profile.firstName ?? ''
                    } ${profile.lastName ?? ''} ${isSelected ? 'из сравнения' : 'для сравнения'}`}
                  />
                </td>
              )}

              {/* Модерация данных райдера */}
              {isAdmin && (
                <td>
                  <Link to={`/admin/riders/${result.profileId}/main`}>
                    <IconEdit squareSize={20} />
                  </Link>
                </td>
              )}
            </tr>
          );
        })}
      </tbody>
      </table>
      </div>
    </>
  );
}

export default TableRaceResults;
