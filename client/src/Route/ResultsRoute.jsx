import { Route } from 'react-router-dom';
import { lazy } from 'react';

const ResultsListPage = lazy(() => import('../Pages/ResultsList/ResultsListPage'));
const ResultsDescription = lazy(() => import('../Pages/RaceResults/RaceResults'));
const Draws = lazy(() => import('../Pages/Draws/Draws'));
const PrizesAll = lazy(() => import('../Pages/PrizesAll/PrizesAll'));

export function ResultsRoute() {
  return (
    <>
      <Route path="/race/results" element={<ResultsListPage />} />
      <Route path="/race/results/:eventId" element={<ResultsDescription />} />
      <Route
        path="/race/segments/:eventId"
        element={<ResultsDescription page="segments" />}
      />
      <Route
        path="/race/segments/:eventId/male"
        element={<ResultsDescription page="segments" gender="male" />}
      />
      <Route
        path="/race/segments/:eventId/female"
        element={<ResultsDescription page="segments" gender="female" />}
      />
      <Route path="/race/dnf/:eventId" element={<ResultsDescription page="dnf" />} />
      <Route path="/race/draws/:eventId" element={<Draws />} />
      <Route path="/prizes" element={<PrizesAll />} />
    </>
  );
}
