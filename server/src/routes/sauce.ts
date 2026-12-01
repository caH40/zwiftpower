import { Router } from 'express';

import { SauceController } from '../controllers/sauce.js';

export const sauceRouter = Router();

const sauce = new SauceController();

// Атлет и все его результаты на сегментах заезда.
sauceRouter.get(
  '/events/:eventId/athletes/:athleteId/segments',
  sauce.getAthleteSegmentResults
);

// Лучшие результаты по всем сегментам заезда, в том числе на каждом круге.
sauceRouter.get('/events/:eventId/segments/best', sauce.getSegmentsBestResults);
