import { Route } from 'react-router-dom';
import { lazy } from 'react';

const OrganizerLayer = lazy(() => import('../Pages/Organizer/OrganizerLayout'));
const Organizer = lazy(() => import('../Pages/Organizer/MainPage/Organizer'));
const OrganizerClubs = lazy(() => import('../Pages/Organizer/Clubs/OrganizerClubs'));
const OrganizerBots = lazy(() => import('../Pages/Organizer/Bots/OrganizerBots'));
const OrganizerSeriesLayout = lazy(() =>
  import('../Pages/Organizer/Series/OrganizerSeriesLayout')
);
const OrganizerSeriesList = lazy(() =>
  import('../Pages/Organizer/Series/OrganizerSeriesList/OrganizerSeriesList')
);
const OrganizerSeriesCreate = lazy(() =>
  import('../Pages/Organizer/Series/OrganizerSeriesCreate/OrganizerSeriesCreate')
);
const OrganizerSeriesEdit = lazy(() =>
  import('../Pages/Organizer/Series/OrganizerSeriesEdit/OrganizerSeriesEdit')
);
const OrganizerSeriesCurrentEdit = lazy(() =>
  import('../Pages/Organizer/Series/OrganizerSeriesEdit/OrganizerSeriesCurrentEdit')
);
const OrganizerSeriesEditMain = lazy(() =>
  import('../Pages/Organizer/Series/OrganizerSeriesEdit/OrganizerSeriesEditMain')
);
const OrganizerSeriesEditStages = lazy(() =>
  import('../Pages/Organizer/Series/OrganizerSeriesEdit/OrganizerSeriesEditStages')
);
const OrganizerSeriesEditSegmentScoring = lazy(() =>
  import('../Pages/Organizer/Series/OrganizerSeriesEdit/OrganizerSeriesEditSegmentScoring')
);
const OrganizerPointsTables = lazy(() =>
  import('../Pages/Organizer/Series/OrganizerPointsTables/OrganizerPointsTables')
);
const OrganizerSegmentPointsTables = lazy(() =>
  import('../Pages/Organizer/Series/OrganizerPointsTables/OrganizerPointsTables')
);
const OrganizerPrizesLayout = lazy(() =>
  import('../Pages/Organizer/Prizes/OrganizerPrizesLayout')
);
const OrganizerPrizesList = lazy(() =>
  import('../Pages/Organizer/Prizes/OrganizerPrizesList/OrganizerPrizesList')
);
const OrganizerPrizesCreate = lazy(() =>
  import('../Pages/Organizer/Prizes/OrganizerPrizesCreate/OrganizerPrizesCreate')
);
const OrganizerPrizesEdit = lazy(() =>
  import('../Pages/Organizer/Prizes/OrganizerPrizesEdit/OrganizerPrizesEdit')
);
const OrganizerPrizesCurrentEdit = lazy(() =>
  import('../Pages/Organizer/Prizes/OrganizerPrizesEdit/OrganizerPrizesCurrentEdit')
);

export function OrganizerRoute(organizerId) {
  return (
    <>
      {organizerId && (
        <Route
          path="/organizer"
          element={<OrganizerLayer organizerId={organizerId} key={organizerId} />}
        >
          <Route path="main" element={<Organizer organizerId={organizerId} />} />
          <Route path="clubs" element={<OrganizerClubs organizerId={organizerId} />} />
          <Route path="bots" element={<OrganizerBots organizerId={organizerId} />} />

          {/* Управление Сериями заездов */}
          <Route path="series" element={<OrganizerSeriesLayout />}>
            <Route path="list" element={<OrganizerSeriesList organizerId={organizerId} />} />
            <Route path="points" element={<OrganizerPointsTables />} />
            <Route
              path="segment-points"
              element={<OrganizerSegmentPointsTables tableKind="segment" />}
            />
            <Route
              path="create"
              element={<OrganizerSeriesCreate organizerId={organizerId} />}
            />
            <Route path="edit" element={<OrganizerSeriesEdit organizerId={organizerId} />} />
            <Route path="edit/:seriesId" element={<OrganizerSeriesCurrentEdit />}>
              <Route index element={<OrganizerSeriesEditMain />} />
              <Route path="stages" element={<OrganizerSeriesEditStages />} />
              <Route
                path="segment-scoring"
                element={<OrganizerSeriesEditSegmentScoring />}
              />
            </Route>
          </Route>

          {/* Управление Призами */}
          <Route path="prizes" element={<OrganizerPrizesLayout />}>
            <Route path="list" element={<OrganizerPrizesList />} />
            <Route path="create" element={<OrganizerPrizesCreate />} />
            <Route path="edit" element={<OrganizerPrizesEdit />} />
            <Route path="edit/:prizeId" element={<OrganizerPrizesCurrentEdit />} />
          </Route>
        </Route>
      )}
    </>
  );
}
