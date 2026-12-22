import { SeriesRepository, TSeriesCategoryChangeLog } from '../../../repositories/Series.js';
import { StageResultRepository } from '../../../repositories/StageResult.js';
import { SeriesGCManager } from '../SeriesGCManager.js';
import { SeriesStageProtocolManager } from '../SeriesStageProtocolManager.js';

import { TStageResult } from '../../../types/model.interface.js';
import { TRiderCategoryRuleType } from '../../../types/series.types.js';
import { TRaceSeriesCategories } from '../../../types/types.interface.js';

type TCategoryUpdate = {
  resultId: string;
  category: TRaceSeriesCategories | null;
  excludedFromGC: boolean;
  modifiedCategoryValue?: TRaceSeriesCategories | null;
  hasModifiedCategory: boolean;
};

type TCategoryChangeEvent = {
  stageOrder: number;
  oldCategory: TRaceSeriesCategories | null;
  value: TRaceSeriesCategories | null;
};

/**
 * Пересчёт категорий и очков при смене правила riderCategoryRule.
 * Восстанавливает категории по журналу изменений категорий и текущим результатам.
 */
export class SeriesCategoryRuleRecalculationService {
  private seriesRepository = new SeriesRepository();
  private stageResultRepository = new StageResultRepository();

  constructor(private readonly seriesId: string) {}

  /**
   * Применить новое правило к уже существующим результатам серии.
   */
  public async recalculate({
    rule,
    previousRule,
  }: {
    rule: TRiderCategoryRuleType;
    previousRule?: TRiderCategoryRuleType | null;
  }): Promise<void> {
    if (rule !== 'recalculationAll' && rule !== 'stepChange') {
      throw new Error(`Нет обработчика для правила riderCategoryRule: "${rule}"`);
    }

    const results = await this.stageResultRepository.getAllStageResultsBySeriesId(
      this.seriesId
    );
    const logs = await this.seriesRepository.getCategoryChangeLogs(this.seriesId);

    const resultsByProfile = this.groupResultsByProfile(results);
    const eventsByProfile = this.groupEventsByProfile(logs);
    const updates = new Map<string, TCategoryUpdate>();

    for (const [profileId, events] of eventsByProfile) {
      const riderResults = resultsByProfile.get(profileId);

      if (!riderResults?.length || !events.length) {
        continue;
      }

      const riderUpdates = this.getRiderUpdates({ rule, events, results: riderResults });

      for (const update of riderUpdates) {
        updates.set(update.resultId, update);
      }
    }

    if (rule === 'stepChange') {
      for (const [profileId, riderResults] of resultsByProfile) {
        if (eventsByProfile.has(profileId)) {
          continue;
        }

        const riderUpdates = this.getStepChangeFallbackUpdates({
          previousRule,
          results: riderResults,
        });

        for (const update of riderUpdates) {
          updates.set(update.resultId, update);
        }
      }
    }

    // Для полного пересчёта также обрабатываем результаты с изменённой категорией,
    // у которых по каким-то причинам не сохранилось записи в журнале.
    if (rule === 'recalculationAll') {
      this.addFallbackUpdates(resultsByProfile, updates);
    }

    await this.stageResultRepository.applyCategoryRuleUpdates([...updates.values()]);

    if (rule === 'recalculationAll') {
      await this.stageResultRepository.clearExcludedFromGCForSeries(this.seriesId);
    }

    // Протоколы этапов и ГК должны быть пересчитаны после изменения категорий.
    const stageProtocolManager = new SeriesStageProtocolManager(this.seriesId);
    await stageProtocolManager.recalculateStageProtocol(this.seriesId);

    const seriesGCManager = new SeriesGCManager(this.seriesId);
    await seriesGCManager.update();
  }

  private groupResultsByProfile(results: TStageResult[]): Map<number, TStageResult[]> {
    return results.reduce((map, result) => {
      const profileResults = map.get(result.profileId) ?? [];
      profileResults.push(result);
      map.set(result.profileId, profileResults);

      return map;
    }, new Map<number, TStageResult[]>());
  }

  private groupEventsByProfile(
    logs: TSeriesCategoryChangeLog[]
  ): Map<number, TCategoryChangeEvent[]> {
    const eventsByProfile = new Map<number, TCategoryChangeEvent[]>();

    for (const log of logs) {
      const profileId = log.details?.profileId;
      const stageOrder = log.details?.stageOrder;

      if (typeof profileId !== 'number' || typeof stageOrder !== 'number') {
        continue;
      }

      const events = eventsByProfile.get(profileId) ?? [];
      events.push({
        stageOrder,
        oldCategory: (log.details?.oldCategory ?? null) as TRaceSeriesCategories | null,
        value: (log.details?.value ?? null) as TRaceSeriesCategories | null,
      });
      eventsByProfile.set(profileId, events);
    }

    return eventsByProfile;
  }

  private getRiderUpdates({
    rule,
    events,
    results,
  }: {
    rule: TRiderCategoryRuleType;
    events: TCategoryChangeEvent[];
    results: TStageResult[];
  }): TCategoryUpdate[] {
    const latestEvent = events[events.length - 1];
    const baseCategory = events[0].oldCategory;

    return results.map((result) => {
      let category: TRaceSeriesCategories | null = latestEvent.value;
      let excludedFromGC = false;

      if (rule === 'stepChange') {
        category = baseCategory;

        for (const event of events) {
          if (result.order >= event.stageOrder) {
            category = event.value;
          }
        }

        excludedFromGC = result.order < latestEvent.stageOrder;
      }

      return {
        resultId: String(result._id),
        category,
        excludedFromGC,
        modifiedCategoryValue: category,
        hasModifiedCategory: Boolean(result.modifiedCategory),
      };
    });
  }

  /**
   * Полный пересчёт без журнала: категорию каждого изменённого райдера
   * распространяем на все его результаты.
   */
  private addFallbackUpdates(
    resultsByProfile: Map<number, TStageResult[]>,
    updates: Map<string, TCategoryUpdate>
  ): void {
    for (const results of resultsByProfile.values()) {
      const resultsWithCategory = results.filter((result) => result.modifiedCategory);

      if (!resultsWithCategory.length) {
        continue;
      }

      const latestResult = resultsWithCategory.toSorted(
        (a, b) =>
          new Date(b.modifiedCategory!.modifiedAt).getTime() -
          new Date(a.modifiedCategory!.modifiedAt).getTime()
      )[0];
      const category = latestResult.modifiedCategory!.value;

      for (const result of results) {
        if (!updates.has(String(result._id))) {
          updates.set(String(result._id), {
            resultId: String(result._id),
            category,
            excludedFromGC: false,
            modifiedCategoryValue: category,
            hasModifiedCategory: Boolean(result.modifiedCategory),
          });
        }
      }
    }
  }

  /**
   * Fallback для старых результатов без журнала: этап изменения берём из причины,
   * а категорию предыдущих этапов — из текущих результатов или категории в заезде.
   */
  private getStepChangeFallbackUpdates({
    previousRule,
    results,
  }: {
    previousRule?: TRiderCategoryRuleType | null;
    results: TStageResult[];
  }): TCategoryUpdate[] {
    const resultsWithCategory = results
      .filter((result) => result.modifiedCategory)
      .toSorted(
        (a, b) =>
          new Date(b.modifiedCategory!.modifiedAt).getTime() -
          new Date(a.modifiedCategory!.modifiedAt).getTime()
      );
    const latestResult = resultsWithCategory[0];

    if (!latestResult) {
      return [];
    }

    const stageOrder = this.getStageOrderFromReason(
      latestResult.modifiedCategory?.reason
    );

    if (!stageOrder) {
      return [];
    }

    const useCurrentPreviousCategories =
      previousRule === 'stepChange' ||
      (previousRule == null && results.some((result) => result.excludedFromGC));
    const newCategory = latestResult.modifiedCategory!.value;

    return results.map((result) => {
      const isPrevious = result.order < stageOrder;
      const category = isPrevious
        ? useCurrentPreviousCategories
          ? result.category
          : result.categoryInRace
        : newCategory;

      return {
        resultId: String(result._id),
        category,
        excludedFromGC: isPrevious,
        modifiedCategoryValue: category,
        hasModifiedCategory: Boolean(result.modifiedCategory),
      };
    });
  }

  private getStageOrderFromReason(reason?: string): number | null {
    const match = reason?.match(/на этапе №(\d+)/);
    const stageOrder = match ? Number(match[1]) : NaN;

    return Number.isFinite(stageOrder) ? stageOrder : null;
  }
}
