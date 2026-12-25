import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import classnames from 'classnames/bind';

import { useSortStageResults } from '../../../hook/useSortResults';
import { getAgeCategory } from '../../../utils/age';
import { tdHeartRate, tdHeight, tdWatts } from '../utils/td';
import { useFinishTime } from '../../../hook/useFinishTime';
import FinishTime from '../../FinishTime/FinishTime';
import StageResultMenu from '../../StageResultMenu/StageResultMenu';
import CategoryBox from '../../CategoryBox/CategoryBox';
import TdRider from '../Td/TdRider';
import TdGap from '../Td/TdGap';
import TdWattsPerKg from '../Td/TdWattsPerKg';
import TdRank from '../Td/TdRank';
import ShowColumn from '../../../utils/table';
import TdCpWattsNew from '../Td/TdCpWattsNew';
import TdWeight from '../Td/TdWeight';
import CategoryChangeBox from '../../CategoryChangeBox/CategoryChangeBox';
import TeamLogoBox from '../../TeamLogoBox/TeamLogoBox';
import TimeLimitBox from '../../TimeLimitBox/TimeLimitBox';
import IconAddByModerator from '../../icons/IconAddByModerator';
import IconTimePenalty from '../../icons/IconTimePenalty';
import IconFinishTimeCorrection from '../../icons/IconFinishTimeCorrection';
import IconCategoryMismatch from '../../icons/IconCategoryMismatch';
import IconQuestion from '../../icons/IconQuestion';
import { timePenaltyDescription } from '../../../utils/timePenalty';
import { finishTimeCorrectionDescription } from '../../../utils/finishTimeCorrection';
import { getCategoryMismatch } from '../../../utils/categoryMismatch';
import { getExcludedFromGCTooltip } from '../../../utils/series-points';
import MyTooltip from '../../../HOC/MyTooltip';

import styles from '../Table.module.css';

import Thead from './Thead';
import { getSeriesCaption } from './utils';
import { raceResultsColumnsCP } from './column-titles';

const cx = classnames.bind(styles);

function TableStageResults({
  results,
  isSeriesCreator,
  isAdmin,
  hiddenColumns,
  stageOrder,
  stageName,
  stageStart,
  seriesCategories,
  urlSlug,
  finishTimeLimitOnStage,
  checkCategoryInName = true,
  seriesId,
  page = 1,
  docsOnPage = null,
  onFilteredCount,
}) {
  // id ячеек столбца на который наведен курсор мышки.
  const [columnActive, setColumnActive] = useState(false);

  const columnsCP = useSelector((state) => state.columnsCP.value);
  const { zwiftId } = useSelector((state) => state.checkAuth.value.user);
  const filterCategory = useSelector((state) => state.seriesFilterCategory.value);

  // Сортировка и фильтрация таблицы в зависимости от включенных фильтров.
  const resultSortedAndFiltered = useSortStageResults(results, 'classicGroup');
  const resultWithFinishTime = useFinishTime(resultSortedAndFiltered);

  useEffect(() => {
    onFilteredCount?.(resultWithFinishTime.length);
  }, [resultWithFinishTime.length, onFilteredCount]);

  const isPaginated = docsOnPage !== null && docsOnPage !== undefined;
  const limit = Number(docsOnPage) || 20;
  const startIndex = (page - 1) * limit;
  const paginatedResults = isPaginated
    ? resultWithFinishTime.slice(startIndex, startIndex + limit)
    : resultWithFinishTime;

  return (
    <table className={cx('table')}>
      <caption className={cx('caption')}>
        {getSeriesCaption({
          stageName,
          stageOrder,
          stageStart,
          categoryLabel: filterCategory.name,
        })}
      </caption>
      <Thead
        hiddenColumns={hiddenColumns}
        columnsCP={columnsCP}
        isSeriesCreator={isSeriesCreator}
        isAdmin={isAdmin}
      />

      <tbody>
        {paginatedResults.map(
          ({ category, categoryInRace, modifiedCategory, ...result }) => {
            const profile = result.profileData;
            const categoryMismatch = checkCategoryInName
              ? getCategoryMismatch({
                  firstName: profile.firstName,
                  lastName: profile.lastName,
                  category,
                  categoryInRace,
                })
              : null;

            const isAbsolute = filterCategory.name === 'All';
            const hasPreviousStageCategory =
              modifiedCategory?.previousCategory !== undefined;
            const previousCategory = modifiedCategory?.previousCategory;
            const hasCategoryChange =
              hasPreviousStageCategory && previousCategory !== category;

            return (
              <tr
                className={cx('hover', { current: zwiftId === result.profileId })}
                key={result._id}
              >
                {/* Столбец с названием Место */}
                <ShowColumn columnName={'Место'} hiddenColumns={hiddenColumns}>
                  <td className={styles.centerTd}>
                    <div className={styles.rankWithAdditionIcon}>
                      <TdRank
                        value={isAbsolute ? result.rank.absolute : result.rank.category}
                        disqualification={result.disqualification}
                      />

                      {/* Отображение иконки лимита при не попадании результата в лимит времени */}
                      {result.finishTimeLimit?.isOutside ? (
                        <TimeLimitBox
                          finishTimeLimit={result.finishTimeLimit}
                          finishTimeLimitOnStage={finishTimeLimitOnStage}
                        />
                      ) : null}
                    </div>
                  </td>
                </ShowColumn>

                <td>
                  <CategoryBox showLabel={true} label={category} circle={true} />
                </td>

                <TdRider profile={profile} profileId={result.profileId} />

                {/* Принадлежность к команде */}
                <td>
                  {profile.team && (
                    <TeamLogoBox
                      team={profile.team}
                      background={profile.team?.appearance?.badgeBackground}
                      color={profile.team?.appearance?.badgeTextColor}
                    />
                  )}
                </td>

                {/* Личные очки за этап согласно таблице очков серии */}
                <td className={cx('column--points')}>
                  {result.points?.personalPoints === undefined ||
                  result.points?.personalPoints === null ? (
                    '—'
                  ) : result.excludedFromGC ? (
                    <MyTooltip
                      tooltip={getExcludedFromGCTooltip({
                        previousCategory: category,
                        currentCategory: modifiedCategory?.value,
                      })}
                    >
                      <span className={styles.pointsExcluded}>
                        {result.points.personalPoints}
                      </span>
                    </MyTooltip>
                  ) : (
                    result.points.personalPoints
                  )}
                </td>

                {/* Столбец с названием Место */}
                <ShowColumn columnName={'Место'} hiddenColumns={hiddenColumns}></ShowColumn>

                <td>
                  <FinishTime time={result.finalDurationInMilliseconds} />
                </td>

                {/* Столбец с названием Отставание от лидера */}
                <ShowColumn columnName={'Отставание от лидера'} hiddenColumns={hiddenColumns}>
                  <TdGap
                    gap={
                      isAbsolute
                        ? result.gapsInCategories.absolute?.toLeader
                        : result.gapsInCategories.category?.toLeader
                    }
                    dsq={!!result.disqualification}
                  />
                </ShowColumn>

                {/* Столбец с названием Отставание от райдера впереди */}
                <ShowColumn
                  columnName={'Отставание от райдера впереди'}
                  hiddenColumns={hiddenColumns}
                >
                  <TdGap
                    gap={
                      isAbsolute
                        ? result.gapsInCategories.absolute?.toPrev
                        : result.gapsInCategories.category?.toPrev
                    }
                    dsq={!!result.disqualification}
                  />
                </ShowColumn>

                <TdWattsPerKg valueAddition={result.wattsPerKg} />
                <td>{tdWatts(result.sensorData.avgWatts)}</td>

                {/* Колонки с Critical POwer */}
                {raceResultsColumnsCP.map((column, indexColumnCP) => {
                  const id = `TdCpWatts-${indexColumnCP}`;

                  return (
                    <TdCpWattsNew
                      cpBestEfforts={result.cpBestEfforts}
                      interval={column.interval}
                      key={column.id}
                      id={id}
                      onMouseEnter={() => setColumnActive(id)}
                      onMouseLeave={() => setColumnActive(null)}
                      hoverEnabled={columnActive === id}
                    />
                  );
                })}

                <td>{tdHeartRate(result.sensorData.heartRateData.avgHeartRate)}</td>
                <TdWeight weight={profile.weightInGrams} zwiftId={result.profileId} />
                <td>{tdHeight(profile.heightInCentimeters)}</td>
                <td>{getAgeCategory(profile.age)}</td>

                {/* zpruPoints */}
                <td>{result.points?.zpruFinishPoints || null}</td>

                {/* Столбец Разное */}
                <td className={styles.onlyContent}>
                  <div className={styles.othersContainer}>
                    {/* Изменение категории райдера */}
                    {hasCategoryChange ? (
                      <CategoryChangeBox
                        PreviousStageCategory={
                          <CategoryBox
                            showLabel={true}
                            label={previousCategory}
                            circle={true}
                            small={true}
                            tooltipPrefix="Прошлый этап"
                          />
                        }
                        Category={
                          <CategoryBox
                            showLabel={true}
                            label={category}
                            circle={true}
                            small={true}
                            tooltipPrefix="Установленная категория"
                          />
                        }
                        modifiedCategory={modifiedCategory}
                        small={true}
                      />
                    ) : null}

                    {/* Результат добавлен модератором */}
                    {result.addedByModerator ? (
                      <IconAddByModerator
                        squareSize={18}
                        tooltip="Результат добавлен модератором"
                      />
                    ) : null}

                    {/* Пенальти по времени Time Penalty */}
                    {result.timePenalty ? (
                      <IconTimePenalty
                        squareSize={18}
                        tooltip={timePenaltyDescription(result.timePenalty)}
                      />
                    ) : null}

                    {result.finishTimeCorrection ? (
                      <IconFinishTimeCorrection
                        squareSize={18}
                        tooltip={finishTimeCorrectionDescription(result.finishTimeCorrection)}
                      />
                    ) : null}

                    {categoryMismatch?.kind === 'missing' ? (
                      <IconCategoryMismatch
                        category="?"
                        squareSize={18}
                        tooltip={`Категория не указана в имени. Категория заезда: ${categoryMismatch.group}.`}
                      />
                    ) : null}

                    {categoryMismatch?.kind === 'mismatch' ? (
                      <IconCategoryMismatch
                        category={categoryMismatch.marker}
                        squareSize={18}
                        tooltip={`Несовпадение категории: в имени ${categoryMismatch.marker}, категория заезда ${categoryMismatch.group}.`}
                      />
                    ) : null}

                    {categoryMismatch?.kind === 'movedAfterRace' ? (
                      <IconQuestion
                        squareSize={18}
                        tooltip={`Категория в имени ${categoryMismatch.marker} совпадает с категорией заезда ${categoryMismatch.group}. После заезда категория изменена на ${categoryMismatch.newGroup}.`}
                      />
                    ) : null}
                  </div>
                </td>

                {/* Модерация данных райдера */}
                {(isSeriesCreator || isAdmin) && (
                  <td>
                    <StageResultMenu
                      seriesCategories={seriesCategories}
                      category={category}
                      categoryInRace={categoryInRace}
                      modifiedCategory={modifiedCategory}
                      disqualification={result.disqualification}
                      timePenalty={result.timePenalty}
                      finishTimeCorrection={result.finishTimeCorrection}
                      currentTime={result.finalDurationInMilliseconds}
                      profile={profile}
                      seriesId={result.series}
                      stageResultId={result._id}
                urlSlug={urlSlug}
                stageOrder={stageOrder}
                eventId={result.eventId}
                addedByModerator={result.addedByModerator}
                    />
                  </td>
                )}
              </tr>
            );
          }
        )}
      </tbody>
    </table>
  );
}

export default TableStageResults;
