import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Outlet, useLocation, useNavigate, useParams } from 'react-router-dom';

import { resetGeneralClassificationStages } from '../../../redux/features/api/series/seriesPublicSlice';
import { fetchGeneralClassification } from '../../../redux/features/api/series/fetchSeries';
import { getCategoriesSortedDry } from '../../UI/Filters/FilterCategory/categoriesSort';
import NavBarGCTable from '../../UI/NavBarGCTable/NavBarGCTable';
import NavBarSeriesPublicResults from '../../UI/NavBarSeriesPublicResults/NavBarSeriesPublicResults';
import NavBarSeriesResultsSections from '../../UI/NavBarSeriesResultsSections/NavBarSeriesResultsSections';
import ServiceBox from '../../ServiceBox/ServiceBox';
import TableGCTour from '../../Tables/TableGCTour/TableGCTour';
import Pagination from '../../UI/Pagination/Pagination';
import PaginationSelect from '../../UI/PaginationSelect/PaginationSelect';
import { records } from '../../../assets/constants';
import { setSeriesFilterCategory } from '../../../redux/features/seriesFilterCategorySlice';
import { getGCStageOrders, getStageLabels } from '../../../utils/stage-label';
import { useSeriesResultsPageSize } from '../../../hook/useSeriesResultsPageSize';
import {
  getStoredSeriesCategory,
  setStoredSeriesCategory,
} from '../../../utils/series-category';

import styles from './SeriesSingleComponent.module.css';

/**
 * Компонент отображения результатов серии заездов типа Series.
 * Использует такую же структуру кнопок и таблиц, как тур.
 */
export default function SeriesSingleComponent() {
  const { generalClassification, seriesPublicOne } = useSelector(
    (state) => state.seriesPublic
  );
  const { urlSlug, orderedStages, stages = [] } = seriesPublicOne;
  const { category, stageOrder } = useParams();

  const filteredOrderedStages = [...new Set(orderedStages)];
  const stageLabels = getStageLabels(stages);
  const gcStageOrders = getGCStageOrders(stages);
  const startedStageOrders = [
    ...new Set(
      stages
        .filter((stage) => stage.started)
        .map((stage) => stage.order)
    ),
  ];

  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const filterCategory = useSelector((state) => state.seriesFilterCategory.value);

  const [page, setPage] = useState(1);
  const { docsOnPage, setDocsOnPage } = useSeriesResultsPageSize();
  const [filteredCount, setFilteredCount] = useState(0);

  const limit = Number(docsOnPage) || 20;
  const quantityPages = Math.max(1, Math.ceil(filteredCount / limit));

  const isParentPath =
    !stageOrder &&
    (location.pathname === `/series/${urlSlug}/results` || Boolean(category));
  const categoryName = category ? decodeURIComponent(category) : 'All';

  // Группы генеральной классификации для кнопок фильтра.
  const categories = useMemo(
    () =>
      generalClassification?.results
        ? getCategoriesSortedDry({
            results: generalClassification.results,
            getCategory: (r) => r.finalCategory,
            needAbsolute: true,
          })
        : [],
    [generalClassification?.results]
  );

  // Первая группа по списку (APlus, A, BPlus, B и т.д.) — для открытия по умолчанию.
  const firstCategory = categories.find((categoryValue) => categoryValue !== 'All');

  // По умолчанию открываем первую группу по списку вместо All.
  useEffect(() => {
    if (!isParentPath || category) {
      return;
    }

    const storedCategory = getStoredSeriesCategory();
    const preferredCategory = categories.includes(storedCategory)
      ? storedCategory
      : firstCategory;

    if (preferredCategory) {
      navigate(`/series/${urlSlug}/results/${encodeURIComponent(preferredCategory)}`, {
        replace: true,
      });
    }
  }, [isParentPath, category, categories, firstCategory, navigate, urlSlug]);

  useEffect(() => {
    if (isParentPath) {
      dispatch(setSeriesFilterCategory({ name: categoryName, isActive: true }));
    }

    if (category) {
      setStoredSeriesCategory(categoryName);
    }
  }, [isParentPath, categoryName, category, dispatch]);

  useEffect(() => {
    setPage(1);
  }, [filterCategory.name]);

  useEffect(() => {
    if (page > quantityPages) {
      setPage(quantityPages);
    }
  }, [page, quantityPages]);

  // Запрос на получение данных для итоговых страниц серии.
  useEffect(() => {
    if (!isParentPath) {
      return undefined;
    }
    dispatch(fetchGeneralClassification({ urlSlug }));

    return () => dispatch(resetGeneralClassificationStages());
  }, [isParentPath, dispatch, urlSlug]);

  return (
    <div>
      {/* Кнопки навигации по страницам Серии заездов */}
      <div className={styles.box__navbar}>
        <NavBarSeriesResultsSections
          urlSlug={urlSlug}
          firstStageOrder={[...filteredOrderedStages].sort((a, b) => a - b)[0]}
        />
        <NavBarSeriesPublicResults
          urlSlug={urlSlug}
          orderedStages={filteredOrderedStages}
          stageLabels={stageLabels}
          showSummary={false}
        />
      </div>

      {isParentPath && filteredOrderedStages && generalClassification && (
        <>
          {generalClassification.results?.length ? (
            <>
              <nav className={styles.block__nav}>
                <NavBarGCTable
                  results={generalClassification.results}
                  categoriesButton={categories}
                  getCategoryUrl={(categoryValue) =>
                    `/series/${urlSlug}/results/${encodeURIComponent(categoryValue)}`
                  }
                />
                <PaginationSelect
                  docsOnPage={docsOnPage}
                  setDocsOnPage={setDocsOnPage}
                  records={records}
                  setPage={setPage}
                />
              </nav>

              <section className={styles.wrapper__wide}>
                <TableGCTour
                  results={generalClassification.results}
                  orderedStages={gcStageOrders}
                  page={page}
                  docsOnPage={docsOnPage}
                  onFilteredCount={setFilteredCount}
                  isPoints={true}
                  startedStages={startedStageOrders}
                  stageLabels={stageLabels}
                  urlSlug={urlSlug}
                />

                <ServiceBox updated={generalClassification.gcResultsUpdatedAt} />
              </section>

              {quantityPages > 1 && (
                <Pagination
                  quantityPages={quantityPages}
                  page={page}
                  setPage={setPage}
                />
              )}
            </>
          ) : (
            <p className={styles.message}>
              Генеральная классификация серии ещё не рассчитана.
            </p>
          )}
        </>
      )}

      <Outlet />
    </div>
  );
}
