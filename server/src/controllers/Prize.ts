import mongoose, { Types } from 'mongoose';
import { Request, Response } from 'express';

import { handleErrorInController } from '../errors/error.js';
import { Organizer } from '../Model/Organizer.js';
import { PrizeService } from '../service/Prize.js';
import { PrizeNotificationsService } from '../service/PrizeNotifications.js';
import {
  PrizeCreateZSchema,
  PrizeSourceLinkZSchema,
  PrizeStartZSchema,
  PrizeUpdateZSchema,
} from '../utils/deserialization/prize.js';

/**
 * Контроллер розыгрышей призов.
 */
export class PrizeController {
  private prizeService: PrizeService = new PrizeService();
  private prizeNotificationsService: PrizeNotificationsService =
    new PrizeNotificationsService();

  /**
   * Разбор ссылки на источник розыгрыша (заезд, этап серии, генеральная классификация).
   */
  public parseSource = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      const result = PrizeSourceLinkZSchema.safeParse(req.body);

      if (!result.success) {
        return this.sendValidationError(res, result.error.flatten());
      }

      const response = await this.prizeService.parseSource(result.data.link);

      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Список розыгрышей призов организатора.
   */
  public getAll = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      // id авторизованного пользователя, который делает запрос.
      const { userId } = req.params;

      // Проверка, что запрос происходит от Организатора.
      const organizerId = await this.checkOrganizer(userId);

      const response = await this.prizeService.getAll({ organizerId });

      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Все розыгрыши призов от всех организаторов (публичный запрос).
   */
  public getAllPublic = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      const page = Number(req.query.page) || 1;
      const docsOnPage = Number(req.query.docsOnPage) || 20;

      const response = await this.prizeService.getAllPublic({ page, docsOnPage });

      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Розыгрыши призов по заезду (публичный запрос).
   */
  public getByEvent = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      const eventId = Number(req.params.eventId);

      if (!Number.isInteger(eventId) || eventId <= 0) {
        throw new Error(`eventId: "${req.params.eventId}" НЕ является числом`);
      }

      const response = await this.prizeService.getByEvent({ eventId });

      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Розыгрыши призов по этапу серии (публичный запрос).
   */
  public getByStage = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      const { urlSlug } = req.params;
      const stageOrder = Number(req.params.stageOrder);

      if (!urlSlug) {
        throw new Error('Не получен urlSlug серии');
      }

      if (!Number.isInteger(stageOrder) || stageOrder <= 0) {
        throw new Error(`stageOrder: "${req.params.stageOrder}" НЕ является числом`);
      }

      const response = await this.prizeService.getByStage({ urlSlug, stageOrder });

      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Розыгрыши призов по генеральной классификации серии (публичный запрос).
   */
  public getByGc = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      const { urlSlug } = req.params;

      if (!urlSlug) {
        throw new Error('Не получен urlSlug серии');
      }

      const response = await this.prizeService.getByGc({ urlSlug });

      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Создание розыгрыша приза.
   */
  public post = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      // id авторизованного пользователя, который делает запрос.
      const { userId } = req.params;

      // Проверка, что запрос происходит от Организатора.
      const organizerId = await this.checkOrganizer(userId);

      const result = PrizeCreateZSchema.safeParse(req.body);

      if (!result.success) {
        return this.sendValidationError(res, result.error.flatten());
      }

      const { link, prizeName, prizeUrl, quantity, rules } = result.data;

      const response = await this.prizeService.create({
        organizerId,
        userId,
        link,
        prizeName,
        prizeUrl: prizeUrl ?? null,
        quantity,
        rules: rules ?? null,
      });

      return res.status(201).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Обновление розыгрыша приза: название приза, ссылка на приз, количество призов.
   */
  public update = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      // id авторизованного пользователя, который делает запрос.
      const { userId, prizeId } = req.params;

      // Проверка, что запрос происходит от Организатора.
      const organizerId = await this.checkOrganizer(userId);

      this.checkPrizeId(prizeId);

      const result = PrizeUpdateZSchema.safeParse(req.body);

      if (!result.success) {
        return this.sendValidationError(res, result.error.flatten());
      }

      const response = await this.prizeService.update({
        organizerId,
        prizeId,
        ...result.data,
      });

      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Запуск розыгрыша приза (рандомайзер).
   */
  public start = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      // id авторизованного пользователя, который делает запрос.
      const { userId, prizeId } = req.params;

      // Проверка, что запрос происходит от Организатора.
      const organizerId = await this.checkOrganizer(userId);

      this.checkPrizeId(prizeId);

      const result = PrizeStartZSchema.safeParse(req.body);

      if (!result.success) {
        return this.sendValidationError(res, result.error.flatten());
      }

      const response = await this.prizeService.start({
        organizerId,
        userId,
        prizeId,
        ...result.data,
      });

      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Утверждение результатов розыгрыша приза.
   */
  public approve = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      // id авторизованного пользователя, который делает запрос.
      const { userId, prizeId } = req.params;

      // Проверка, что запрос происходит от Организатора.
      const organizerId = await this.checkOrganizer(userId);

      this.checkPrizeId(prizeId);

      const response = await this.prizeService.approve({ organizerId, userId, prizeId });

      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Оповещение победителей розыгрыша: сервисное сообщение на сайте (websocket) и письмо на email.
   */
  public sendNotifications = async (
    req: Request,
    res: Response
  ): Promise<Response | void> => {
    try {
      // id авторизованного пользователя, который делает запрос.
      const { userId, prizeId } = req.params;

      // Проверка, что запрос происходит от Организатора.
      const organizerId = await this.checkOrganizer(userId);

      this.checkPrizeId(prizeId);

      const response = await this.prizeNotificationsService.sendWinners({
        prizeId,
        organizerId,
      });

      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Удаление розыгрыша приза.
   */
  public deletePrize = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      // id авторизованного пользователя, который делает запрос.
      const { userId, prizeId } = req.params;

      // Проверка, что запрос происходит от Организатора.
      const organizerId = await this.checkOrganizer(userId);

      this.checkPrizeId(prizeId);

      const response = await this.prizeService.deletePrize({ organizerId, prizeId });

      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Проверка, что запрос происходит от Организатора.
   */
  private checkOrganizer = async (userId: string): Promise<Types.ObjectId> => {
    if (!mongoose.isValidObjectId(userId)) {
      throw new Error(`userId: "${userId}" НЕ является валидным ObjectId`);
    }

    const organizerDB = await Organizer.findOne({ creator: userId }, { _id: true }).lean<{
      _id: Types.ObjectId;
    }>();

    if (!organizerDB) {
      throw new Error('Вы не являетесь организатором заездов!');
    }

    return organizerDB._id;
  };

  /**
   * Проверка, что prizeId является валидным ObjectId.
   */
  private checkPrizeId = (prizeId: string | undefined): void => {
    if (!prizeId) {
      throw new Error('Не получен prizeId');
    }

    if (!mongoose.isValidObjectId(prizeId)) {
      throw new Error(`prizeId: "${prizeId}" НЕ является валидным ObjectId`);
    }
  };

  /**
   * Ответ с ошибкой валидации тела запроса.
   */
  private sendValidationError = (
    res: Response,
    errors: {
      fieldErrors: Record<string, string[] | undefined>;
      formErrors: string[];
    }
  ): Response =>
    res.status(400).json({
      message: 'Ошибка валидации',
      errors: { ...errors.fieldErrors, formErrors: errors.formErrors },
    });
}
