import { Router } from 'express';

import { authAdmin } from '../middleware/authRole.js';
import { SegmentsController } from '../controllers/segments.js';

export const segmentsRouter = Router();

const segments = new SegmentsController();

// Справочник всех сегментов Zwift, сгруппированных по мирам.
segmentsRouter.get('/catalog', segments.getSegmentsCatalog);

// Атлет и все его результаты на сегментах заезда.
segmentsRouter.get('/events/:eventId/athletes/:athleteId', segments.getAthleteSegmentResults);

// Лучшие результаты райдеров по всем сегментам заезда.
segmentsRouter.get('/events/:eventId/best', segments.getSegmentsBestResults);

// Временное ручное обновление данных по сегментам заезда (кнопка на странице «Сегменты»).
segmentsRouter.put('/events/:eventId', authAdmin, segments.updateEventSegments);

// Страница сегмента: лучшие результаты райдеров по полу.
segmentsRouter.get('/:segmentId', segments.getSegmentPage);
