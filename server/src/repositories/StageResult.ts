import { Types, UpdateQuery } from 'mongoose';
import { StageResultModel } from '../Model/StageResult.js';
import { FilterQuery } from 'mongoose';
import {
  TDisqualification,
  TStageFinishTimeCorrection,
  TStageResult,
} from '../types/model.interface.js';
import { TRaceSeriesCategories } from '../types/types.interface.js';
import { GetStageResultDB, TStagesResultsForGC } from '../types/mongodb-response.types.js';

export class StageResultRepository {
  /**
   * Запрос для RiderCategoryRuleProcessor.getAllRiderResults
   * Данные об zwiftId райдера и о номере этапа.
   */
  async getZwiftIdAndStageOrder(
    id: string
  ): Promise<{
    order: number;
    profileId: number;
    category: TRaceSeriesCategories | null;
    categoryInRace: TRaceSeriesCategories | null;
  } | null> {
    return await StageResultModel.findById(id, {
      order: 1,
      profileId: 1,
      category: 1,
      categoryInRace: 1,
      _id: 0,
    }).lean();
  }

  /**
   * Запрос для RiderCategoryRuleProcessor.getAllRiderResults
   * Данные из всех этапов _id, order только указанной серии.
   */
  async getIdAndStageOrderFromSeries(
    zwiftId: number,
    seriesId: string
  ): Promise<
    {
      _id: Types.ObjectId;
      order: number;
      category: TRaceSeriesCategories | null;
      categoryInRace: TRaceSeriesCategories | null;
      modifiedCategory?: {
        previousCategory?: TRaceSeriesCategories | null;
        stageOrder?: number;
      };
    }[]
  > {
    return await StageResultModel.find(
      { profileId: zwiftId, series: seriesId },
      {
        _id: true,
        order: true,
        category: true,
        categoryInRace: true,
        'modifiedCategory.previousCategory': true,
        'modifiedCategory.stageOrder': true,
      }
    )
      .sort({ order: 1 })
      .lean();
  }

  /**
   * Категории результатов райдеров на предыдущих этапах серии.
   * Для каждого райдера берётся ближайший предшествующий этап с результатом.
   */
  async getPreviousStageCategories(
    seriesId: string,
    stageOrder: number,
    profileIds: number[]
  ): Promise<Map<number, TRaceSeriesCategories | null>> {
    if (!profileIds.length) {
      return new Map();
    }

    const results = await StageResultModel.find(
      {
        series: seriesId,
        profileId: { $in: profileIds },
        order: { $lt: stageOrder },
      },
      { profileId: true, order: true, category: true }
    )
      .sort({ profileId: 1, order: -1 })
      .lean();

    const categories = new Map<number, TRaceSeriesCategories | null>();

    for (const result of results) {
      if (!categories.has(result.profileId)) {
        categories.set(result.profileId, result.category);
      }
    }

    return categories;
  }

  /**
   * Запрос для RiderCategoryRuleProcessor.handleRecalculationAll
   * Изменение категории у райдера во всех завершенных этапах серии.
   */
  async changeRiderCategoryInStages(
    resultIds: string[],
    modifiedCategory: {
      value: TRaceSeriesCategories | null;
      previousCategory?: TRaceSeriesCategories | null;
      stageOrder?: number;
      moderator: string | undefined;
      modifiedAt: Date;
      reason: string;
    },
    categoryInRace?: TRaceSeriesCategories | null
  ): Promise<void> {
    const query: FilterQuery<TStageResult> = {
      _id: { $in: resultIds },
    };

    const updateQuery: UpdateQuery<TStageResult> = {
      $set: {
        category: modifiedCategory.value,
        ...(categoryInRace !== undefined ? { categoryInRace } : {}),
        modifiedCategory,
        excludedFromGC: false,
      },
    };

    await StageResultModel.updateMany(query, updateQuery);
  }

  /**
   * Исключение результатов из генеральной классификации или возврат в неё.
   */
  async setExcludedFromGC(resultIds: string[], excludedFromGC: boolean): Promise<void> {
    if (!resultIds.length) {
      return;
    }

    await StageResultModel.updateMany(
      { _id: { $in: resultIds } },
      { $set: { excludedFromGC } }
    );
  }

  /**
   * Массовое обновление результатов при смене правила изменения категории.
   */
  async applyCategoryRuleUpdates(
    updates: {
      resultId: string;
      category: TRaceSeriesCategories | null;
      excludedFromGC: boolean;
      modifiedCategory?: {
        value: TRaceSeriesCategories | null;
        previousCategory?: TRaceSeriesCategories | null;
        stageOrder?: number;
        moderator?: Types.ObjectId;
        modifiedAt: Date;
        reason?: string;
      } | null;
    }[]
  ): Promise<void> {
    if (!updates.length) {
      return;
    }

    await StageResultModel.bulkWrite(
      updates.map((update) => {
        const updateQuery: UpdateQuery<TStageResult> = {
          $set: {
            category: update.category,
            excludedFromGC: update.excludedFromGC,
            ...(update.modifiedCategory
              ? { modifiedCategory: update.modifiedCategory }
              : {}),
          },
          ...(update.modifiedCategory === null
            ? { $unset: { modifiedCategory: 1 } }
            : {}),
        };

        return {
          updateOne: {
            filter: { _id: update.resultId },
            update: updateQuery,
          },
        };
      })
    );
  }

  /**
   * Возврат всех результатов серии в генеральную классификацию.
   */
  async clearExcludedFromGCForSeries(seriesId: string): Promise<void> {
    await StageResultModel.updateMany(
      { series: seriesId },
      { $set: { excludedFromGC: false } }
    );
  }

  /**
   * Изменение временного штрафа.
   */
  async changeRiderTimePenalty(
    stageResultId: string,
    timePenalty: {
      timeInMilliseconds: number;
      reason: string;
      modifiedAt: string;
      moderatorId: string;
    }[],
    durationInMillisecondsWithPenalties: number,
    removeTimePenalty: boolean
  ) {
    if (removeTimePenalty) {
      return StageResultModel.findOneAndUpdate(
        { _id: stageResultId },
        {
          $set: { timePenalty: null },
          $unset: { durationInMillisecondsWithPenalties: '' },
        },
        { new: true }
      );
    } else {
      return StageResultModel.findOneAndUpdate(
        { _id: stageResultId },
        { $set: { timePenalty, durationInMillisecondsWithPenalties } },
        { new: true }
      );
    }
  }

  /**
   * Сохранение корректировки финишного времени и изменение времени результата.
   */
  async changeFinishTimeCorrection(
    stageResultId: string,
    finishTimeCorrection:
      | (Omit<TStageFinishTimeCorrection, 'moderator'> & {
          moderator?: string | Types.ObjectId;
        })
      | null,
    durationInMilliseconds: number
  ) {
    return StageResultModel.findOneAndUpdate(
      { _id: stageResultId },
      {
        $set: {
          finishTimeCorrection,
          'activityData.durationInMilliseconds': durationInMilliseconds,
        },
      },
      { new: true }
    );
  }

  /**
   * Получение результата райдера на этапе серии по _id.
   */
  async getStageResultById(_id: string): Promise<TStageResult | null> {
    return await StageResultModel.findById(_id).lean();
  }
  /**
   * Получение результатов всех этапов серии по _id.
   */
  async getAllStageResultsBySeriesId(_id: string): Promise<TStageResult[]> {
    return await StageResultModel.find({ series: _id }).lean();
  }

  /**
   * Все результаты текущей серии заездов.
   */
  async getAllStagesResults(seriesId: string): Promise<TStagesResultsForGC[]> {
    return StageResultModel.find(
      { series: seriesId },
      {
        order: true,
        eventId: true,
        profileId: true,
        profileData: true,
        activityData: true,
        category: true,
        rank: true,
        points: true,
        disqualification: true,
        teamSquadAtRace: true,
        modifiedCategory: true,
        excludedFromGC: true,
      }
    ).lean<TStagesResultsForGC[]>();
  }

  /**
   * Получение всех результатов этапа по eventId и stageOrder.
   */
  async getAllStageResultsByEventId(
    seriesId: string,
    stageOrder: number
  ): Promise<TStageResult[]> {
    return await StageResultModel.find({ series: seriesId, order: stageOrder }).lean();
  }

  /**
   * Получение всех результатов этапа по eventId и stageOrder.
   */
  async getAllStageResultsByEventIdFull(
    seriesId: string,
    stageOrder: number,
    eventId?: number
  ): Promise<GetStageResultDB[]> {
    const query: { series: string; order: number; eventId?: number } = {
      series: seriesId,
      order: stageOrder,
    };

    if (eventId !== undefined) {
      // У результатов, созданных до появления eventId, фильтр по заезду не применяем.
      const hasResultsWithoutEventId = await StageResultModel.exists({
        series: seriesId,
        order: stageOrder,
        $or: [{ eventId: { $exists: false } }, { eventId: null }],
      });

      if (!hasResultsWithoutEventId) {
        query.eventId = eventId;
      }
    }

    return StageResultModel.find(query)
      .populate({ path: 'modifiedCategory.moderator', select: ['-_id', 'username'] })
      .populate({
        path: 'timePenalty.moderator',
        select: ['_id', 'username', 'timeInMilliseconds'],
      })
      .populate({
        path: 'finishTimeCorrection.moderator',
        select: ['_id', 'username'],
      })
      .lean<GetStageResultDB[]>();
  }

  /**
   * Обновление результатов этапа.
   */
  async updateMany(updates: { _id: string; query: Partial<TStageResult> }[]) {
    return StageResultModel.bulkWrite(
      updates.map((u) => ({
        updateOne: {
          filter: { _id: u._id },
          update: { $set: u.query },
        },
      }))
    );
  }

  /**
   * Результаты заездов в которых участвовали райдеры, являющиеся участниками команд и которые
   * заработали очки zpruFinishPoints
   */
  async getForTeamSeasonRating(seriesIds: string[]): Promise<
    {
      series: Types.ObjectId;
      points: { zpruFinishPoints: number };
      profileData: { team?: { urlSlug: string } };
    }[]
  > {
    return StageResultModel.find(
      {
        series: { $in: seriesIds },
        $and: [
          { 'profileData.team.urlSlug': { $exists: true, $ne: null } },
          { 'points.zpruFinishPoints': { $gt: 0 } },
        ],
      },
      {
        _id: 0,
        series: 1,
        zwiftEventId: 1,
        'profileData.team.urlSlug': 1,
        'points.zpruFinishPoints': 1,
      }
    ).lean<
      {
        series: Types.ObjectId;
        points: { zpruFinishPoints: number };
        profileData: { team?: { urlSlug: string } };
      }[]
    >();
  }

  /**
   * Проверка наличия результата райдера profileId на этапе stageOrder серии seriesId.
   */
  async exists(seriesId: string, stageOrder: number, profileId: number, eventId?: number) {
    const query: { series: string; order: number; profileId: number; eventId?: number } = {
      series: seriesId,
      order: stageOrder,
      profileId,
    };

    if (eventId !== undefined) {
      const hasResultsWithoutEventId = await StageResultModel.exists({
        series: seriesId,
        order: stageOrder,
        $or: [{ eventId: { $exists: false } }, { eventId: null }],
      });

      if (!hasResultsWithoutEventId) {
        query.eventId = eventId;
      }
    }

    return StageResultModel.exists(query);
  }

  /**
   * Удаление результата райдера, который был добавлен модератором.
   */
  async delete(resultId: string) {
    return StageResultModel.findByIdAndDelete(resultId);
  }

  /**
   * Дисквалификация результата.
   */
  async setDisqualification({
    resultId,
    disqualification,
  }: {
    resultId: string;
    disqualification: TDisqualification;
  }): Promise<(Omit<TStageResult, 'series'> & { series: { name: string } }) | null> {
    return StageResultModel.findByIdAndUpdate(
      resultId,
      { $set: { disqualification } },
      { new: true }
    )
      .populate<{ series: { name: string } }>({ path: 'series', select: ['name', '-_id'] })
      .lean();
  }

  /**
   * Снятие дисквалификация результата.
   */
  async removeDisqualification(
    resultId: string
  ): Promise<(Omit<TStageResult, 'series'> & { series: { name: string } }) | null> {
    return StageResultModel.findByIdAndUpdate(
      resultId,
      {
        $set: { disqualification: null },
      },
      { new: true }
    )
      .populate<{ series: { name: string } }>({ path: 'series', select: ['name', '-_id'] })
      .lean();
  }
}
