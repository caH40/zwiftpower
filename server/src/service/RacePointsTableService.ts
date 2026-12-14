import { Types } from 'mongoose';

import { RacePointsTableModel } from '../Model/RacePointsTable.js';

// types
import { TRacePointsRule, TRacePointsTable } from '../types/points.types.js';

type TRacePointsTableInput = {
  name: string;
  description?: string | null;
  rules: TRacePointsRule[];
  fallbackPoints?: number | null;
};

const sortRules = (rules: TRacePointsRule[]): TRacePointsRule[] =>
  [...rules].sort((a, b) => a.place - b.place);

/**
 * Работа с таблицами начисления очков за занятое место.
 */
export class RacePointsTableService {
  /**
   * Все таблицы организатора.
   */
  async getAll(organizerId: Types.ObjectId): Promise<TRacePointsTable[]> {
    return RacePointsTableModel.find({ organizer: organizerId })
      .sort({ createdAt: -1 })
      .lean<TRacePointsTable[]>();
  }

  /**
   * Таблица по _id.
   */
  async getById(tableId: string): Promise<TRacePointsTable | null> {
    return RacePointsTableModel.findById(tableId).lean<TRacePointsTable | null>();
  }

  /**
   * Создание таблицы.
   */
  async create(
    organizerId: Types.ObjectId,
    data: TRacePointsTableInput
  ): Promise<TRacePointsTable> {
    const table = await RacePointsTableModel.create({
      ...data,
      rules: sortRules(data.rules),
      organizer: organizerId,
    });

    return table.toObject() as TRacePointsTable;
  }

  /**
   * Обновление таблицы организатора.
   */
  async update(
    organizerId: Types.ObjectId,
    tableId: string,
    data: TRacePointsTableInput
  ): Promise<TRacePointsTable | null> {
    return RacePointsTableModel.findOneAndUpdate(
      { _id: tableId, organizer: organizerId },
      { $set: { ...data, rules: sortRules(data.rules) } },
      { new: true, runValidators: true }
    ).lean<TRacePointsTable | null>();
  }

  /**
   * Удаление таблицы организатора.
   */
  async delete(organizerId: Types.ObjectId, tableId: string): Promise<boolean> {
    const result = await RacePointsTableModel.deleteOne({
      _id: tableId,
      organizer: organizerId,
    });

    return result.deletedCount === 1;
  }
}
