import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Outlet, useLocation } from 'react-router-dom';

import { resetGeneralClassificationStages } from '../../../redux/features/api/series/seriesPublicSlice';
import { fetchGeneralClassification } from '../../../redux/features/api/series/fetchSeries';
import { getCategoriesSortedDry } from '../../UI/Filters/FilterCategory/categoriesSort';
import NavBarGCTable from '../../UI/NavBarGCTable/NavBarGCTable';
import NavBarSeriesPublicResults from '../../UI/NavBarSeriesPublicResults/NavBarSeriesPublicResults';
import NavBarSeriesResultsSections from '../../UI/NavBarSeriesResultsSections/NavBarSeriesResultsSections';
import ServiceBox from '../../ServiceBox/ServiceBox';
import TableGCTour from '../../Tables/TableGCTour/TableGCTour';
import { getGCStageOrders, getStageLabels } from '../../../utils/stage-label';
import { useSeriesCategoryPreference } from '../../../hook/useSeriesCategoryPreference';

import styles from './TourComponent.module.css';

/**
 * Компонент отображения результатов серии заездов типа Tour.
 */
export default function TourComponent() {
  const {
    generalClassification,
    seriesPublicOne: { urlSlug, orderedStages, stages = [] },
  } = useSelector((state) => state.seriesPublic);

  const filteredOrderedStages = [...new Set(orderedStages)];
  const stageLabels = getStageLabels(stages);
  const gcStageOrders = getGCStageOrders(stages);

  const location = useLocation();
  const dispatch = useDispatch();

  const isParentPath = location.pathname === `/series/${urlSlug}/results`;
  const categories = generalClassification?.results
    ? getCategoriesSortedDry({
        results: generalClassification.results,
        getCategory: (r) => r.finalCategory,
        needAbsolute: true,
      })
    : [];

  useSeriesCategoryPreference({ categories, isActive: isParentPath, urlSlug });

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
          <nav className={styles.block__nav}>
            <NavBarGCTable
              results={generalClassification.results}
              categoriesButton={categories}
            />
          </nav>

          <section className={styles.wrapper__wide}>
            <TableGCTour
              results={generalClassification.results}
              orderedStages={gcStageOrders}
              stageLabels={stageLabels}
              urlSlug={urlSlug}
            />

            <ServiceBox updated={generalClassification.gcResultsUpdatedAt} />
          </section>
        </>
      )}

      <Outlet />
    </div>
  );
}
