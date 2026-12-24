import { Request, Response } from 'express';

import { handleErrorInController } from '../errors/error.js';
import {
  UpdateSeriesGCSchema,
  UpdateStageResultsSchema,
} from '../utils/deserialization/seriesResultsController.js';
import { CategoryZSchema } from '../utils/deserialization/series/category.js';
import { SeriesOrganizerController } from './SeriesOrganizer.js';
import { getRequestedOrganizerId } from '../service/organizer/access.js';
import { SeriesStageProtocolManager } from '../service/series/SeriesStageProtocolManager.js';
import { SeriesGCManager } from '../service/series/SeriesGCManager.js';
import { SeriesSegmentScoringService } from '../service/series/segment-scoring/SeriesSegmentScoringService.js';
import { SeriesCategoryService } from '../service/series/category/SeriesCategory.js';
import { TimePenaltyZSchema } from '../utils/deserialization/series/timePenalty.js';
import { SeriesTimePenalty } from '../service/series/edit-result/SeriesTimePenalty.js';
import { FinishTimeCorrectionZSchema } from '../utils/deserialization/series/finishTimeCorrection.js';
import { SeriesFinishTimeCorrection } from '../service/series/edit-result/SeriesFinishTimeCorrection.js';
import { AddStageResultZSchema } from '../utils/deserialization/series/addStageResult.js';
import { SeriesAddStageResult } from '../service/series/edit-result/SeriesAddStageResult.js';
import { handleSafeParseErrors } from '../utils/zod.js';
import { SeriesDeleteStageResult } from '../service/series/edit-result/SeriesDeleteStageResult.js';
import { DeleteStageResultZSchema } from '../utils/deserialization/series/deleteStageResult.js';
import {
  RemoveDisqualificationZSchema,
  SetDisqualificationZSchema,
} from '../utils/deserialization/series/disqualification.js';
import { SeriesDisqualification } from '../service/series/edit-result/SeriesDisqualification.js';
import { StageResultModel } from '../Model/StageResult.js';
import { getLogActor, loggingSeriesAction } from '../logger/logger-admin-entities.js';

async function getStageResultLogInfo(stageResultId: string) {
  return StageResultModel.findById(stageResultId, {
    series: true,
    order: true,
    eventId: true,
    profileId: true,
    category: true,
    profileData: true,
    timePenalty: true,
    finishTimeCorrection: true,
    disqualification: true,
  }).lean<{
    series?: unknown;
    order?: number;
    eventId?: number;
    profileId?: number;
    category?: string | null;
    profileData?: { firstName?: string; lastName?: string };
    timePenalty?: unknown;
    finishTimeCorrection?: unknown;
    disqualification?: unknown;
  }>();
}

function getStageResultRiderName(
  info?: { profileData?: { firstName?: string; lastName?: string } } | null
): string | undefined {
  if (!info?.profileData) {
    return undefined;
  }

  return (
    [info.profileData.firstName, info.profileData.lastName].filter(Boolean).join(' ').trim() ||
    undefined
  );
}

/**
 * Класс управления результатами серий.
 */
export class SeriesStageProtocolManagerController {
  constructor() {}

  /**
   * Получает список всех серий заездов.
   * @param {Request} req - Запрос Express.
   * @param {Response} res - Ответ Express.
   * @returns {Promise<Response>} JSON-ответ с сериями.
   */
  public updateResultsFromZwift = async (
    req: Request,
    res: Response
  ): Promise<Response | void> => {
    try {
      // Десериализация и валидация входных данных.
      const { seriesId, stageOrder } = UpdateStageResultsSchema.parse(req.body);

      const protocolManager = new SeriesStageProtocolManager(seriesId);

      // Вызов сервиса.
      const response = await protocolManager.updateStageProtocolAndGC(stageOrder);

      await loggingSeriesAction({
        seriesId,
        actor: getLogActor(req),
        description: 'updateSeriesStageResults',
        details: { stageOrder },
      });

      // Возврат успешного ответа.
      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Обновление генеральной классификации.
   */
  public updateGC = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      // Десериализация и валидация входных данных.
      const { seriesId } = UpdateSeriesGCSchema.parse(req.body);

      const gCManager = new SeriesGCManager(seriesId);
      const response = await gCManager.recalculateGCWithAllStages();

      // Обновление генеральной классификации также обновляет категории райдеров
      // в таблицах сегментных зачётов.
      await new SeriesSegmentScoringService().recalculateSeries({ seriesId });

      await loggingSeriesAction({
        seriesId,
        actor: getLogActor(req),
        description: 'updateSeriesGC',
      });

      // Возврат успешного ответа.
      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Изменение категории райдера в заезде.
   * @param {Request} req - Запрос Express.
   * @param {Response} res - Ответ Express.
   * @returns {Promise<Response>} JSON-ответ с сериями.
   */
  public modifyCategory = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      // id авторизованного пользователя, который делает запрос.
      const userId = req.user?.id;
      const result = CategoryZSchema.safeParse({ ...req.body, userId });

      if (!result.success) {
        return res.status(400).json({ errors: result.error.format() });
      }

      const { userId: moderator, seriesId, stageResultId, value, reason } = result.data;

      // Проверка, что запрос происходит от Организатора.
      const seriesController = new SeriesOrganizerController();
    await seriesController.checkOrganizer(moderator, getRequestedOrganizerId(req));

      // Вызов сервиса.
      const categoryService = new SeriesCategoryService(seriesId);
      const stageResultInfo = await getStageResultLogInfo(stageResultId);
      const response = await categoryService.modifyCategory({
        moderator: moderator.toString(),
        stageResultId,
        value,
        reason,
      });

      await loggingSeriesAction({
        seriesId,
        actor: getLogActor(req),
        description: 'modifySeriesResultCategory',
        details: {
          stageOrder: stageResultInfo?.order,
          stageEventId: stageResultInfo?.eventId,
          stageResultId,
          profileId: stageResultInfo?.profileId,
          riderName: getStageResultRiderName(stageResultInfo),
          oldCategory: stageResultInfo?.category ?? null,
          value,
          reason,
        },
      });

      // Возврат успешного ответа.
      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Изменение временного штрафа райдера в заезде.
   * @param {Request} req - Запрос Express.
   * @param {Response} res - Ответ Express.
   * @returns {Promise<Response>} JSON-ответ с сериями.
   */
  public modifyTimePenalty = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      // id авторизованного пользователя, который делает запрос.
      const userId = req.user?.id;

      const result = TimePenaltyZSchema.safeParse({ ...req.body, userId });

      if (!result.success) {
        return res.status(400).json({ errors: result.error.format() });
      }

      const { userId: moderator, seriesId, stageResultId, timePenalty } = result.data;

      // Проверка, что запрос происходит от Организатора.
      const seriesController = new SeriesOrganizerController();
    await seriesController.checkOrganizer(moderator, getRequestedOrganizerId(req));

      // Вызов сервиса.
      const timePenaltyService = new SeriesTimePenalty();
      const stageResultInfo = await getStageResultLogInfo(stageResultId);
      const response = await timePenaltyService.modify({
        seriesId,
        stageResultId,
        timePenalty,
      });

      await loggingSeriesAction({
        seriesId,
        actor: getLogActor(req),
        description: 'modifySeriesResultTimePenalty',
        details: {
          stageOrder: stageResultInfo?.order,
          stageEventId: stageResultInfo?.eventId,
          stageResultId,
          profileId: stageResultInfo?.profileId,
          riderName: getStageResultRiderName(stageResultInfo),
          oldTimePenalty: stageResultInfo?.timePenalty ?? null,
          timePenalty: timePenalty.map((penalty) => ({
            timeInMilliseconds: penalty.timeInMilliseconds,
            reason: penalty.reason,
          })),
        },
      });

      // Возврат успешного ответа.
      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Корректировка финишного времени райдера в заезде.
   */
  public modifyFinishTimeCorrection = async (
    req: Request,
    res: Response
  ): Promise<Response | void> => {
    try {
      // id авторизованного пользователя, который делает запрос.
      const userId = req.user?.id;

      const result = FinishTimeCorrectionZSchema.safeParse({ ...req.body, userId });

      if (!result.success) {
        return res.status(400).json({ message: handleSafeParseErrors(result.error) });
      }

      const {
        userId: moderator,
        seriesId,
        stageResultId,
        timeInMilliseconds,
        reason,
      } = result.data;

      // Проверка, что запрос происходит от Организатора.
      const seriesController = new SeriesOrganizerController();
      await seriesController.checkOrganizer(moderator, getRequestedOrganizerId(req));

      const stageResultInfo = await getStageResultLogInfo(stageResultId);
      const service = new SeriesFinishTimeCorrection();
      const response = await service.modify({
        seriesId,
        stageResultId,
        timeInMilliseconds,
        reason,
        moderatorId: moderator,
      });

      await loggingSeriesAction({
        seriesId,
        actor: getLogActor(req),
        description: 'modifySeriesResultFinishTimeCorrection',
        details: {
          stageOrder: stageResultInfo?.order,
          stageEventId: stageResultInfo?.eventId,
          stageResultId,
          profileId: stageResultInfo?.profileId,
          riderName: getStageResultRiderName(stageResultInfo),
          oldFinishTimeCorrection: stageResultInfo?.finishTimeCorrection ?? null,
          timeInMilliseconds,
          reason,
        },
      });

      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Изменение временного штрафа райдера в заезде.
   * @param {Request} req - Запрос Express.
   * @param {Response} res - Ответ Express.
   * @returns {Promise<Response>} JSON-ответ с сериями.
   */
  public addStageResult = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      // id авторизованного пользователя, который делает запрос.
      const userId = req.user?.id;

      const result = AddStageResultZSchema.safeParse({ ...req.body, userId });

      if (!result.success) {
        return res.status(400).json({ message: handleSafeParseErrors(result.error) });
      }

      // Проверка, что запрос происходит от Организатора.
      const seriesController = new SeriesOrganizerController();
    await seriesController.checkOrganizer(result.data.userId, getRequestedOrganizerId(req));

      const { userId: moderatorId, ...newResult } = result.data;

      // Вызов сервиса.
      const seriesAddStageResult = new SeriesAddStageResult();
      const response = await seriesAddStageResult.add({ moderatorId, ...newResult });

      await loggingSeriesAction({
        seriesId: result.data.seriesId,
        actor: getLogActor(req),
        description: 'addSeriesResult',
        details: {
          stageOrder: newResult.stageOrder,
          stageEventId: newResult.eventId,
          profileId: newResult.profileId,
          riderName: [newResult.firstName, newResult.lastName].filter(Boolean).join(' ').trim(),
          category: newResult.category,
          durationInMilliseconds: newResult.durationInMilliseconds,
        },
      });

      // Возврат успешного ответа.
      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Изменение временного штрафа райдера в заезде.
   * @param {Request} req - Запрос Express.
   * @param {Response} res - Ответ Express.
   * @returns {Promise<Response>} JSON-ответ с сериями.
   */
  public deleteStageResult = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      // id авторизованного пользователя, который делает запрос.
      const userId = req.user?.id;

      const result = DeleteStageResultZSchema.safeParse({ ...req.body, userId });

      if (!result.success) {
        return res.status(400).json({ message: handleSafeParseErrors(result.error) });
      }

      // Проверка, что запрос происходит от Организатора.
      const seriesController = new SeriesOrganizerController();
    await seriesController.checkOrganizer(result.data.userId, getRequestedOrganizerId(req));

      // Вызов сервиса.
      const stageResultInfo = await getStageResultLogInfo(result.data.resultId);
      const seriesAddStageResult = new SeriesDeleteStageResult();
      const response = await seriesAddStageResult.delete(result.data.resultId);

      await loggingSeriesAction({
        seriesId: String(stageResultInfo?.series ?? ''),
        actor: getLogActor(req),
        description: 'deleteSeriesResult',
        details: {
          stageOrder: stageResultInfo?.order,
          stageEventId: stageResultInfo?.eventId,
          stageResultId: result.data.resultId,
          profileId: stageResultInfo?.profileId,
          riderName: getStageResultRiderName(stageResultInfo),
          category: stageResultInfo?.category ?? null,
        },
      });

      // Возврат успешного ответа.
      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Установка дисквалификации.
   * @param {Request} req - Запрос Express.
   * @param {Response} res - Ответ Express.
   * @returns {Promise<Response>} JSON-ответ с сериями.
   */
  setDisqualification = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      // id авторизованного пользователя, который делает запрос.
      const userId = req.user?.id;

      const result = SetDisqualificationZSchema.safeParse({ ...req.body, userId });

      if (!result.success) {
        return res.status(400).json({ message: handleSafeParseErrors(result.error) });
      }

      // Проверка, что запрос происходит от Организатора.
      const seriesController = new SeriesOrganizerController();
    await seriesController.checkOrganizer(result.data.userId, getRequestedOrganizerId(req));

      // Вызов сервиса.
      const seriesDisqualification = new SeriesDisqualification();
      const stageResultInfo = await getStageResultLogInfo(result.data.resultId);
      const response = await seriesDisqualification.set(result.data);

      await loggingSeriesAction({
        seriesId: String(stageResultInfo?.series ?? ''),
        actor: getLogActor(req),
        description: 'setSeriesDisqualification',
        details: {
          stageOrder: stageResultInfo?.order,
          stageEventId: stageResultInfo?.eventId,
          stageResultId: result.data.resultId,
          profileId: stageResultInfo?.profileId,
          riderName: getStageResultRiderName(stageResultInfo),
          oldDisqualification: stageResultInfo?.disqualification ?? null,
          label: result.data.disqualification?.label,
          reason: result.data.disqualification?.reason,
        },
      });

      // Возврат успешного ответа.
      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Снятие дисквалификации.
   * @param {Request} req - Запрос Express.
   * @param {Response} res - Ответ Express.
   * @returns {Promise<Response>} JSON-ответ с сериями.
   */
  removeDisqualification = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      // id авторизованного пользователя, который делает запрос.
      const userId = req.user?.id;

      const result = RemoveDisqualificationZSchema.safeParse({ ...req.body, userId });

      if (!result.success) {
        return res.status(400).json({ message: handleSafeParseErrors(result.error) });
      }

      // Проверка, что запрос происходит от Организатора.
      const seriesController = new SeriesOrganizerController();
    await seriesController.checkOrganizer(result.data.userId, getRequestedOrganizerId(req));

      // Вызов сервиса.
      const seriesDisqualification = new SeriesDisqualification();
      const stageResultInfo = await getStageResultLogInfo(result.data.resultId);
      const response = await seriesDisqualification.remove(result.data.resultId);

      await loggingSeriesAction({
        seriesId: String(stageResultInfo?.series ?? ''),
        actor: getLogActor(req),
        description: 'removeSeriesDisqualification',
        details: {
          stageOrder: stageResultInfo?.order,
          stageEventId: stageResultInfo?.eventId,
          stageResultId: result.data.resultId,
          profileId: stageResultInfo?.profileId,
          riderName: getStageResultRiderName(stageResultInfo),
          oldDisqualification: stageResultInfo?.disqualification ?? null,
        },
      });

      // Возврат успешного ответа.
      return res.status(200).json(response);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };
}
