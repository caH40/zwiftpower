import mongoose, { Types } from 'mongoose';
import { Request, Response } from 'express';

import { SegmentPointsTableModel } from '../Model/SegmentPointsTable.js';
import { handleErrorInController } from '../errors/error.js';
import {
  getRequestedOrganizerId,
  resolveOrganizerId,
} from '../service/organizer/access.js';
import { TRacePointsRule } from '../types/points.types.js';

type TPointTableBody = {
  name?: unknown;
  description?: unknown;
  rules?: unknown;
  fallbackPoints?: unknown;
};

/**
 * Контроллер таблиц начисления очков за место на сегменте.
 * Таблица общая для всех сегментных зачётов (спринт/гора × мужчины/женщины).
 */
export class SegmentPointsTableController {
  /**
   * Список таблиц организатора.
   */
  public getAll = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      const organizerId = await this.getOrganizerId(
        req.params.userId,
        getRequestedOrganizerId(req)
      );

      const tables = await SegmentPointsTableModel.find({ organizer: organizerId })
        .sort({ createdAt: -1 })
        .lean();

      return res.status(200).json({ tables });
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Создание таблицы.
   */
  public create = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      const organizerId = await this.getOrganizerId(
        req.params.userId,
        getRequestedOrganizerId(req)
      );
      const data = this.parseBody(req.body);

      const table = await SegmentPointsTableModel.create({
        ...data,
        organizer: organizerId,
      });

      return res.status(201).json({ table: table.toObject() });
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Обновление таблицы.
   */
  public update = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      const organizerId = await this.getOrganizerId(
        req.params.userId,
        getRequestedOrganizerId(req)
      );
      const tableId = this.checkTableId(req.params.tableId);
      const data = this.parseBody(req.body);

      const table = await SegmentPointsTableModel.findOneAndUpdate(
        { _id: tableId, organizer: organizerId },
        { $set: data },
        { new: true, runValidators: true }
      ).lean();

      if (!table) {
        throw new Error('Таблица не найдена');
      }

      return res.status(200).json({ table });
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Удаление таблицы.
   */
  public delete = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      const organizerId = await this.getOrganizerId(
        req.params.userId,
        getRequestedOrganizerId(req)
      );
      const tableId = this.checkTableId(req.params.tableId);

      const result = await SegmentPointsTableModel.deleteOne({
        _id: tableId,
        organizer: organizerId,
      });

      if (result.deletedCount !== 1) {
        throw new Error('Таблица не найдена');
      }

      return res.status(200).json({ message: 'Таблица удалена' });
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  private getOrganizerId = async (
    userId?: string,
    requestedOrganizerId?: string
  ): Promise<Types.ObjectId> => {
    return resolveOrganizerId({ userId, requestedOrganizerId });
  };

  private checkTableId = (tableId?: string): string => {
    if (!tableId || !mongoose.isValidObjectId(tableId)) {
      throw new Error('Не получен идентификатор таблицы');
    }

    return tableId;
  };

  private parseBody(body: TPointTableBody) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';

    if (!name || name.length > 100) {
      throw new Error('Название таблицы должно быть от 1 до 100 символов');
    }

    const description =
      typeof body.description === 'string' && body.description.trim()
        ? body.description.trim()
        : null;

    if (description && description.length > 500) {
      throw new Error('Описание не должно превышать 500 символов');
    }

    if (!Array.isArray(body.rules) || body.rules.length === 0) {
      throw new Error('Добавьте хотя бы одно место');
    }

    const places = new Set<number>();
    const rules: TRacePointsRule[] = body.rules.map((item, index) => {
      if (!item || typeof item !== 'object') {
        throw new Error(`Некорректное правило №${index + 1}`);
      }

      const { place, points } = item as { place?: unknown; points?: unknown };

      if (!Number.isInteger(place) || (place as number) <= 0) {
        throw new Error(`Некорректное место в правиле №${index + 1}`);
      }

      if (places.has(place as number)) {
        throw new Error(`Место ${place} указано несколько раз`);
      }

      if (typeof points !== 'number' || !Number.isFinite(points) || points < 0) {
        throw new Error(`Некорректные очки в правиле №${index + 1}`);
      }

      places.add(place as number);

      return { place: place as number, points };
    });

    const fallbackPoints =
      body.fallbackPoints === null ||
      body.fallbackPoints === undefined ||
      body.fallbackPoints === ''
        ? null
        : Number(body.fallbackPoints);

    if (
      fallbackPoints !== null &&
      (!Number.isFinite(fallbackPoints) || fallbackPoints < 0)
    ) {
      throw new Error('Некорректное значение очков для остальных мест');
    }

    return {
      name,
      description,
      rules: rules.sort((a, b) => a.place - b.place),
      fallbackPoints,
    };
  }
}
