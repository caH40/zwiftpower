import { Request, Response } from 'express';

import { handleErrorInController } from '../errors/error.js';
import { checkEventOrganizerAccess } from '../service/moderator-club.js';
import { EventSegmentsService } from '../service/segments/EventSegments.js';
import { EventSegmentsLiveService } from '../service/segments/EventSegmentsLive.js';
import { SegmentsCatalogService } from '../service/segments/SegmentsCatalog.js';
import { SegmentPageService } from '../service/segments/SegmentPage.js';

// types
import { GetSegmentPage } from '../types/http.interface.js';
import { TSegmentGender } from '../types/segments.types.js';

/**
 * Контроллер данных по сегментам заездов из БД.
 */
export class SegmentsController {
  private eventSegmentsService: EventSegmentsService;
  private eventSegmentsLiveService: EventSegmentsLiveService;
  private segmentsCatalogService: SegmentsCatalogService;
  private segmentPageService: SegmentPageService;

  constructor() {
    this.eventSegmentsService = new EventSegmentsService();
    this.eventSegmentsLiveService = new EventSegmentsLiveService();
    this.segmentsCatalogService = new SegmentsCatalogService();
    this.segmentPageService = new SegmentPageService();
  }

  /**
   * Страница сегмента: лучшие результаты райдеров по полу с пагинацией.
   */
  public getSegmentPage = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      const segmentId = this.parseSegmentId(req.params.segmentId);
      const query: GetSegmentPage = req.query as unknown as GetSegmentPage;

      const response = await this.segmentPageService.getSegmentPage({
        segmentId,
        gender: this.parseGender(query.gender),
        page: query.page ? Number(query.page) : undefined,
        docsOnPage: query.docsOnPage ? Number(query.docsOnPage) : undefined,
        periodDays: query.period ? Number(query.period) : undefined,
      });

      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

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
   * Онлайн-результаты райдеров на сегментах текущего заезда.
   */
  public getLiveSegmentsBest = async (
    req: Request,
    res: Response
  ): Promise<Response | void> => {
    try {
      const eventId = this.parseId(req.params.eventId, 'eventId');

      const response = await this.eventSegmentsLiveService.getLiveSegmentsBest({ eventId });

      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Обновление онлайн-результатов по сегментам текущего заезда из API Zwift.
   * Доступно организатору заезда, модераторам его клубов и админу.
   */
  public refreshLiveSegments = async (
    req: Request,
    res: Response
  ): Promise<Response | void> => {
    try {
      const eventId = this.parseId(req.params.eventId, 'eventId');
      const { userId } = req.params;

      await checkEventOrganizerAccess({ userId, eventId });

      const response = await this.eventSegmentsLiveService.refreshLiveSegments({ eventId });

      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Проверка id сегмента (signed int64 строкой).
   *
   * @param {string} value - Значение параметра.
   * @returns {string} Id сегмента.
   */
  private parseSegmentId(value: string | undefined): string {
    if (!value || !/^-?\d+$/.test(value)) {
      throw new Error(`Некорректный segmentId: "${value}"`);
    }

    return value;
  }

  /**
   * Проверка таблицы результатов на странице сегмента.
   *
   * @param {string} value - Значение параметра.
   * @returns {TSegmentGender} all | male | female.
   */
  private parseGender(value: string | undefined): TSegmentGender {
    if (value === 'male' || value === 'female') {
      return value;
    }

    return 'all';
  }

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
