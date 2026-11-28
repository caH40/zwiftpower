import { Router } from 'express';

import { PrizeController } from '../controllers/Prize.js';
import { authOrganizer } from '../middleware/authRole.js';

export const prizeRouter = Router();

const prize = new PrizeController();

// Разбор ссылки на источник розыгрыша.
prizeRouter.post('/parse-source', authOrganizer, prize.parseSource);

// Все розыгрыши призов от всех организаторов (публичные данные).
prizeRouter.get('/all', prize.getAllPublic);

// Розыгрыши призов по источнику (публичные данные).
prizeRouter.get('/event/:eventId', prize.getByEvent);
prizeRouter.get('/stage/:urlSlug/:stageOrder', prize.getByStage);
prizeRouter.get('/gc/:urlSlug', prize.getByGc);

// Список розыгрышей призов организатора.
prizeRouter.get('/', authOrganizer, prize.getAll);

// Создание, обновление и удаление розыгрыша приза.
prizeRouter.post('/', authOrganizer, prize.post);
prizeRouter.patch('/:prizeId', authOrganizer, prize.update);
prizeRouter.delete('/:prizeId', authOrganizer, prize.deletePrize);

// Запуск розыгрыша приза (рандомайзер) и утверждение результатов.
prizeRouter.post('/:prizeId/start', authOrganizer, prize.start);
prizeRouter.post('/:prizeId/approve', authOrganizer, prize.approve);

// Оповещение победителей: оповещение на сайте (websocket) и письмо на email.
prizeRouter.post('/:prizeId/notifications', authOrganizer, prize.sendNotifications);
