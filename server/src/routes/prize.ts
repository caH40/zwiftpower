import { Router } from 'express';

import { PrizeController } from '../controllers/Prize.js';
import { authOrganizer } from '../middleware/authRole.js';

export const prizeRouter = Router();

const prize = new PrizeController();

prizeRouter.post('/parse-source', authOrganizer, prize.parseSource);
