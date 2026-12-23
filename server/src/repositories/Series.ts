import { Types } from 'mongoose';
import { NSeriesModel } from '../Model/NSeries.js';
import { LogsAdmin } from '../Model/LogsAdmin.js';
import { descriptionLogsAdmins } from '../assets/logs/admins.js';

// types
import { TSeries } from '../types/model.interface.js';
import {
  TSeriesAllPublicResponseDB,
  TSeriesOnePublicResponseDB,
  TStagesPublicResponseDB,
} from '../types/mongodb-response.types.js';
import { StageResultModel } from '../Model/StageResult.js';
import { getOrThrow } from '../utils/getOrThrow.js';

export type TSeriesCategoryChangeLog = {
  date?: number;
  userId?: string;
  details?: {
    stageOrder?: number;
    profileId?: number;
    oldCategory?: string | null;
    value?: string | null;
    reason?: string;
  };
};

export class SeriesRepository {
  /**
   * Для TourGCManager.update.
   * По seriesId получение данных name,stages.
   */
  getStageIds = async (seriesId: string) => {
    return NSeriesModel.findOne(
      { _id: seriesId },
      { _id: 0, name: 1, stages: 1, type: 1, organizer: 1, requiredForGeneralRule: 1 }
    ).lean<Pick<TSeries, 'name' | 'stages' | 'type' | 'organizer' | 'requiredForGeneralRule'>>();
  };

  getById = async (seriesId: string) => {
    return NSeriesModel.findById(seriesId).lean<TSeries>();
  };

  getByStageResultId = async (stageResultId: string) => {
    const result = await getOrThrow(
      StageResultModel.findById(stageResultId).lean(),
      `Не найдена серия заездов в к которой принадлежит результат этапа _id: "${stageResultId}"`
    );

    return NSeriesModel.findById(result.series).lean<TSeries>();
  };

  /**
   * Журнал изменений категорий райдеров для серии.
   */
  getCategoryChangeLogs = async (seriesId: string): Promise<TSeriesCategoryChangeLog[]> => {
    return LogsAdmin.find(
      {
        entityType: 'series',
        'entity.id': seriesId,
        description: descriptionLogsAdmins.modifySeriesResultCategory,
      },
      { date: true, userId: true, details: true }
    )
      .sort({ date: 1, _id: 1 })
      .lean<TSeriesCategoryChangeLog[]>();
  };

  updateResultModificationDate = async (seriesId: string): Promise<void> => {
    await NSeriesModel.findOneAndUpdate(
      { _id: seriesId },
      { $set: { gcResultsUpdatedAt: new Date() } }
    );
  };

  getResultsUpdateDate = async (
    urlSlug: string
  ): Promise<Pick<TSeries, '_id' | 'name' | 'gcResultsUpdatedAt' | 'type'> | null> => {
    return NSeriesModel.findOne(
      { urlSlug },
      { _id: 1, name: 1, gcResultsUpdatedAt: 1, type: 1 }
    ).lean();
  };

  getWithStageForGC = async (urlSlug: string): Promise<TStagesPublicResponseDB | null> => {
    return NSeriesModel.findOne({ urlSlug })
      .populate({
        path: 'stages.event',
        select: [
          'name',
          'id',
          'eventStart',
          'imageUrl',
          'typeRaceCustom',
          'eventType',
          'rulesSet',
          'tags',
          'started',
          'cullingType',
          'categoryEnforcement',
        ],
        populate: {
          path: 'eventSubgroups',
          select: [
            'id',
            'mapId',
            'routeId',
            'durationInSeconds',
            'distanceInMeters',
            'laps',
            'distanceSummary',
            'eventSubgroupStart',
            'subgroupLabel',
            'tags',
            'totalEntrantCount',
          ],
        },
      })
      .populate({ path: 'organizer', select: ['logoFileInfo', '-_id'] })
      .lean<TStagesPublicResponseDB>();
  };

  getForPublicGC = async (urlSlug: string): Promise<TSeriesOnePublicResponseDB | null> => {
    return NSeriesModel.findOne({ urlSlug })
      .populate({ path: 'organizer', select: ['logoFileInfo', '_id', 'name', 'shortName'] })
      .populate({ path: 'racePointsTable', select: ['name'] })
      .populate({
        path: 'stages.event',
        select: ['id', 'name', 'eventStart', 'started'],
      })
      .lean<TSeriesOnePublicResponseDB>();
  };

  getAllForPublicGC = async (searchQuery: {
    organizer?: { _id: Types.ObjectId };
  }): Promise<TSeriesAllPublicResponseDB[]> => {
    return NSeriesModel.find(searchQuery)
      .populate({ path: 'organizer', select: ['name', 'shortName'] })
      .populate({ path: 'stages.event', select: ['name', 'id', 'eventStart'] })
      .lean<TSeriesAllPublicResponseDB[]>();
  };
}
