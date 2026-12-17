import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';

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
import { setFilterCategory } from '../../../redux/features/filterCategorySlice';
import { getStageLabels } from '../../../utils/stage-label';

import styles from './StageResults.module.css';

/**
 * Страница с результатами этапа Серии заездов.
 */
export default function StageResults() {
  const { urlSlug, stageOrder, category } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useUserRole();
  const { stageResults, seriesPublicOne } = useSelector((state) => state.seriesPublic);
  const { organizer } = useSelector((state) => state.checkAuth.value.user);
  const filterCategory = useSelector((state) => state.filterCategory.value);
  const currentCategory = filterCategory.isActive ? filterCategory.name : null;
  const stageCategory = category ? decodeURIComponent(category) : 'All';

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
  const [docsOnPage, setDocsOnPage] = useState(20);
  const [filteredCount, setFilteredCount] = useState(0);

  const limit = Number(docsOnPage) || 20;
  const quantityPages = Math.max(1, Math.ceil(filteredCount / limit));

  // Включено или нет правило общего времени группы в заданном временном разрыве на финише.
  // const timeGapThresholdEnabled = Boolean(seriesPublicOne.timeGapThresholdSeconds);

  // Отображается иконка управления серией только для организатора который создал серию.
  const isSeriesCreator =
    seriesPublicOne?.organizer?._id && seriesPublicOne?.organizer?._id === organizer;

  // Может быть несколько этапов с одинаковым номером (order), но разными eventStart.
  // Необходимо выбирать наименьший eventStart и stageName в этапах с одним номером (order).
  const stageData = useMemo(() => {
    if (!seriesPublicOne) {
      return null;
    }

    return [...seriesPublicOne.stages]
      .sort((a, b) => new Date(a.eventStart) - new Date(b.eventStart))
      .find((stage) => stage.order === +stageOrder);
  }, [seriesPublicOne, stageOrder]);

  const stageLabels = useMemo(
    () => getStageLabels(seriesPublicOne?.stages),
    [seriesPublicOne]
  );

  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(fetchGetStageResults({ urlSlug, stageOrder }));

    return () => dispatch(resetStageResults());
  }, [urlSlug, stageOrder, dispatch]);

  useEffect(() => {
    dispatch(setFilterCategory({ name: stageCategory, isActive: true }));
  }, [stageCategory, dispatch]);

  // По умолчанию открываем первую группу по списку вместо All.
  useEffect(() => {
    if (!category && firstCategory) {
      navigate(
        `/series/${urlSlug}/results/stage/${stageOrder}/${encodeURIComponent(firstCategory)}`,
        { replace: true }
      );
    }
  }, [category, firstCategory, navigate, urlSlug, stageOrder]);

  useEffect(() => {
    setPage(1);
  }, [filterCategory.name, urlSlug, stageOrder]);

  useEffect(() => {
    if (page > quantityPages) {
      setPage(quantityPages);
    }
  }, [page, quantityPages]);

  const hiddenColumns =
    seriesPublicOne?.type === 'endurance'
      ? ['Место', 'Отставание от райдера впереди', 'Отставание от лидера']
      : [];

  return (
    <section className={styles.wrapper}>
      {stageResults?.results && stageData && (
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
              getCategoryUrl={(categoryValue) =>
                `/series/${urlSlug}/results/stage/${stageOrder}/${encodeURIComponent(
                  categoryValue
                )}`
              }
            />
          </nav>

          <section className={styles.wrapper__wide}>
            <TableStageResults
              results={stageResults.results}
              stageOrder={stageOrder}
              stageName={stageLabels[+stageOrder] || stageData.name || ''}
              stageStart={stageData.eventStart}
              isSeriesCreator={isSeriesCreator}
              isAdmin={isAdmin}
              urlSlug={urlSlug}
              hiddenColumns={hiddenColumns}
              finishTimeLimitOnStage={seriesPublicOne?.finishTimeLimitOnStage}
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
