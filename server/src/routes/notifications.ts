import { Router } from 'express';

import { unsubscribeNotificationsController } from '../controllers/notification.js';

export const notificationsRouter = Router();

notificationsRouter.patch('/unsubscribe/:userId', unsubscribeNotificationsController);
