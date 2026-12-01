import { Router } from 'express';

import { SegmentsController } from '../controllers/segments.js';

export const segmentsRouter = Router();

const segments = new SegmentsController();

// Атлет и все его результаты на сегментах заезда.
segmentsRouter.get('/events/:eventId/athletes/:athleteId', segments.getAthleteSegmentResults);

// Лучшие результаты по всем сегментам заезда, в том числе на каждом круге.
segmentsRouter.get('/events/:eventId/best', segments.getSegmentsBestResults);
