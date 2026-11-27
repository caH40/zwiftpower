import { Route } from 'react-router-dom';
import { lazy } from 'react';

const ResultsListPage = lazy(() => import('../Pages/ResultsList/ResultsListPage'));
const ResultsDescription = lazy(() => import('../Pages/RaceResults/RaceResults'));
const Draws = lazy(() => import('../Pages/Draws/Draws'));

export function ResultsRoute() {
  return (
    <>
      <Route path="/race/results" element={<ResultsListPage />} />
      <Route path="/race/results/:eventId" element={<ResultsDescription />} />
      <Route path="/race/draws/:eventId" element={<Draws />} />
    </>
  );
}
