import { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { fetchGetStageResults } from '../../../redux/features/api/series/fetchSeries';
import { getCategoriesSortedDry } from '../../UI/Filters/FilterCategory/categoriesSort';
import { resetStageResults } from '../../../redux/features/api/series/seriesPublicSlice';
import TableStageResults from '../../Tables/TableStageResults/TableStageResults';
import NavBarResultsRaceTable from '../../UI/NavBarResultsRaceTable/NavBarResultsRaceTable';
import ServiceBox from '../../ServiceBox/ServiceBox';
import Button from '../../UI/Button/Button';
import { useUserRole } from '../../../hook/useUserRole';
import { openPopupFormContainer } from '../../../redux/features/popupFormContainerSlice';
import Pagination from '../../UI/Pagination/Pagination';
import NavBarButtons from '../../UI/NavBarButtons/NavBarButtons';
import { setSeriesFilterCategory } from '../../../redux/features/seriesFilterCategorySlice';
import { getStageLabels } from '../../../utils/stage-label';
import { getTimerLocal } from '../../../utils/date-local';
import { useSeriesResultsPageSize } from '../../../hook/useSeriesResultsPageSize';
import {
  getStoredSeriesCategory,
  setStoredSeriesCategory,
} from '../../../utils/series-category';

import styles from './StageResults.module.css';

/**
 * Страница с результатами этапа Серии заездов.
 */
export default function StageResults() {
  const { urlSlug, stageOrder, category } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAdmin } = useUserRole();
  const { stageResults, seriesPublicOne } = useSelector((state) => state.seriesPublic);
  const { organizer } = useSelector((state) => state.checkAuth.value.user);
  const filterCategory = useSelector((state) => state.seriesFilterCategory.value);
  const currentCategory = filterCategory.isActive ? filterCategory.name : null;
  const stageCategory = category ? decodeURIComponent(category) : 'All';
  const [searchParams] = useSearchParams();

  // Независимые заезды одного этапа (события с одинаковым order).
  const raceStages = useMemo(() => {
    if (!seriesPublicOne) {
      return [];
    }

    return [...seriesPublicOne.stages]
      .filter((stage) => stage.order === +stageOrder)
      .sort((a, b) => new Date(a.eventStart) - new Date(b.eventStart));
  }, [seriesPublicOne, stageOrder]);

  const selectedRace =
    raceStages.find((race) => String(race.id) === searchParams.get('race')) ??
    raceStages.find((race) => race.hasResults) ??
    raceStages[0] ??
    null;
  const hasResultEventIds = stageResults?.results?.some(
    (result) =>
      +result.order === +stageOrder &&
      result.eventId !== undefined &&
      result.eventId !== null
  );
  const isSeparateRaces =
    raceStages.length > 1 &&
    raceStages.every((race) => (race.raceMode ?? 'combined') === 'separate');
  const resultEventIdForForms =
    isSeparateRaces || (raceStages.length === 1 && hasResultEventIds)
      ? selectedRace?.id
      : undefined;

  // Группы категорий этапа для кнопок фильтра.
  const categories = getCategoriesSortedDry({
    // Результаты прошлого этапа могут ещё оставаться в Redux — берём только результаты текущего этапа.
    results: stageResults?.results?.some((result) => +result.order === +stageOrder)
      ? stageResults.results
      : [],
    needAbsolute: true,
    getCategory: (r) => r.category,
  });

  // Первая группа по списку (APlus, A, BPlus, B и т.д.) — для открытия по умолчанию.
  const firstCategory = categories.find((categoryValue) => categoryValue !== 'All');
  const [page, setPage] = useState(1);
  const { docsOnPage, setDocsOnPage } = useSeriesResultsPageSize();
  const [filteredCount, setFilteredCount] = useState(0);

  const limit = Number(docsOnPage) || 20;
  const quantityPages = Math.max(1, Math.ceil(filteredCount / limit));

  // Включено или нет правило общего времени группы в заданном временном разрыве на финише.
  // const timeGapThresholdEnabled = Boolean(seriesPublicOne.timeGapThresholdSeconds);

  // Отображается иконка управления серией только для организатора который создал серию.
  const isSeriesCreator =
    seriesPublicOne?.organizer?._id && seriesPublicOne?.organizer?._id === organizer;

  const stageLabels = useMemo(
    () => getStageLabels(seriesPublicOne?.stages),
    [seriesPublicOne]
  );

  const dispatch = useDispatch();

  const getSearchParamsWithRace = useCallback(() => {
    const nextSearchParams = new URLSearchParams(searchParams);

    if (isSeparateRaces && selectedRace) {
      nextSearchParams.set('race', String(selectedRace.id));
    }

    return nextSearchParams;
  }, [isSeparateRaces, selectedRace, searchParams]);

  useEffect(() => {
    if (!seriesPublicOne) {
      return undefined;
    }

    dispatch(
      fetchGetStageResults({
        urlSlug,
        stageOrder,
        raceId: isSeparateRaces ? selectedRace?.id : undefined,
      })
    );

    return () => dispatch(resetStageResults());
  }, [urlSlug, stageOrder, selectedRace?.id, isSeparateRaces, seriesPublicOne, dispatch]);

  useEffect(() => {
    dispatch(setSeriesFilterCategory({ name: stageCategory, isActive: true }));

    if (category) {
      setStoredSeriesCategory(stageCategory);
    }
  }, [stageCategory, category, dispatch]);

  // По умолчанию открываем первую группу по списку вместо All.
  useEffect(() => {
    if (category) {
      return;
    }

    const storedCategory = getStoredSeriesCategory();
    const preferredCategory = categories.includes(storedCategory)
      ? storedCategory
      : firstCategory;

    if (preferredCategory) {
      const searchQuery = getSearchParamsWithRace().toString();
      navigate(
        `/series/${urlSlug}/results/stage/${stageOrder}/${encodeURIComponent(preferredCategory)}${
          searchQuery ? `?${searchQuery}` : ''
        }`,
        { replace: true }
      );
    }
  }, [
    category,
    categories,
    firstCategory,
    navigate,
    urlSlug,
    stageOrder,
    searchParams,
    getSearchParamsWithRace,
  ]);

  // Для этапа из нескольких заездов закрепляем выбранный заезд в URL.
  useEffect(() => {
    if (
      isSeparateRaces &&
      selectedRace &&
      searchParams.get('race') !== String(selectedRace.id)
    ) {
      navigate(
        { pathname: location.pathname, search: `?${getSearchParamsWithRace().toString()}` },
        { replace: true }
      );
    }
  }, [
    isSeparateRaces,
    selectedRace,
    searchParams,
    navigate,
    location.pathname,
    getSearchParamsWithRace,
  ]);

  useEffect(() => {
    setPage(1);
  }, [filterCategory.name, urlSlug, stageOrder, selectedRace?.id]);

  useEffect(() => {
    if (page > quantityPages) {
      setPage(quantityPages);
    }
  }, [page, quantityPages]);

  const hiddenColumns =
    seriesPublicOne?.type === 'endurance'
      ? ['Место', 'Отставание от райдера впереди', 'Отставание от лидера']
      : [];

  const raceMenuItems = raceStages.map((race, index) => ({
    id: race.id,
    name: `Заезд ${index + 1} · ${getTimerLocal(race.eventStart, 'HM')}`,
  }));

  const handleSelectRace = (raceId) => {
    const nextSearchParams = new URLSearchParams(searchParams);
    nextSearchParams.set('race', String(raceId));

    navigate(
      `/series/${urlSlug}/results/stage/${stageOrder}${
        category ? `/${category}` : ''
      }?${nextSearchParams.toString()}`
    );
  };

  return (
    <section className={styles.wrapper}>
      {stageResults?.results && selectedRace && (
        <>
          <nav className={styles.block__nav}>
            {/* Фильтры данных в таблице */}
            <NavBarResultsRaceTable
              results={stageResults.results}
              docsOnPage={docsOnPage}
              setDocsOnPage={setDocsOnPage}
              setPage={setPage}
              hideFilterColumn={true}
              categoriesButton={categories}
              isSeriesCategory={true}
              getCategoryUrl={(categoryValue) =>
                `/series/${urlSlug}/results/stage/${stageOrder}/${encodeURIComponent(
                  categoryValue
                )}${isSeparateRaces ? `?race=${selectedRace.id}` : ''}`
              }
            />
          </nav>

          {isSeparateRaces && (
            <div className={styles.racesNav}>
              <span className={styles.racesLabel}>Заезды этапа:</span>
              <NavBarButtons
                items={raceMenuItems}
                activeId={selectedRace.id}
                onSelect={handleSelectRace}
                ariaLabel="Заезды этапа"
              />
            </div>
          )}

          <section className={styles.wrapper__wide}>
            <TableStageResults
              results={stageResults.results}
              stageOrder={stageOrder}
              stageName={stageLabels[+stageOrder] || selectedRace.name || ''}
              stageStart={selectedRace.eventStart}
              isSeriesCreator={isSeriesCreator}
              isAdmin={isAdmin}
              urlSlug={urlSlug}
              hiddenColumns={hiddenColumns}
              finishTimeLimitOnStage={seriesPublicOne?.finishTimeLimitOnStage}
              checkCategoryInName={selectedRace.checkCategoryInName ?? true}
              page={page}
              docsOnPage={docsOnPage}
              onFilteredCount={setFilteredCount}
            />

            <ServiceBox updated={stageResults.resultsUpdatedAt} />

            {quantityPages > 1 && (
              <Pagination quantityPages={quantityPages} page={page} setPage={setPage} />
            )}

            {/* Кнопка добавления результата в этап. Не отображается если выбраны абсолют по группам */}
            {currentCategory !== 'All' && (isSeriesCreator || isAdmin) ? (
              <div className={styles.btnContainer}>
                <Button
                  getClick={() =>
                    dispatch(
                      openPopupFormContainer({
                        formType: 'addResult', // мапинг в компоненте PopupFormContainer
                        formProps: {
                          category: currentCategory,
                          seriesId: seriesPublicOne?._id,
                          urlSlug,
                          stageOrder,
                          eventId: resultEventIdForForms,
                        },
                      })
                    )
                  }
                >
                  Добавить результат
                </Button>
              </div>
            ) : null}
          </section>
        </>
      )}
    </section>
  );
}
