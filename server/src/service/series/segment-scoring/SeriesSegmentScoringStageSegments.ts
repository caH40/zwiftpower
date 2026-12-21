import { Types } from 'mongoose';

import { NSeriesModel } from '../../../Model/NSeries.js';
import { ZwiftEvent } from '../../../Model/ZwiftEvent.js';
import { SegmentResult } from '../../../Model/SegmentResult.js';
import { SegmentsCatalogService } from '../../segments/SegmentsCatalog.js';
import { getSegmentsOrderOnRoutes } from '../../segments/route-segments.js';

// types
import { TSegment } from '../../../types/model.interface.js';
import { TSegmentScoringMode } from '../../../types/segmentScoring.types.js';

/** Сегмент этапа для выбора в настройках сегментных зачётов. */
export type TStageScoringSegment = {
  segmentId: string;
  name: string | null;
  type: TSegmentScoringMode | null;
  distanceInKilometers: number | null;
  elevationGainInMeters: number | null;
  avgInclineInPercent: number | null;
  routeIds: number[];
  attempts: number[]; // Номера проездов сегмента в заездах этапа (SegmentResult.attempt).
};

/** Сегменты этапа серии (по маршрутам подгрупп заездов этапа). */
export type TStageSegments = {
  order: number;
  eventIds: number[];
  routeIds: number[];
  segments: TStageScoringSegment[];
};

/**
 * Получение сегментов этапов серии: для каждого этапа собираются маршруты подгрупп
 * его заездов и сегменты справочника Zwift, которые на этих маршрутах встречаются.
 */
export class SeriesSegmentScoringStageSegmentsService {
  private catalog = new SegmentsCatalogService();

  public async getStageSegments({
    seriesId,
  }: {
    seriesId: string | Types.ObjectId;
  }): Promise<TStageSegments[]> {
    const seriesDB = await NSeriesModel.findOne(
      { _id: seriesId },
      { stages: 1 }
    ).lean<{ stages: Types.ObjectId[] | { order: number; event: Types.ObjectId }[] }>();

    if (!seriesDB) {
      throw new Error(`Серия с _id: "${seriesId}" не найдена`);
    }

    const stages = (seriesDB.stages as unknown as { order: number; event: Types.ObjectId }[]) ?? [];
    const stageOrders = [...new Set(stages.map((s) => s.order))].sort((a, b) => a - b);

    const events = await ZwiftEvent.find(
      { _id: { $in: stages.map((s) => s.event) } },
      { _id: 1, id: 1, eventSubgroups: 1 }
    )
      .populate<{ eventSubgroups: { routeId: number | null }[] }>({
        path: 'eventSubgroups',
        select: 'routeId',
      })
      .lean<{ _id: Types.ObjectId; id: number; eventSubgroups: { routeId: number | null }[] }[]>();

    const eventById = new Map(events.map((e) => [String(e._id), e]));

    const result: TStageSegments[] = [];

    for (const order of stageOrders) {
      const stageEntries = stages.filter((s) => s.order === order);
      const stageEvents = stageEntries
        .map((s) => eventById.get(String(s.event)))
        .filter((e): e is NonNullable<typeof e> => Boolean(e));

      const eventIds = stageEvents.map((e) => e.id);
      const routeIds = [
        ...new Set(
          stageEvents
            .flatMap((e) => e.eventSubgroups ?? [])
            .map((subgroup) => subgroup.routeId)
            .filter((routeId): routeId is number => routeId != null)
        ),
      ];

      const segmentsDB: TSegment[] = routeIds.length
        ? await this.catalog.getForRoutes(routeIds)
        : [];

      // Фактические номера проездов сегментов в заездах этапа.
      const attemptsBySegment = new Map<string, Set<number>>();

      if (eventIds.length && segmentsDB.length) {
        const attemptsDB = await SegmentResult.find(
          {
            eventId: { $in: eventIds },
            segmentId: { $in: segmentsDB.map((s) => s.id) },
          },
          { segmentId: 1, attempt: 1, lap: 1, _id: false }
        ).lean<{ segmentId: string; attempt?: number; lap?: number }[]>();

        for (const item of attemptsDB) {
          const attempt = item.attempt ?? item.lap;

          if (attempt == null) {
            continue;
          }
          const set = attemptsBySegment.get(item.segmentId) ?? new Set<number>();
          set.add(attempt);
          attemptsBySegment.set(item.segmentId, set);
        }
      }

      // Порядок сегментов — как участники проезжают их от старта по маршрутам этапа.
      const routeOrder = getSegmentsOrderOnRoutes(routeIds, segmentsDB);
      const orderIndex = new Map(routeOrder.map((id, index) => [id, index]));

      const segments: TStageScoringSegment[] = segmentsDB
        .filter((segment) => segment.name && segment.type)
        .map((segment) => ({
          segmentId: segment.id,
          name: segment.name,
          type:
            segment.type === 'sprint' || segment.type === 'climb'
              ? segment.type
              : null,
          distanceInKilometers: segment.distanceInKilometers ?? null,
          elevationGainInMeters: segment.elevationGainInMeters ?? null,
          avgInclineInPercent: segment.avgInclineInPercent ?? null,
          routeIds: (segment.onRoutes ?? []).filter((routeId) => routeIds.includes(routeId)),
          attempts: [...(attemptsBySegment.get(segment.id) ?? [])].sort((a, b) => a - b),
        }))
        .filter((segment) => segment.type !== null)
        // Стабильная сортировка: сначала по порядку на маршруте, неизвестные — в конце.
        .map((segment, index) => ({ segment, index }))
        .sort(
          (a, b) =>
            (orderIndex.get(a.segment.segmentId) ?? Number.MAX_SAFE_INTEGER) -
              (orderIndex.get(b.segment.segmentId) ?? Number.MAX_SAFE_INTEGER) ||
            a.index - b.index
        )
        .map(({ segment }) => segment);

      result.push({ order, eventIds, routeIds, segments });
    }

    return result;
  }
}
