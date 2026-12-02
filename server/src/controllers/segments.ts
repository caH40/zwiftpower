import { Request, Response } from 'express';

import { handleErrorInController } from '../errors/error.js';
import { EventSegmentsService } from '../service/segments/EventSegments.js';
import { SegmentsCatalogService } from '../service/segments/SegmentsCatalog.js';

/**
 * Контроллер данных по сегментам заездов из БД.
 */
export class SegmentsController {
  private eventSegmentsService: EventSegmentsService;
  private segmentsCatalogService: SegmentsCatalogService;

  constructor() {
    this.eventSegmentsService = new EventSegmentsService();
    this.segmentsCatalogService = new SegmentsCatalogService();
  }

  /**
   * Справочник всех сегментов Zwift, сгруппированных по мирам.
   */
  public getSegmentsCatalog = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      const response = await this.segmentsCatalogService.getByWorlds();

      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Атлет и все его результаты на сегментах заезда.
   */
  public getAthleteSegmentResults = async (
    req: Request,
    res: Response
  ): Promise<Response | void> => {
    try {
      const eventId = this.parseId(req.params.eventId, 'eventId');
      const athleteId = this.parseId(req.params.athleteId, 'athleteId');

      const response = await this.eventSegmentsService.getAthleteSegmentResults({
        eventId,
        athleteId,
      });

      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Лучшие результаты райдеров по всем сегментам заезда.
   */
  public getSegmentsBestResults = async (
    req: Request,
    res: Response
  ): Promise<Response | void> => {
    try {
      const eventId = this.parseId(req.params.eventId, 'eventId');

      const response = await this.eventSegmentsService.getSegmentsBestResults({ eventId });

      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Временное ручное обновление данных по сегментам заезда.
   */
  public updateEventSegments = async (
    req: Request,
    res: Response
  ): Promise<Response | void> => {
    try {
      const eventId = this.parseId(req.params.eventId, 'eventId');

      await this.eventSegmentsService.saveEventSegments({ eventId });

      return res.status(200).json({ message: 'Данные по сегментам заезда обновлены' });
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Проверка и приведение id из параметров запроса.
   *
   * @param {string} value - Значение параметра.
   * @param {string} name - Название параметра для сообщения об ошибке.
   * @returns {number} Положительное целое число.
   */
  private parseId(value: string | undefined, name: string): number {
    const id = Number(value);

    if (!Number.isInteger(id) || id <= 0) {
      throw new Error(`Некорректный ${name}: "${value}"`);
    }

    return id;
  }
}
