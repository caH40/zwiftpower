import { Types } from 'mongoose';

import { NSeriesModel } from '../../../Model/NSeries.js';
import { ZwiftEvent } from '../../../Model/ZwiftEvent.js';
import { SegmentResult } from '../../../Model/SegmentResult.js';
import { StageResultModel } from '../../../Model/StageResult.js';
import { Rider } from '../../../Model/Rider.js';
import { RacePointsTableModel } from '../../../Model/RacePointsTable.js';
import { SeriesSegmentScoringModel } from '../../../Model/SeriesSegmentScoring.js';
import { SeriesSegmentResultModel } from '../../../Model/SeriesSegmentResult.js';
import { SeriesSegmentPointsModel } from '../../../Model/SeriesSegmentPoints.js';
import { SeriesClassificationModel } from '../../../Model/SeriesClassification.js';
import { SegmentPointsCalculator } from './SegmentPointsCalculator.js';
import { SegmentsCatalogService } from '../../segments/SegmentsCatalog.js';
import {
  getSegmentsOrderOnRoutes,
  getSegmentsStartsOnRoutes,
} from '../../segments/route-segments.js';

// types
import { TSeries } from '../../../types/model.interface.js';
import {
  TSeriesSegmentPoints,
  TSeriesSegmentResult,
  TSeriesSegmentScoring,
  TSeriesSegmentScoringStage,
  TSegmentPointsTable,
  TSegmentScoringGender,
  TSegmentScoringMode,
} from '../../../types/segmentScoring.types.js';

/** Топ результатов, которые хранятся по каждому проезду сегмента. */
export const SEGMENT_RESULT_TOP_LIMIT = 20;

/**
 * Сервис сегментных зачётов серии: настройка этапов/сегментов/проездов,
 * расчёт очков за проезды и генеральный зачёт.
 */
export class SeriesSegmentScoringService {
  private calculator = new SegmentPointsCalculator();

  /**
   * Получить настройки сегментных зачётов серии.
   * Если настройки ещё нет — возвращает пустую настройку.
   */
  public async getSettings({
    seriesId,
  }: {
    seriesId: string | Types.ObjectId;
  }): Promise<TSeriesSegmentScoring> {
    const settingsDB = await SeriesSegmentScoringModel.findOne({ seriesId }).lean<
      TSeriesSegmentScoring | null
    >();

    if (settingsDB) {
      return this.toPlain(settingsDB);
    }

    return {
      seriesId: String(seriesId),
      pointsTable: null,
      stages: [],
    };
  }

  /**
   * Сохранить настройки сегментных зачётов серии.
   */
  public async saveSettings({
    seriesId,
    pointsTable,
    stages,
  }: {
    seriesId: string | Types.ObjectId;
    pointsTable: string | null;
    stages: TSeriesSegmentScoringStage[];
  }): Promise<TSeriesSegmentScoring> {
    const saved = await SeriesSegmentScoringModel.findOneAndUpdate(
      { seriesId },
      { $set: { pointsTable: pointsTable || null, stages: stages ?? [] } },
      { upsert: true, new: true, runValidators: true }
    ).lean<TSeriesSegmentScoring>();

    return this.toPlain(saved!);
  }

  /**
   * Пересчёт сегментных зачётов серии (все этапы и генеральный зачёт).
   *
   * Шаги:
   * 1. Читаем настройки серии (этапы → сегменты → проезды) и таблицу очков.
   * 2. Для каждого этапа и отрезка/проезда берём результаты сегментов из SegmentResult
   *    по заездам (eventId) этапа, оставляем топ-20 по времени.
   * 3. Начисляем очки за каждый выбранный проезд (SegmentPointsCalculator).
   * 4. Сохраняем результаты проездов (SeriesSegmentResult) и очки (SeriesSegmentPoints),
   *    включая генеральный зачёт (stageOrder = 0).
   */
  public async recalculateSeries({
    seriesId,
  }: {
    seriesId: string | Types.ObjectId;
  }): Promise<void> {
    const seriesDB = await NSeriesModel.findOne(
      { _id: seriesId },
      { name: 1, stages: 1, organizer: 1, type: 1 }
    ).lean<Pick<TSeries, 'stages' | 'name' | 'organizer' | 'type'>>();

    if (!seriesDB) {
      throw new Error(`Серия с _id: "${seriesId}" не найдена`);
    }

    const settings = await this.getSettings({ seriesId });
    const table = await this.getPointsTable({ seriesId, settings });

    // Без настроек этапов или таблицы очков пересчитывать нечего.
    if (!settings.stages.length || !table) {
      await this.clearPoints({ seriesId });
      await this.clearResults({ seriesId });
      return;
    }

    const stagesByOrder = new Map<number, TSeriesSegmentScoringStage>(
      settings.stages.map((stage) => [stage.order, stage])
    );

    // Удаляем старые результаты/очки серии.
    await this.clearResults({ seriesId });
    await this.clearPoints({ seriesId });

    const allResults: Omit<TSeriesSegmentResult, '_id' | 'createdAt' | 'updatedAt'>[] = [];
    const allPoints: Omit<TSeriesSegmentPoints, '_id' | 'createdAt' | 'updatedAt'>[] = [];

    for (const [stageOrder, stageScoring] of stagesByOrder) {
      if (!stageScoring.segments.length) {
        continue;
      }

      const stageEntries = seriesDB.stages.filter((s) => s.order === stageOrder);

      if (!stageEntries.length) {
        continue;
      }

      const zwiftEvents = await ZwiftEvent.find(
        { _id: { $in: stageEntries.map((s) => s.event) } },
        { _id: true, id: true }
      ).lean<{ _id: Types.ObjectId; id: number }[]>();

      const eventIds = zwiftEvents.map((event) => event.id);

      if (!eventIds.length) {
        continue;
      }

      const stageResults = await this.buildStageSegmentResults({
        seriesId,
        stageOrder,
        segments: stageScoring.segments,
        eventIds,
      });
      allResults.push(...stageResults.results);

      const points = this.calculateStagePoints({
        seriesId: String(seriesId),
        stageOrder,
        segments: stageScoring.segments,
        results: stageResults.results,
        table,
      });
      allPoints.push(...points);
    }

    if (allResults.length) {
      await SeriesSegmentResultModel.insertMany(allResults, { ordered: false });
    }

    // Генеральный зачёт: суммируем очки этапов по зачёту × полу × райдеру.
    const grandPoints = this.buildGrandStandings(allPoints);
    await SeriesSegmentPointsModel.insertMany(
      [...allPoints, ...grandPoints],
      { ordered: false }
    );
  }

  /**
   * Удаление результатов проездов серии.
   */
  public async clearResults({ seriesId }: { seriesId: string | Types.ObjectId }): Promise<void> {
    await SeriesSegmentResultModel.deleteMany({ seriesId });
  }

  /**
   * Удаление очков серии.
   */
  public async clearPoints({ seriesId }: { seriesId: string | Types.ObjectId }): Promise<void> {
    await SeriesSegmentPointsModel.deleteMany({ seriesId });
  }

  /**
   * Таблицы сегментных зачётов для клиента.
   *
   * Для указанного этапа (stageOrder) колонки таблицы — выбранные сегменты этапа
   * (очки на сегменте и итог за заезд). Без stageOrder — генеральный зачёт серии:
   * колонки — номера этапов (очки за этап и итог за серию).
   *
   * @param {Object} params - Параметры запроса.
   * @param {string|Types.ObjectId} params.seriesId - _id серии.
   * @param {number} [params.stageOrder] - Номер этапа (0/undefined — генеральный зачёт).
   * @returns Таблицы по зачётам: sprint/climb × male/female.
   */
  public async getStandings({
    seriesId,
    stageOrder,
  }: {
    seriesId: string | Types.ObjectId;
    stageOrder?: number;
  }) {
    const settings = await this.getSettings({ seriesId });
    const isGeneral = !stageOrder;

    const pointsDB = await SeriesSegmentPointsModel.find(
      { seriesId, ...(isGeneral ? { stageOrder: { $gt: 0 } } : { stageOrder }) },
      {
        stageOrder: 1,
        mode: 1,
        gender: 1,
        profileId: 1,
        segmentId: 1,
        attempt: 1,
        points: 1,
      }
    ).lean<
      {
        stageOrder: number;
        mode: TSegmentScoringMode;
        gender: TSegmentScoringGender;
        profileId: number;
        segmentId?: string | null;
        attempt?: number | null;
        points: number;
      }[]
    >();

    // Профили райдеров для отображения.
    const riderIds = [...new Set(pointsDB.map((p) => p.profileId))];
    const ridersDB = riderIds.length
      ? await Rider.find(
          { zwiftId: { $in: riderIds } },
          {
            _id: false,
            zwiftId: 1,
            firstName: 1,
            lastName: 1,
            imageSrc: 1,
            countryAlpha3: 1,
            male: 1,
          }
        ).lean<
          {
            zwiftId: number;
            firstName?: string | null;
            lastName?: string | null;
            imageSrc?: string | null;
            countryAlpha3?: string | null;
            male?: boolean | null;
          }[]
        >()
      : [];
    const riderById = new Map(ridersDB.map((r) => [r.zwiftId, r]));

    // Категория райдера: итоговая в общем зачёте, на этапе — классификационная
    // (если она не задана, используем категорию, в которой райдер участвовал в заезде).
    const categoryByProfileId = new Map<number, string | null>();

    if (isGeneral) {
      const classifications = await SeriesClassificationModel.find(
        { seriesId },
        { _id: false, profileId: 1, finalCategory: 1 }
      ).lean<{ profileId: number; finalCategory?: string | null }[]>();

      for (const item of classifications) {
        categoryByProfileId.set(item.profileId, item.finalCategory ?? null);
      }
    } else {
      const stageResults = await StageResultModel.find(
        { series: seriesId, order: stageOrder },
        { _id: false, profileId: 1, category: 1, categoryInRace: 1 }
      ).lean<
        { profileId: number; category?: string | null; categoryInRace?: string | null }[]
      >();

      for (const item of stageResults) {
        const category = item.category ?? item.categoryInRace ?? null;
        const current = categoryByProfileId.get(item.profileId);

        if (!current && category) {
          categoryByProfileId.set(item.profileId, category);
        }
      }
    }

    const configuredStageOrders = settings.stages
      .filter((stage) => stage.segments.some((segment) => (segment.attempts?.length ?? 0) > 0))
      .map((stage) => stage.order)
      .filter((order) => order > 0)
      .sort((a, b) => a - b);
    const stageOrders = isGeneral ? configuredStageOrders : [stageOrder!];
    const stageSettingsByOrder = new Map(settings.stages.map((s) => [s.order, s]));

    // Короткие подписи проездов «круг/попытка» для этапа: соответствие attempt → lap/pass
    // берём из сохранённых проездов сегментов этого этапа.
    const attemptLabels = new Map<string, string>();
    // Порядок сегментов на маршрутах этапа (как проезжают от старта).
    const segmentOrderIndex = new Map<string, number>();
    // Километры старта сегмента на маршрутах этапа по проездам (для шапки таблицы).
    const segmentStartsKm = new Map<string, number[]>();

    if (!isGeneral) {
      const seriesDB = await NSeriesModel.findOne(
        { _id: seriesId },
        { stages: 1 }
      ).lean<{ stages: { order: number; event: Types.ObjectId }[] }>();
      const stageEntries = (seriesDB?.stages ?? []).filter((s) => s.order === stageOrder);
      const events = stageEntries.length
        ? await ZwiftEvent.find(
            { _id: { $in: stageEntries.map((s) => s.event) } },
            { _id: false, id: 1, eventSubgroups: 1 }
          )
            .populate<{ eventSubgroups: { routeId: number | null }[] }>({
              path: 'eventSubgroups',
              select: 'routeId',
            })
            .lean<{
              id: number;
              eventSubgroups: { routeId: number | null }[];
            }[]>()
        : [];
      const stageSegments = stageSettingsByOrder.get(stageOrder!)?.segments ?? [];
      const segmentIds = [...new Set(stageSegments.map((s) => s.segmentId))];
      const eventIds = events.map((e) => e.id);

      const passages = eventIds.length && segmentIds.length
        ? await SegmentResult.find(
            {
              eventId: { $in: eventIds },
              segmentId: { $in: segmentIds },
            },
            { _id: false, segmentId: 1, attempt: 1, lap: 1, pass: 1 }
          ).lean<{ segmentId: string; attempt?: number; lap: number; pass?: number }[]>()
        : [];

      for (const passage of passages) {
        if (passage.attempt == null) {
          continue;
        }
        attemptLabels.set(
          `${passage.segmentId}:${passage.attempt}`,
          `${passage.lap}/${passage.pass ?? 1}`
        );
      }

      // Порядок сегментов на маршрутах этапа.
      const routeIds = [
        ...new Set(
          events
            .flatMap((event) => event.eventSubgroups ?? [])
            .map((subgroup) => subgroup.routeId)
            .filter((routeId): routeId is number => routeId != null)
        ),
      ];
      if (routeIds.length && segmentIds.length) {
        const segmentsDB = await new SegmentsCatalogService().getForRoutes(routeIds);
        const ordered = getSegmentsOrderOnRoutes(routeIds, segmentsDB);
        ordered.forEach((id, index) => segmentOrderIndex.set(id, index));

        const starts = getSegmentsStartsOnRoutes(routeIds, segmentsDB);
        for (const [id, km] of starts) {
          segmentStartsKm.set(id, km);
        }
      }
    }

    const buildTable = (mode: TSegmentScoringMode, gender: TSegmentScoringGender) => {
      // Колонки этапа: для КАЖДОГО проезда сегмента свой столбец, в порядке проездов
      // (сегменты в порядке настроек, проезды — по возрастанию номера попытки).
      // Для генерального зачёта колонки — номера этапов.
      let columns: { key: string; name: string; subName?: string; fullName?: string }[] = [];

      if (isGeneral) {
        columns = stageOrders.map((order) => ({
          key: String(order),
          name: `№${order}`,
          fullName: `Этап ${order}`,
        }));
      } else {
        const modeSegments =
          stageSettingsByOrder.get(stageOrder!)?.segments.filter((s) => s.mode === mode) ?? [];

        // Сегменты — в порядке прохождения участниками от старта (стабильная сортировка).
        const orderedModeSegments = modeSegments
          .map((segment, index) => ({ segment, index }))
          .sort(
            (a, b) =>
              (segmentOrderIndex.get(a.segment.segmentId) ?? Number.MAX_SAFE_INTEGER) -
                (segmentOrderIndex.get(b.segment.segmentId) ?? Number.MAX_SAFE_INTEGER) ||
              a.index - b.index
          )
          .map(({ segment }) => segment);

        const seen = new Set<string>();
        const columnEntries: {
          key: string;
          name: string;
          subName?: string;
          fullName?: string;
          startKm: number | null;
          order: number;
        }[] = [];
        let columnOrder = 0;

        for (const segment of orderedModeSegments) {
          if (seen.has(segment.segmentId)) {
            continue;
          }
          seen.add(segment.segmentId);

          const attempts = [...new Set(segment.attempts.map((a) => a.attempt))].sort(
            (a, b) => a - b
          );

          for (const attempt of attempts) {
            const key = `${segment.segmentId}:${attempt}`;
            const attemptLabel = attemptLabels.get(key);
            // Место на маршруте, где начинается именно этот проезд сегмента.
            const starts = segmentStartsKm.get(segment.segmentId) ?? [];
            const startKm = starts[attempt - 1] ?? starts[starts.length - 1] ?? null;
            const startText =
              startKm == null
                ? ''
                : startKm < 1
                  ? `${Math.round(startKm * 1000)} м`
                  : `${startKm.toFixed(2)} км`;
            const attemptText = attemptLabel ?? String(attempt);
            const segmentName = segment.name || segment.segmentId;
            columnEntries.push({
              key,
              name: segmentName,
              subName: [startText, attemptText].filter(Boolean).join(', '),
              fullName: `${segmentName} — проезд ${attempt}`,
              startKm,
              order: columnOrder++,
            });
          }
        }

        // Столбцы — в порядке следования проездов по маршруту: 1-й от старта, 2-й и т.д.
        columnEntries.sort((a, b) => {
          if (a.startKm != null && b.startKm != null) {
            return a.startKm - b.startKm;
          }
          if (a.startKm != null) {
            return -1;
          }
          if (b.startKm != null) {
            return 1;
          }
          return a.order - b.order;
        });
        columns = columnEntries.map(({ key, name, subName, fullName }) => ({
          key,
          name,
          subName,
          fullName,
        }));
      }

      const rows = new Map<
        number,
        {
          profileId: number;
          profileData: {
            firstName: string | null;
            lastName: string | null;
            imageSrc: string | null;
            countryAlpha3: string | null;
            gender: 'MALE' | 'FEMALE' | null;
            category: string | null;
          };
          cells: Record<string, number>;
          total: number;
        }
      >();

      for (const point of pointsDB) {
        if (point.mode !== mode || point.gender !== gender) {
          continue;
        }
        const key = isGeneral
          ? String(point.stageOrder)
          : `${point.segmentId}:${point.attempt}`;
        if (!columns.some((c) => c.key === key)) {
          continue;
        }

        const row = rows.get(point.profileId) ?? {
          profileId: point.profileId,
          profileData: {
            firstName: riderById.get(point.profileId)?.firstName ?? null,
            lastName: riderById.get(point.profileId)?.lastName ?? null,
            imageSrc: riderById.get(point.profileId)?.imageSrc ?? null,
            countryAlpha3: riderById.get(point.profileId)?.countryAlpha3 ?? null,
            category: categoryByProfileId.get(point.profileId) ?? null,
            gender:
              riderById.get(point.profileId)?.male === false
                ? 'FEMALE'
                : riderById.get(point.profileId)?.male
                  ? 'MALE'
                  : null,
          },
          cells: {},
          total: 0,
        };
        row.cells[key] = (row.cells[key] ?? 0) + point.points;
        row.total += point.points;
        rows.set(point.profileId, row);
      }

      const sorted = [...rows.values()]
        .filter((row) => row.total > 0)
        .sort((a, b) => b.total - a.total || a.profileId - b.profileId);
      return { columns, rows: sorted };
    };

    return {
      general: isGeneral,
      stageOrder: isGeneral ? null : stageOrder,
      stageOrders: configuredStageOrders,
      tables: {
        sprint: { male: buildTable('sprint', 'male'), female: buildTable('sprint', 'female') },
        climb: { male: buildTable('climb', 'male'), female: buildTable('climb', 'female') },
      },
    };
  }

  /**
   * Таблица очков для расчёта: из настроек серии, иначе из поля серии,
   * иначе единственная таблица организатора.
   */
  private async getPointsTable({
    seriesId,
    settings,
  }: {
    seriesId: string | Types.ObjectId;
    settings: TSeriesSegmentScoring;
  }): Promise<TSegmentPointsTable | null> {
    let tableId = settings.pointsTable;

    if (!tableId) {
      const seriesDB = await NSeriesModel.findOne(
        { _id: seriesId },
        { segmentPointsTable: 1 }
      ).lean<{ segmentPointsTable?: Types.ObjectId | null }>();
      tableId = seriesDB?.segmentPointsTable ?? null;
    }

    if (tableId) {
      return RacePointsTableModel.findById(tableId).lean<TSegmentPointsTable | null>();
    }

    const organizer = await NSeriesModel.findOne(
      { _id: seriesId },
      { organizer: 1 }
    ).lean<{ organizer: Types.ObjectId }>();
    if (!organizer) {
      return null;
    }

    const tables = await RacePointsTableModel.find({ organizer: organizer.organizer })
      .sort({ createdAt: -1 })
      .limit(1)
      .lean<TSegmentPointsTable[]>();

    return tables[0] ?? null;
  }

  /**
   * Результаты проездов сегментов этапа: выборка из SegmentResult по заездам этапа,
   * топ-20 по каждому сегменту × проезду.
   */
  private async buildStageSegmentResults({
    seriesId,
    stageOrder,
    segments,
    eventIds,
  }: {
    seriesId: string | Types.ObjectId;
    stageOrder: number;
    segments: TSeriesSegmentScoringStage['segments'];
    eventIds: number[];
  }): Promise<{ results: Omit<TSeriesSegmentResult, '_id' | 'createdAt' | 'updatedAt'>[] }> {
    const results: Omit<TSeriesSegmentResult, '_id' | 'createdAt' | 'updatedAt'>[] = [];

    // В сегментные зачёты попадают только райдеры, финишировавшие в соответствующем заезде.
    const stageResults = await StageResultModel.find(
      { series: seriesId, order: stageOrder },
      { _id: 0, eventId: 1, profileId: 1, disqualification: 1 }
    ).lean<
      {
        eventId?: number | null;
        profileId: number;
        disqualification?: { label?: string | null } | string | null;
      }[]
    >();

    const finishers = stageResults.filter((result) => {
      const label =
        typeof result.disqualification === 'string'
          ? result.disqualification
          : result.disqualification?.label;

      return label !== 'DNF';
    });

    if (!finishers.length) {
      return { results };
    }

    const finishersByEvent = new Map<number, Set<number>>();
    const finisherIds = new Set<number>();

    for (const result of finishers) {
      finisherIds.add(result.profileId);

      if (result.eventId != null) {
        const ids = finishersByEvent.get(result.eventId) ?? new Set<number>();
        ids.add(result.profileId);
        finishersByEvent.set(result.eventId, ids);
      }
    }

    const hasEventIds = finishers.some((result) => result.eventId != null);

    // Для обычных протоколов связываем финишёра с его заездом. Для старых результатов
    // без eventId оставляем fallback по профилям в пределах этапа.
    const finisherFilters: Record<string, unknown>[] = [];

    if (hasEventIds) {
      for (const eventId of eventIds) {
        const ids = finishersByEvent.get(eventId);

        if (ids?.size) {
          finisherFilters.push({ eventId, profileId: { $in: [...ids] } });
        }
      }
    } else {
      finisherFilters.push({
        eventId: { $in: eventIds },
        profileId: { $in: [...finisherIds] },
      });
    }

    if (!finisherFilters.length) {
      return { results };
    }

    for (const segment of segments) {
      for (const attempt of segment.attempts) {
        // Зачёты раздельные по полу, поэтому топ храним отдельно для мужчин и женщин.
        const genderPages = await Promise.all(
          [true, false].map((male) =>
            SegmentResult.find(
              {
                $or: finisherFilters,
                segmentId: segment.segmentId,
                attempt: attempt.attempt,
                male,
              },
              {
                eventId: 1,
                segmentId: 1,
                segmentName: 1,
                attempt: 1,
                profileId: 1,
                male: 1,
                firstName: 1,
                lastName: 1,
                subgroupLabel: 1,
                elapsedMs: 1,
                ts: 1,
                eventStart: 1,
              }
            )
              .sort({ elapsedMs: 1 })
              .limit(SEGMENT_RESULT_TOP_LIMIT)
              .lean<TSeriesSegmentResult[]>()
          )
        );
        const passages = genderPages.flat();

        for (const passage of passages) {
          results.push({
            seriesId: new Types.ObjectId(String(seriesId)),
            stageOrder,
            eventId: passage.eventId,
            segmentId: passage.segmentId,
            segmentName: passage.segmentName ?? segment.name ?? null,
            mode: segment.mode,
            attempt: passage.attempt,
            profileId: passage.profileId,
            male: passage.male ?? null,
            firstName: passage.firstName ?? null,
            lastName: passage.lastName ?? null,
            subgroupLabel: passage.subgroupLabel ?? null,
            elapsedMs: passage.elapsedMs,
            ts: passage.ts,
            eventStart: passage.eventStart ?? null,
          });
        }
      }
    }

    return { results };
  }

  /**
   * Очки за сегментные зачёты этапа по результатам проездов.
   */
  private calculateStagePoints({
    seriesId,
    stageOrder,
    segments,
    results,
    table,
  }: {
    seriesId: string;
    stageOrder: number;
    segments: TSeriesSegmentScoringStage['segments'];
    results: Omit<TSeriesSegmentResult, '_id' | 'createdAt' | 'updatedAt'>[];
    table: TSegmentPointsTable;
  }): Omit<TSeriesSegmentPoints, '_id' | 'createdAt' | 'updatedAt'>[] {
    const points: Omit<TSeriesSegmentPoints, '_id' | 'createdAt' | 'updatedAt'>[] = [];
    const modes: TSegmentScoringMode[] = ['sprint', 'climb'];

    for (const mode of modes) {
      const modeSegments = segments.filter((segment) => segment.mode === mode);
      if (!modeSegments.length) {
        continue;
      }

      const segmentIds = new Set(modeSegments.map((s) => s.segmentId));
      const attemptsBySegment = new Map(
        modeSegments.map((s) => [s.segmentId, new Set(s.attempts.map((a) => a.attempt))])
      );

      const passages = results
        .filter((r) => r.mode === mode && segmentIds.has(r.segmentId))
        .filter((r) => attemptsBySegment.get(r.segmentId)?.has(r.attempt))
        .map((r) => ({
          profileId: r.profileId,
          male: r.male,
          segmentId: r.segmentId,
          attempt: r.attempt,
          elapsedMs: r.elapsedMs,
        }));

      if (!passages.length) {
        continue;
      }

      const passageResults = this.calculator.calculatePassages({ passages, table, mode });

      // Очки за каждый проезд (детализация по сегменту) для клиента.
      for (const result of passageResults) {
        if (result.male === null) {
          continue;
        }
        const gender: TSegmentScoringGender = result.male ? 'male' : 'female';
        points.push({
          seriesId: new Types.ObjectId(seriesId),
          stageOrder,
          mode,
          gender,
          profileId: result.profileId,
          segmentId: result.segmentId,
          attempt: result.attempt,
          place: result.place,
          points: result.points,
        });
      }
    }

    return points;
  }

  /**
   * Генеральный сегментный зачёт: сумма очков этапов по mode × полу × райдеру.
   */
  public buildGrandStandings(
    stagePoints: Omit<TSeriesSegmentPoints, '_id' | 'createdAt' | 'updatedAt'>[]
  ): Omit<TSeriesSegmentPoints, '_id' | 'createdAt' | 'updatedAt'>[] {
    const grand = new Map<
      string,
      Omit<TSeriesSegmentPoints, '_id' | 'createdAt' | 'updatedAt'>
    >();

    for (const point of stagePoints) {
      if (point.stageOrder === 0) {
        continue;
      }
      const key = `${point.mode}:${point.gender}:${point.profileId}`;
      const current = grand.get(key);
      if (current) {
        current.points += point.points;
        continue;
      }
      grand.set(key, {
        seriesId: point.seriesId,
        stageOrder: 0,
        mode: point.mode,
        gender: point.gender,
        profileId: point.profileId,
        segmentId: null,
        attempt: null,
        place: null,
        points: point.points,
      });
    }

    return [...grand.values()];
  }

  private toPlain(settings: TSeriesSegmentScoring): TSeriesSegmentScoring {
    return {
      ...settings,
      seriesId: String(settings.seriesId),
      pointsTable: settings.pointsTable ? String(settings.pointsTable) : null,
    };
  }
}
