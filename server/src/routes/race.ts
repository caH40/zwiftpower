import { Router } from 'express';

import { authAdmin, authModeratorClub } from '../middleware/authRole.js';
import {
  getEvent,
  getEvents,
  postEvent,
  putEvent,
  putResults,
  deleteEventAndResults,
  getResults,
  getResultsPowerCurve,
  putRacePoints,
  getNextWeekRaces,
  getUpdateJobStatus,
} from '../controllers/race.js';
import { putResult } from '../controllers/result.js';
import { EventEmailingTeamController } from '../controllers/event-mailing.js';

const eventEmailing = new EventEmailingTeamController();

export const routerRace = Router();

routerRace.get('/events/mailings/preview', authAdmin, eventEmailing.get);
routerRace.get('/events/:eventId', getEvent);
routerRace.get('/events', getEvents);
routerRace.post('/events', authModeratorClub, postEvent);
routerRace.put('/events', authModeratorClub, putEvent); // ручное обновление Эвента (задача в zp-worker)
routerRace.delete('/events', authModeratorClub, deleteEventAndResults); // ручное удаление Эвента и результатов
routerRace.put('/results', authModeratorClub, putResults); // ручное обновление результатов (задача в zp-worker)
routerRace.get('/updates/:jobId', authModeratorClub, getUpdateJobStatus); // состояние задачи обновления
routerRace.get('/results/:eventId', getResults);
routerRace.get('/results/:eventId/power-curve', getResultsPowerCurve);
routerRace.put('/points', authModeratorClub, putRacePoints); // ручной пересчёт очков ZPRU
routerRace.put('/result', authModeratorClub, putResult);
routerRace.get('/events-notification', getNextWeekRaces);
