import { Route } from 'react-router-dom';
import { lazy } from 'react';

const StageResults = lazy(() =>
  import('../components/SeriesResults/StageResults/StageResults')
);
const Series = lazy(() => import('../Pages/Series/Series'));
const SeriesOneLayout = lazy(() => import('../Pages/SeriesOne/SeriesOneLayout'));
const SeriesOneResults = lazy(() =>
  import('../Pages/SeriesOne/SeriesOneResults/SeriesOneResults')
);
const SeriesResultsSegmentScoring = lazy(() =>
  import('../Pages/SeriesOne/SeriesOneResults/SeriesResultsSegmentScoring')
);
const SeriesOneSchedule = lazy(() =>
  import('../Pages/SeriesOne/SeriesOneSchedule/SeriesOneSchedule')
);
const SeriesOneRegulations = lazy(() =>
  import('../Pages/SeriesOne/SeriesOneRegulations/SeriesOneRegulations')
);
const Draws = lazy(() => import('../Pages/Draws/Draws'));

export function SeriesRoute() {
  return (
    <>
      <Route path="/series" element={<Series />} />

      {/* Страницы розыгрышей призов по этапу серии и по генеральной классификации */}
      <Route path="/series/:urlSlug/draws" element={<Draws />} />
      <Route path="/series/:urlSlug/draws/stage/:stageOrder" element={<Draws />} />

      <Route path="/series/:urlSlug" element={<SeriesOneLayout />}>
        <Route path="/series/:urlSlug/schedule" element={<SeriesOneSchedule />} />

        <Route path="/series/:urlSlug/results" element={<SeriesOneResults />}>
          <Route
            path="/series/:urlSlug/results/segment-scoring"
            element={<SeriesResultsSegmentScoring />}
          />
          <Route
            path="/series/:urlSlug/results/segment-scoring/:scope/:mode/:gender"
            element={<SeriesResultsSegmentScoring />}
          />
          <Route path="/series/:urlSlug/results/stage/:stageOrder" element={<StageResults />} />
          <Route
            path="/series/:urlSlug/results/stage/:stageOrder/:category"
            element={<StageResults />}
          />
        </Route>
        <Route path="/series/:urlSlug/results/:category" element={<SeriesOneResults />} />

        <Route path="/series/:urlSlug/regulations" element={<SeriesOneRegulations />} />
      </Route>
    </>
  );
}
