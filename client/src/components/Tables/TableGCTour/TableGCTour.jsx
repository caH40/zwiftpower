import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import classnames from 'classnames/bind';

import { secondesToTimeThousandths } from '../../../utils/date-convert';
import { useFilterGC } from '../../../hook/useSortResults';
import { createCategoryCaption } from '../../../utils/category-caption';
import TdGap from '../Td/TdGap';
import CategoryBox from '../../CategoryBox/CategoryBox';
import TdRider from '../Td/TdRider';
import Rank from '../../Rank/Rank';
import FinishTime from '../../FinishTime/FinishTime';
import TeamLogoBox from '../../TeamLogoBox/TeamLogoBox';
import MyTooltip from '../../../HOC/MyTooltip';
import {
  getExcludedStagePoints,
  getExcludedFromGCTooltip,
  getStageRaceWithPoints,
  getStageResultsLink,
} from '../../../utils/series-points';

import styles from '../Table.module.css';

import Thead from './Thead';

const cx = classnames.bind(styles);

/**
 * Очки всегда отображаются числом; при отсутствии результата этапа — 0.
 */
const toPoints = (value) => Number(value) || 0;

function TableGCTour({
  results,
  isSeriesCreator,
  orderedStages,
  page = 1,
  docsOnPage = null,
  onFilteredCount,
  isPoints = false,
  startedStages = [],
  stageLabels = {},
  urlSlug,
}) {
  const columnsCP = useSelector((state) => state.columnsCP.value);
  const { zwiftId } = useSelector((state) => state.checkAuth.value.user);
  const filterCategory = useSelector((state) => state.seriesFilterCategory.value);
  const startedStagesSet = new Set(startedStages);
  const displayedStageOrders = new Set(orderedStages);

  // Сортировка и фильтрация таблицы в зависимости от включенных фильтров.
  const filteredResult = useFilterGC(results);

  useEffect(() => {
    onFilteredCount?.(filteredResult.length);
  }, [filteredResult.length, onFilteredCount]);

  const isPaginated = docsOnPage !== null && docsOnPage !== undefined;
  const limit = Number(docsOnPage) || 20;
  const startIndex = (page - 1) * limit;
  const paginatedResult = isPaginated
    ? filteredResult.slice(startIndex, startIndex + limit)
    : filteredResult;

  const allCategories = filterCategory.name === 'All';

  return (
    <table className={cx('table')}>
      <caption className={cx('caption')}>
        Генеральная классификация. {createCategoryCaption(filterCategory.name)}
      </caption>
      <Thead
        stages={orderedStages.map((s) => ({ stageOrder: s, name: stageLabels[s] }))}
        columnsCP={columnsCP}
        isAdmin={isSeriesCreator}
        isPoints={isPoints}
      />

      <tbody>
        {paginatedResult.map((result) => {
          // Объект с гэпами до лидера и до предыдущего райдера.
          const gaps = allCategories
            ? result.gapsInCategories.absolute
            : result.gapsInCategories.category;

          const { profileData } = result;

          return (
            <tr
              className={cx('hover', { current: zwiftId === result.profileId })}
              key={result._id}
            >
              <td className={styles.centerTd}>
                <Rank
                  value={allCategories ? result.rank?.absolute : result.rank?.category}
                  disqualification={result.disqualification}
                />
              </td>

              <td>
                <CategoryBox showLabel={true} label={result.finalCategory} circle={true} />
              </td>

              {profileData ? (
                <TdRider profile={profileData} profileId={result.profileId} />
              ) : (
                <span>Нет данных</span>
              )}

              {/* Принадлежность к команде */}
              <td>
                {profileData.team && (
                  <TeamLogoBox
                    team={profileData.team}
                    background={profileData.team?.appearance?.badgeBackground}
                    color={profileData.team?.appearance?.badgeTextColor}
                  />
                )}
              </td>

              {isPoints ? (
                <td className={cx('column--points')}>
                  {toPoints(result.totalFinishPoints)}
                </td>
              ) : (
                <>
                  <td>
                    <FinishTime
                      time={secondesToTimeThousandths(result.totalTimeInMilliseconds)}
                    />
                  </td>

                  <TdGap gap={gaps?.toLeader} dsq={result.disqualification} />

                  <TdGap gap={gaps?.toPrev} dsq={result.disqualification} />
                </>
              )}

              {/* Столбцы с результатами этапов */}
              {result.stages
                .filter((stage) => displayedStageOrders.has(stage.stageOrder))
                .map((stage, index) => {
                  const isStageStarted = startedStagesSet.has(stage.stageOrder);
                  const stagePoints = toPoints(stage.finishPoints);
                  const excludedPoints = getExcludedStagePoints(stage.races);
                  const fallbackCategory = stage.category || filterCategory.name;
                  const includedRace = getStageRaceWithPoints(stage.races, false);
                  const excludedRace = getStageRaceWithPoints(stage.races, true);
                  const excludedTooltip = getExcludedFromGCTooltip({
                    previousCategory: excludedRace?.category || stage.category,
                    currentCategory: result.finalCategory,
                    reason: excludedRace?.excludedFromGCReason,
                  });
                  const includedLink = getStageResultsLink({
                    urlSlug,
                    stageOrder: stage.stageOrder,
                    race: includedRace,
                    fallbackCategory,
                  });
                  const excludedLink = getStageResultsLink({
                    urlSlug,
                    stageOrder: stage.stageOrder,
                    race: excludedRace,
                    fallbackCategory,
                  });
                  // Определение ранка на этапе (1, 2, 3) или null если вне топ-3
                  const top3RankRace = [1, 2, 3].includes(stage.raceRank?.category)
                    ? stage.raceRank?.category
                    : null;
                  const racesTitle =
                    stage.races?.length > 1
                      ? stage.races
                          .map(
                            (race, raceIndex) =>
                              `Заезд ${raceIndex + 1}: ${toPoints(race.finishPoints)} очк.`
                          )
                          .join('\n')
                      : undefined;

                  return (
                    <td
                      key={stage.stageOrder}
                      className={cx({
                        'column--striped': index % 2 === 0,
                      })}
                    >
                      {isPoints ? (
                        isStageStarted ? (
                          <span className={styles.pointsCell}>
                            {stagePoints > 0 || excludedPoints === 0 ? (
                              <Link
                                className={cx('link')}
                                title={racesTitle}
                                to={includedLink}
                              >
                                {stagePoints}
                              </Link>
                            ) : null}
                            {excludedPoints > 0 ? (
                              <MyTooltip tooltip={excludedTooltip}>
                                <Link
                                  className={cx('link', styles.pointsExcluded)}
                                  title={racesTitle}
                                  to={excludedLink}
                                >
                                  {excludedPoints}
                                </Link>
                              </MyTooltip>
                            ) : null}
                          </span>
                        ) : (
                          ''
                        )
                      ) : (
                        <Link
                          className={cx('link', 'timeWithRank')}
                          title={racesTitle}
                          to={getStageResultsLink({
                            urlSlug,
                            stageOrder: stage.stageOrder,
                            fallbackCategory: filterCategory.name,
                          })}
                        >
                          <>
                            <FinishTime
                              time={secondesToTimeThousandths(stage.durationInMilliseconds)}
                              dsq={stage.disqualification}
                              hideMs={true}
                            />

                            {allCategories ? null : (
                              <Rank
                                value={top3RankRace}
                                squareSize={16}
                                tooltip={`Занятое место на этапе: ${top3RankRace}`}
                              />
                            )}
                          </>
                        </Link>
                      )}
                    </td>
                  );
                })}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export default TableGCTour;
