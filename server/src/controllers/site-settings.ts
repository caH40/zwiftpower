import { Request, Response } from 'express';

import { handleAndLogError } from '../errors/error.js';
import { getWinterSkinsService, putWinterSkinsService } from '../service/site-settings.js';

// types
import { TWinterSkins } from '../types/model.interface.js';

/**
 * Получение настроек зимних украшений сайта.
 */
export async function getWinterSkins(req: Request, res: Response) {
  try {
    const winterSkins = await getWinterSkinsService();

    res.status(200).json(winterSkins);
  } catch (error) {
    handleAndLogError(error);

    if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    }
  }
}

/**
 * Сохранение настроек зимних украшений сайта.
 */
export async function putWinterSkins(req: Request, res: Response) {
  try {
    const { snow, santaHat, christmasTree } = req.body;

    if (
      typeof snow !== 'boolean' ||
      typeof santaHat !== 'boolean' ||
      typeof christmasTree !== 'boolean'
    ) {
      return res.status(400).json({
        message: 'Поля snow, santaHat и christmasTree должны быть boolean',
      });
    }

    const winterSkins: TWinterSkins = { snow, santaHat, christmasTree };
    const updated = await putWinterSkinsService(winterSkins);

    res.status(200).json(updated);
  } catch (error) {
    handleAndLogError(error);

    if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    }
  }
}
