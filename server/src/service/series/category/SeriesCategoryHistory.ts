import { SeriesRepository, TSeriesCategoryChangeLog } from '../../../repositories/Series.js';
import { StageResultRepository } from '../../../repositories/StageResult.js';

import { TRiderCategoryRuleType } from '../../../types/series.types.js';
import { GetStageResultDB } from '../../../types/mongodb-response.types.js';
import { TRaceSeriesCategories } from '../../../types/types.interface.js';

type TCategoryChangeEvent = {
  stageOrder: number;
  previousCategory: TRaceSeriesCategories | null;
  value: TRaceSeriesCategories | null;
  modifiedAt: number;
};

/**
 * Дополнение результатов данными перевода и серийной категории этапа.
 * История по журналу схлопывается до одного перевода на этап: предыдущая
 * категория берётся у первого изменения на этапе, остальные данные — у последнего.
 */
export class SeriesCategoryHistory {
  private seriesRepository = new SeriesRepository();
  private stageResultRepository = new StageResultRepository();

  public async fillPreviousCategory({
    seriesId,
    stageOrder,
    rule,
    results,
  }: {
    seriesId: string;
    stageOrder: number;
    rule?: TRiderCategoryRuleType | null;
    results: GetStageResultDB[];
  }): Promise<void> {
    const resultsWithModifiedCategory = results.filter(
      (result) => result.modifiedCategory
    );

    let previousCategories: Map<number, TRaceSeriesCategories | null> | null = null;

    if (rule === 'stepChange' && stageOrder > 1) {
      const profileIds = [
        ...new Set(results.map((result) => result.profileId)),
      ];
      previousCategories = await this.stageResultRepository.getPreviousStageCategories(
        seriesId,
        stageOrder,
        profileIds
      );

      for (const result of results) {
        if (previousCategories.has(result.profileId)) {
          const previousCategory = previousCategories.get(result.profileId) ?? null;

          result.categoryInRace = previousCategory;

          if (result.modifiedCategory) {
            result.modifiedCategory.previousCategory = previousCategory;
          }
        }
      }
    }

    if (!resultsWithModifiedCategory.length) {
      return;
    }

    const resultsWithoutHistory = resultsWithModifiedCategory.filter(
      (result) =>
        result.modifiedCategory!.previousCategory === undefined ||
        result.modifiedCategory!.stageOrder === undefined
    );

    if (!resultsWithoutHistory.length) {
      return;
    }

    const logs = await this.seriesRepository.getCategoryChangeLogs(seriesId);
    const eventsByProfile = this.groupEventsByProfile(logs);

    for (const result of resultsWithoutHistory) {
      const rawEvents = eventsByProfile.get(result.profileId);

      if (!rawEvents?.length) {
        continue;
      }

      const events = this.collapseStageEvents(rawEvents);
      const event =
        rule === 'stepChange'
          ? events.filter((e) => e.stageOrder <= stageOrder).at(-1)
          : events.at(-1);

      if (
        event &&
        result.modifiedCategory &&
        result.modifiedCategory.value === event.value
      ) {
        if (
          rule !== 'stepChange' ||
          !previousCategories?.has(result.profileId) ||
          result.modifiedCategory.previousCategory === undefined
        ) {
          result.modifiedCategory.previousCategory = event.previousCategory;
        }
        result.modifiedCategory.stageOrder = event.stageOrder;
      }
    }
  }

  private groupEventsByProfile(
    logs: TSeriesCategoryChangeLog[]
  ): Map<number, TCategoryChangeEvent[]> {
    return logs.reduce((map, log) => {
      const profileId = log.details?.profileId;
      const stageOrder = log.details?.stageOrder;

      if (typeof profileId !== 'number' || typeof stageOrder !== 'number') {
        return map;
      }

      const events = map.get(profileId) ?? [];
      events.push({
        stageOrder,
        previousCategory: (log.details?.oldCategory ?? null) as TRaceSeriesCategories | null,
        value: (log.details?.value ?? null) as TRaceSeriesCategories | null,
        modifiedAt: log.date ?? 0,
      });
      map.set(profileId, events);

      return map;
    }, new Map<number, TCategoryChangeEvent[]>());
  }

  private collapseStageEvents(
    events: TCategoryChangeEvent[]
  ): TCategoryChangeEvent[] {
    const eventsByStage = new Map<number, TCategoryChangeEvent>();

    for (const event of events) {
      const existing = eventsByStage.get(event.stageOrder);

      eventsByStage.set(
        event.stageOrder,
        existing
          ? {
              ...event,
              previousCategory: existing.previousCategory,
            }
          : event
      );
    }

    return [...eventsByStage.values()].sort(
      (a, b) => a.modifiedAt - b.modifiedAt
    );
  }
}
