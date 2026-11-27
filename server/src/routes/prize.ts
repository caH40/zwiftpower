import { Router } from 'express';

import { PrizeController } from '../controllers/Prize.js';
import { authOrganizer } from '../middleware/authRole.js';

export const prizeRouter = Router();

const prize = new PrizeController();

// Разбор ссылки на источник розыгрыша.
prizeRouter.post('/parse-source', authOrganizer, prize.parseSource);

// Список розыгрышей призов организатора.
prizeRouter.get('/', authOrganizer, prize.getAll);

// Создание, обновление и удаление розыгрыша приза.
prizeRouter.post('/', authOrganizer, prize.post);
prizeRouter.patch('/:prizeId', authOrganizer, prize.update);
prizeRouter.delete('/:prizeId', authOrganizer, prize.deletePrize);
