import { Segment } from '../Model/Segment.js';

// types
import { TSegment } from '../types/model.interface.js';

/** Документ сегмента для сохранения в БД (без служебных полей Mongo). */
export type TSegmentForSave = Omit<TSegment, '_id' | 'createdAt' | 'updatedAt'>;

/**
 * Репозиторий справочника сегментов Zwift.
 */
export class SegmentRepository {
  /**
   * Все сегменты справочника.
   *
   * @returns {Promise<TSegment[]>} Сегменты.
   */
  async getAll(): Promise<TSegment[]> {
    return Segment.find({}).sort({ order: 1 }).lean<TSegment[]>();
  }

  /**
   * Время последнего обновления справочника.
   *
   * @returns {Promise<number | null>} Метка времени (мс) или null, если справочник пуст.
   */
  async getLastUpdatedAt(): Promise<number | null> {
    const segmentDB = await Segment.findOne({}, { updatedAt: true })
      .sort({ updatedAt: -1 })
      .lean<{ updatedAt?: Date }>();

    const updatedAt = segmentDB?.updatedAt;

    return updatedAt ? new Date(updatedAt).getTime() : null;
  }

  /**
   * Есть ли в справочнике сегменты без деталей (дистанция, тип).
   * Нужно для обновления справочника после добавления новых полей.
   *
   * @returns {Promise<boolean>} true, если детали есть не у всех сегментов.
   */
  async hasMissingDetails(): Promise<boolean> {
    const count = await Segment.countDocuments({
      $or: [{ distanceInKilometers: { $exists: false } }, { type: { $exists: false } }],
    });

    return count > 0;
  }

  /**
   * Сегменты, встречающиеся на указанных маршрутах.
   *
   * @param {number[]} routeIds - Id маршрутов Zwift.
   * @returns {Promise<TSegment[]>} Сегменты.
   */
  async getByRouteIds(routeIds: number[]): Promise<TSegment[]> {
    if (!routeIds.length) {
      return [];
    }

    return Segment.find({ onRoutes: { $in: routeIds } })
      .sort({ order: 1 })
      .lean<TSegment[]>();
  }

  /**
   * Полная замена справочника сегментов.
   *
   * @param {TSegmentForSave[]} segments - Сегменты из API Zwift.
   */
  async replaceAll(segments: TSegmentForSave[]): Promise<void> {
    if (!segments.length) {
      return;
    }

    await Segment.bulkWrite(
      segments.map((segment) => ({
        updateOne: {
          filter: { id: segment.id },
          update: { $set: segment },
          upsert: true,
        },
      })),
      { ordered: false }
    );

    await Segment.deleteMany({ id: { $nin: segments.map((segment) => segment.id) } });
  }
}
