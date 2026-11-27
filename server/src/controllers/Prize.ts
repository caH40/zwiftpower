import { Request, Response } from 'express';

import { handleErrorInController } from '../errors/error.js';
import { PrizeService } from '../service/Prize.js';
import { PrizeSourceLinkZSchema } from '../utils/deserialization/prize.js';

/**
 * Контроллер розыгрышей призов.
 */
export class PrizeController {
  private prizeService: PrizeService = new PrizeService();

  /**
   * Разбор ссылки на источник розыгрыша (заезд, этап серии, генеральная классификация).
   */
  public parseSource = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      const result = PrizeSourceLinkZSchema.safeParse(req.body);

      if (!result.success) {
        const { fieldErrors, formErrors } = result.error.flatten();

        return res.status(400).json({
          message: 'Ошибка валидации',
          errors: { ...fieldErrors, formErrors },
        });
      }

      const response = await this.prizeService.parseSource(result.data.link);

      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };
}
