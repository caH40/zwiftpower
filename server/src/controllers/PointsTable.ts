import mongoose, { Types } from 'mongoose';
import { Request, Response } from 'express';

import { Organizer } from '../Model/Organizer.js';
import { RacePointsTableService } from '../service/RacePointsTableService.js';
import { handleErrorInController } from '../errors/error.js';

// types
import { TRacePointsRule } from '../types/points.types.js';

type TPointsTableBody = {
  name?: unknown;
  description?: unknown;
  rules?: unknown;
  fallbackPoints?: unknown;
};

/**
 * Контроллер таблиц начисления очков за занятое место.
 */
export class PointsTableController {
  private pointsTableService = new RacePointsTableService();

  /**
   * Список таблиц организатора.
   */
  public getAll = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      const organizerId = await this.getOrganizerId(req.params.userId);
      const tables = await this.pointsTableService.getAll(organizerId);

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
      const organizerId = await this.getOrganizerId(req.params.userId);
      const data = this.parseBody(req.body);

      const table = await this.pointsTableService.create(organizerId, data);

      return res.status(201).json({ table });
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Обновление таблицы.
   */
  public update = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      const organizerId = await this.getOrganizerId(req.params.userId);
      const tableId = this.checkTableId(req.params.tableId);
      const data = this.parseBody(req.body);

      const table = await this.pointsTableService.update(organizerId, tableId, data);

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
      const organizerId = await this.getOrganizerId(req.params.userId);
      const tableId = this.checkTableId(req.params.tableId);

      const isDeleted = await this.pointsTableService.delete(organizerId, tableId);

      if (!isDeleted) {
        throw new Error('Таблица не найдена');
      }

      return res.status(200).json({ message: 'Таблица удалена' });
    } catch (error) {
      handleErrorInController(res, error);
    }
  };

  /**
   * Проверка, что пользователь является организатором, и получение его _id.
   */
  private getOrganizerId = async (userId?: string): Promise<Types.ObjectId> => {
    if (!userId || !mongoose.isValidObjectId(userId)) {
      throw new Error('Не получен идентификатор организатора');
    }

    const organizer = await Organizer.findOne({ creator: userId }, { _id: true }).lean<{
      _id: Types.ObjectId;
    }>();

    if (!organizer) {
      throw new Error('Вы не являетесь организатором заездов!');
    }

    return organizer._id;
  };

  /**
   * Проверка tableId.
   */
  private checkTableId = (tableId?: string): string => {
    if (!tableId || !mongoose.isValidObjectId(tableId)) {
      throw new Error('Не получен идентификатор таблицы');
    }

    return tableId;
  };

  /**
   * Валидация и подготовка тела запроса.
   */
  private parseBody(body: TPointsTableBody) {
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
