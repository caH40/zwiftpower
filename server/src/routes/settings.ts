import { Router } from 'express';

import { getWinterSkins } from '../controllers/site-settings.js';

export const routerSettings = Router();

// Настройки зимних украшений сайта (публичные).
routerSettings.get('/winter-skins', getWinterSkins);
