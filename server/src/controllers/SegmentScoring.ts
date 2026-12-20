import { Request, Response } from 'express';

import { handleErrorInController } from '../errors/error.js';
import { SeriesSegmentScoringService } from '../service/series/segment-scoring/SeriesSegmentScoringService.js';
import { SeriesSegmentScoringStageSegmentsService } from '../service/series/segment-scoring/SeriesSegmentScoringStageSegments.js';
import {
  getRequestedOrganizerId,
  resolveOrganizerId,
} from '../service/organizer/access.js';
import { NSeriesModel } from '../Model/NSeries.js';
import { SegmentPointsTableModel } from '../Model/SegmentPointsTable.js';
import { loggingSeriesAction, getLogActor } from '../logger/logger-admin-entities.js';
import { SegmentScoringZSchema } from '../utils/deserialization/series/segment-scoring.js';

/**
 * Контроллер сегментных зачётов серии (спринт/гора × мужчины/женщины).
 */
export class SegmentScoringController {
  private service = new SeriesSegmentScoringService();
  private stageSegmentsService = new SeriesSegmentScoringStageSegmentsService();

  /**
   * Сегменты этапов серии (по маршрутам заездов) для выбора в настройках зачётов.
   */
  public getStageSegments = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      const { seriesId } = req.params;
      await this.checkSeriesAccess(req, seriesId);

      const stages = await this.stageSegmentsService.getStageSegments({ seriesId });

      res.status(200).json({ stages });
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Получить настройки сегментных зачётов серии.
   */
  public get = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      const { seriesId } = req.params;
      const organizerId = await this.checkSeriesAccess(req, seriesId);

      const settings = await this.service.getSettings({ seriesId });
      res.status(200).json({ settings, organizerId: String(organizerId) });
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Сохранить настройки сегментных зачётов серии и пересчитать зачёты.
   */
  public save = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      const seriesId = String(req.body?.seriesId ?? '');
      const organizerId = await this.checkSeriesAccess(req, seriesId);

      const parsed = SegmentScoringZSchema.safeParse(req.body);
      if (!parsed.success) {
        return res
          .status(400)
          .json({ message: parsed.error.issues.map((i) => i.message).join(', ') });
      }

      // Таблица очков, если выбрана, должна принадлежать организатору.
      if (parsed.data.pointsTable) {
        const table = await SegmentPointsTableModel.findOne({
          _id: parsed.data.pointsTable,
          organizer: organizerId,
        }).lean();
        if (!table) {
          return res.status(400).json({ message: 'Таблица очков сегментов не найдена' });
        }
      }

      const settings = await this.service.saveSettings({
        seriesId,
        pointsTable: parsed.data.pointsTable ?? null,
        stages: parsed.data.stages,
      });

      // Пересчёт очков по сохранённым настройкам.
      await this.service.recalculateSeries({ seriesId });

      await loggingSeriesAction({
        seriesId,
        actor: getLogActor(req),
        description: 'updateSeriesSegmentScoring',
        details: {
          stages: parsed.data.stages.map((s) => ({
            order: s.order,
            segments: s.segments.map((seg) => ({
              segmentId: seg.segmentId,
              mode: seg.mode,
              attempts: seg.attempts.map((a) => a.attempt),
            })),
          })),
          pointsTable: parsed.data.pointsTable ?? null,
        },
      });

      res.status(200).json({ settings, message: 'Настройки сегментных зачётов сохранены' });
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Пересчитать сегментные зачёты серии.
   */
  public recalculate = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      const seriesId = String(req.body?.seriesId ?? '');
      await this.checkSeriesAccess(req, seriesId);

      await this.service.recalculateSeries({ seriesId });

      res.status(200).json({ message: 'Сегментные зачёты пересчитаны' });
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Таблицы сегментных зачётов: по этапу (колонки — сегменты) или генеральный
   * (колонки — номера этапов).
   */
  public getStandings = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      const { seriesId } = req.params;
      await this.checkSeriesAccess(req, seriesId);

      const stageOrderParam = req.query.stageOrder;
      const stageOrder =
        typeof stageOrderParam === 'string' && /^\d+$/.test(stageOrderParam)
          ? Number(stageOrderParam)
          : undefined;

      const standings = await this.service.getStandings({ seriesId, stageOrder });

      res.status(200).json(standings);
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Проверка доступа: пользователь — организатор серии.
   */
  private async checkSeriesAccess(req: Request, seriesId: string) {
    const { userId } = req.params;
    const organizerId = await resolveOrganizerId({
      userId,
      requestedOrganizerId: getRequestedOrganizerId(req),
    });

    const series = await NSeriesModel.findOne(
      { _id: seriesId, organizer: organizerId },
      { _id: true }
    ).lean();

    if (!series) {
      throw new Error(
        `У вас нет прав для изменения серии с _id: "${seriesId}". Так как вы не являетесь Организатором данной Серии!`
      );
    }

    return organizerId;
  }
}
