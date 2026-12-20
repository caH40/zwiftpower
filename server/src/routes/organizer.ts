import { Router } from 'express';

import { authModeratorClub, authOrganizer } from '../middleware/authRole.js';
import { checkAuth, getAuthData } from '../middleware/auth.js';
import {
  addClubModerator,
  deleteClubModerator,
  deleteClubsZwift,
  deleteOrganizerBotZwift,
  getClubsZwift,
  getClubsZwiftForModerator,
  getClubZwift,
  getClubZwiftModerator,
  getOrganizerBotZwift,
  getOrganizersForModerator,
  postClubsZwift,
  postOrganizerCreate,
  putOrganizerBotZwift,
  putOrganizerMain,
} from '../controllers/organizer.js';
import { fileMiddleware } from '../middleware/file.js';
import { SeriesOrganizerController } from '../controllers/SeriesOrganizer.js';
import { getEventsForSeries } from '../controllers/race.js';

import { SeriesStageProtocolManagerController } from '../controllers/SeriesStageProtocolManager.js';
import { PointsTableController } from '../controllers/PointsTable.js';
import { SegmentPointsTableController } from '../controllers/SegmentPointsTable.js';
import { SegmentScoringController } from '../controllers/SegmentScoring.js';

export const routerOrganizer = Router();

const seriesController = new SeriesOrganizerController();
const seriesResultsController = new SeriesStageProtocolManagerController();
const pointsTableController = new PointsTableController();
const segmentPointsTableController = new SegmentPointsTableController();
const segmentScoringController = new SegmentScoringController();

routerOrganizer.post('/create', checkAuth, postOrganizerCreate);
routerOrganizer.put('/bots', authOrganizer, putOrganizerBotZwift);
routerOrganizer.get('/bots', authOrganizer, getOrganizerBotZwift);
routerOrganizer.delete('/bots', authOrganizer, deleteOrganizerBotZwift);
routerOrganizer.get('/clubs/:organizerId', authOrganizer, getClubsZwift);
routerOrganizer.get(
  '/clubs-for-moderator/:userModeratorId',
  authModeratorClub,
  getClubsZwiftForModerator
);
routerOrganizer.delete('/clubs', authOrganizer, deleteClubsZwift);
routerOrganizer.get('/clubs/zwift/:clubId', authOrganizer, getClubZwift);
routerOrganizer.post('/clubs/', authOrganizer, postClubsZwift);
routerOrganizer.put('/clubs/moderators', authOrganizer, addClubModerator);
routerOrganizer.delete('/clubs/moderators', authOrganizer, deleteClubModerator);
routerOrganizer.get('/organizers-for-moderator/:userModeratorId', getOrganizersForModerator);
routerOrganizer.put(
  '/main',
  authOrganizer,
  fileMiddleware([
    { name: 'logoFile', maxCount: 1 },
    { name: 'posterFile', maxCount: 1 },
  ]),
  putOrganizerMain
);
routerOrganizer.get('/series', authOrganizer, seriesController.getAll);
routerOrganizer.delete('/series', authOrganizer, seriesController.delete);
routerOrganizer.post(
  '/series',
  authOrganizer,
  fileMiddleware([
    { name: 'logoFile', maxCount: 1 },
    { name: 'posterFile', maxCount: 1 },
  ]),
  seriesController.post
);
routerOrganizer.put(
  '/series',
  authOrganizer,
  fileMiddleware([
    { name: 'logoFile', maxCount: 1 },
    { name: 'posterFile', maxCount: 1 },
  ]),
  seriesController.put
);
routerOrganizer.get('/series/events', authOrganizer, getEventsForSeries);
routerOrganizer.patch('/series/stage', authOrganizer, seriesController.patchStage);
routerOrganizer.patch('/series/stages', authOrganizer, seriesController.patchStages);

// Таблицы начисления очков за занятое место.
routerOrganizer.get('/points-tables', authOrganizer, pointsTableController.getAll);
// Таблицы начисления очков за место на сегменте (сегментные зачёты).
routerOrganizer.get(
  '/segment-points-tables',
  authOrganizer,
  segmentPointsTableController.getAll
);
routerOrganizer.post(
  '/segment-points-tables',
  authOrganizer,
  segmentPointsTableController.create
);
routerOrganizer.put(
  '/segment-points-tables/:tableId',
  authOrganizer,
  segmentPointsTableController.update
);
routerOrganizer.delete(
  '/segment-points-tables/:tableId',
  authOrganizer,
  segmentPointsTableController.delete
);

// Сегментные зачёты серии (спринт/гора × мужчины/женщины): настройки и расчёт.
routerOrganizer.get(
  '/series/segment-scoring/:seriesId',
  authOrganizer,
  segmentScoringController.get
);
// Сегменты этапов серии для выбора в настройках сегментных зачётов.
routerOrganizer.get(
  '/series/segment-scoring/:seriesId/stage-segments',
  authOrganizer,
  segmentScoringController.getStageSegments
);
routerOrganizer.put(
  '/series/segment-scoring',
  authOrganizer,
  segmentScoringController.save
);
routerOrganizer.post(
  '/series/segment-scoring/recalculate',
  authOrganizer,
  segmentScoringController.recalculate
);
// Таблицы сегментных зачётов (по этапу или генеральный зачёт).
routerOrganizer.get(
  '/series/segment-scoring/:seriesId/standings',
  authOrganizer,
  segmentScoringController.getStandings
);
// Алгоритмы выбора обязательных этапов серии для генеральной классификации.
routerOrganizer.get(
  '/required-for-general-rules',
  authOrganizer,
  seriesController.getRequiredForGeneralRules
);
routerOrganizer.post('/points-tables', authOrganizer, pointsTableController.create);
routerOrganizer.put(
  '/points-tables/:tableId',
  authOrganizer,
  pointsTableController.update
);
routerOrganizer.delete(
  '/points-tables/:tableId',
  authOrganizer,
  pointsTableController.delete
);

// Маршруты для генеральных классификаций туров.
routerOrganizer.post(
  '/series/results/general-classification',
  getAuthData,
  seriesResultsController.updateGC
);

// Из-за жадного поиска динамический маршрут перенесён в конец модуля.
routerOrganizer.get('/series/:seriesId', authOrganizer, seriesController.get);
routerOrganizer.get('/:organizerId', authOrganizer, getClubZwiftModerator);
