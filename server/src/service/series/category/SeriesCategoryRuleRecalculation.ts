import mongoose, { Types } from 'mongoose';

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
  modifiedCategory?: {
    value: TRaceSeriesCategories | null;
    previousCategory?: TRaceSeriesCategories | null;
    stageOrder?: number;
    moderator?: Types.ObjectId;
    modifiedAt: Date;
    reason?: string;
  } | null;
};

type TCategoryChangeEvent = {
  stageOrder: number;
  oldCategory: TRaceSeriesCategories | null;
  value: TRaceSeriesCategories | null;
  modifiedAt: Date;
  moderator?: string;
  reason?: string;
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
        modifiedAt: new Date(log.date ?? 0),
        moderator: log.userId ? String(log.userId) : undefined,
        reason: log.details?.reason,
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
    const collapsedEvents = this.collapseStageEvents(events);
    const latestEvent = collapsedEvents[collapsedEvents.length - 1];
    const baseCategory = events[0].oldCategory;

    return results.map((result) => {
      let category: TRaceSeriesCategories | null = latestEvent.value;
      let excludedFromGC = false;
      let selectedEvent: TCategoryChangeEvent | null = latestEvent;

      if (rule === 'stepChange') {
        category = baseCategory;
        selectedEvent = null;

        for (const event of collapsedEvents) {
          if (result.order >= event.stageOrder) {
            category = event.value;
            selectedEvent = event;
          }
        }

        excludedFromGC = result.order < latestEvent.stageOrder;
      }

      return {
        resultId: String(result._id),
        category,
        excludedFromGC,
        modifiedCategory: selectedEvent
          ? this.createModifiedCategory({ event: selectedEvent, rule })
          : null,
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
      const modifiedCategory = this.cloneModifiedCategory(
        latestResult.modifiedCategory!
      );

      for (const result of results) {
        if (!updates.has(String(result._id))) {
          updates.set(String(result._id), {
            resultId: String(result._id),
            category,
            excludedFromGC: false,
            modifiedCategory,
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
    const modifiedCategory = this.cloneModifiedCategory(
      latestResult.modifiedCategory!,
      stageOrder
    );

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
        modifiedCategory: isPrevious ? null : modifiedCategory,
      };
    });
  }

  private createModifiedCategory({
    event,
    rule,
  }: {
    event: TCategoryChangeEvent;
    rule: TRiderCategoryRuleType;
  }) {
    return {
      value: event.value,
      previousCategory: event.oldCategory,
      stageOrder: event.stageOrder,
      ...(event.moderator && mongoose.isValidObjectId(event.moderator)
        ? { moderator: new Types.ObjectId(event.moderator) }
        : {}),
      modifiedAt: event.modifiedAt,
      reason: event.reason?.trim() || this.getDefaultReason(rule, event.stageOrder),
    };
  }

  private cloneModifiedCategory(
    modifiedCategory: NonNullable<TStageResult['modifiedCategory']>,
    stageOrder?: number
  ) {
    const resolvedStageOrder = stageOrder ?? modifiedCategory.stageOrder;

    return {
      value: modifiedCategory.value,
      ...(modifiedCategory.previousCategory !== undefined
        ? { previousCategory: modifiedCategory.previousCategory }
        : {}),
      ...(resolvedStageOrder !== undefined
        ? { stageOrder: resolvedStageOrder }
        : {}),
      ...(modifiedCategory.moderator
        ? { moderator: modifiedCategory.moderator }
        : {}),
      modifiedAt: modifiedCategory.modifiedAt,
      reason: modifiedCategory.reason ?? '',
    };
  }

  /**
   * Оставляет по одному переводу на этап: предыдущую категорию берём у первого
   * изменения на этапе, остальные данные — у последнего.
   */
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
              oldCategory: existing.oldCategory,
            }
          : event
      );
    }

    return [...eventsByStage.values()].sort(
      (a, b) => a.modifiedAt.getTime() - b.modifiedAt.getTime()
    );
  }

  private getDefaultReason(rule: TRiderCategoryRuleType, stageOrder: number): string {
    return rule === 'recalculationAll'
      ? `Категория райдера была изменена на этапе №${stageOrder}. Согласно правилам серии, обновление категории распространено на все завершённые этапы.`
      : `Категория райдера была изменена на этапе №${stageOrder}. Согласно правилам серии, с текущего этапа результаты учитываются в ГК, предыдущие результаты не учитываются в ГК.`;
  }

  private getStageOrderFromReason(reason?: string): number | null {
    const match = reason?.match(/на этапе №(\d+)/);
    const stageOrder = match ? Number(match[1]) : NaN;

    return Number.isFinite(stageOrder) ? stageOrder : null;
  }
}
