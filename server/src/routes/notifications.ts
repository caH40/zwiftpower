import { Router } from 'express';

import {
  getUnsubscribeNotificationsController,
  updateUnsubscribeNotificationsController,
} from '../controllers/notification.js';

export const notificationsRouter = Router();

// Публичное управление рассылками по временному токену из письма.
notificationsRouter.get('/unsubscribe/:token', getUnsubscribeNotificationsController);
notificationsRouter.patch('/unsubscribe/:token', updateUnsubscribeNotificationsController);
