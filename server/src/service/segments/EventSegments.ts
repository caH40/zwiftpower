import { Types } from 'mongoose';

import { ZwiftEvent } from '../../Model/ZwiftEvent.js';
import { ZwiftResult } from '../../Model/ZwiftResult.js';

import { getGameInfo, getSegmentResults } from './zwift-segments-api.js';

// types
import {
  TAthleteSegmentResults,
  TEventSegmentResult,
  TEventSegmentsInfo,
  TSegmentBest,
  TSegmentBestLap,
  TSegmentBestResult,
  TSegmentsBestResults,
  TZwiftSegmentResult,
} from '../../types/segments.types.js';

// Запас окна запроса результатов до старта и после окончания заезда.
const WINDOW_BEFORE_MS = 10 * 60 * 1000;
const WINDOW_AFTER_MS = 60 * 60 * 1000;
// Длительность заезда по умолчанию, если в БД нет данных.
const DEFAULT_EVENT_DURATION_MS = 4 * 60 * 60 * 1000;

type TSubgroupDB = {
  id: number;
  eventSubgroupStart: string | null;
  durationInSeconds: number | null;
  routeId: number | null;
  laps: number | null;
};

type TEventDB = {
  _id: Types.ObjectId;
  id: number;
  name: string | null;
  eventSubgroups: TSubgroupDB[];
};

type TEventContext = {
  event: TEventDB;
  segments: Map<string, string | null>; // segmentId -> название сегмента.
  from: Date;
  to: Date;
};

/**
 * Сервис данных по сегментам заезда из API Zwift (без сторонних приложений).
 * Данные берутся из серверного API Zwift, без расчётов по FIT-файлам.
 */
export class EventSegmentsService {
  /**
   * Атлет и все его результаты на сегментах заезда.
   *
   * @param {Object} params - Параметры запроса.
   * @param {number} params.eventId - Id заезда в Zwift.
   * @param {number} params.athleteId - Id атлета в Zwift.
   * @returns {Promise<TAthleteSegmentResults>} Результаты атлета по сегментам.
   */
  async getAthleteSegmentResults({
    eventId,
    athleteId,
  }: {
    eventId: number;
    athleteId: number;
  }): Promise<TAthleteSegmentResults> {
    const context = await this.getEventContext(eventId);

    const results = await getSegmentResults({
      segmentIds: [...context.segments.keys()],
      from: context.from,
      to: context.to,
      athleteId,
    });

    const athleteResults = results.filter(
      (result) => result.athleteId === athleteId && context.segments.has(result.segmentId)
    );

    // Нумерация прохождений сегмента (кругов) для каждого сегмента отдельно.
    const attempts = new Map<string, number>();

    const rows: TEventSegmentResult[] = athleteResults
      .sort((a, b) => a.ts - b.ts)
      .map((result) => {
        const attempt = (attempts.get(result.segmentId) ?? 0) + 1;
        attempts.set(result.segmentId, attempt);

        return this.toEventSegmentResult(result, context, attempt);
      });

    return {
      event: this.toEventInfo(context),
      athleteId,
      results: rows,
    };
  }

  /**
   * Лучшие результаты по всем сегментам заезда, в том числе на каждом круге.
   *
   * @param {Object} params - Параметры запроса.
   * @param {number} params.eventId - Id заезда в Zwift.
   * @returns {Promise<TSegmentsBestResults>} Лучшие результаты по сегментам.
   */
  async getSegmentsBestResults({
    eventId,
  }: {
    eventId: number;
  }): Promise<TSegmentsBestResults> {
    const context = await this.getEventContext(eventId);
    const participantIds = await this.getParticipantIds(context.event._id);

    const results = await getSegmentResults({
      segmentIds: [...context.segments.keys()],
      from: context.from,
      to: context.to,
    });

    const eventResults = results.filter(
      (result) =>
        context.segments.has(result.segmentId) &&
        (participantIds.size === 0 || participantIds.has(result.athleteId))
    );

    const segments: TSegmentBest[] = [...context.segments.entries()].map(
      ([segmentId, segmentName]) => {
        const segmentResults = eventResults.filter((result) => result.segmentId === segmentId);

        return {
          segmentId,
          segmentName,
          best: this.getBestResult(segmentResults, context),
          laps: this.getBestResultsByLap(segmentResults, context),
        };
      }
    );

    return { event: this.toEventInfo(context), segments };
  }

  /**
   * Данные заезда и его сегментов (маршруты из БД, сегменты из справочника Zwift).
   *
   * @param {number} eventId - Id заезда в Zwift.
   * @returns {Promise<TEventContext>} Данные заезда и сегментов.
   */
  private async getEventContext(eventId: number): Promise<TEventContext> {
    const event = await ZwiftEvent.findOne({ id: eventId })
      .populate<{ eventSubgroups: TSubgroupDB[] }>({
        path: 'eventSubgroups',
        select: 'id eventSubgroupStart durationInSeconds routeId laps',
      })
      .lean<TEventDB>();

    if (!event) {
      throw new Error(`Заезд с id: ${eventId} не найден в базе данных сайта`);
    }

    const subgroups = event.eventSubgroups ?? [];
    const starts = subgroups
      .map((subgroup) => this.toMs(subgroup.eventSubgroupStart))
      .filter((ts): ts is number => ts !== null);

    if (!starts.length) {
      throw new Error(`У заезда ${eventId} не определено время старта подгрупп`);
    }

    const startMs = Math.min(...starts);
    const endMs = Math.max(
      ...subgroups.map((subgroup) => {
        const subgroupStart = this.toMs(subgroup.eventSubgroupStart) ?? startMs;
        const duration = subgroup.durationInSeconds
          ? subgroup.durationInSeconds * 1000
          : DEFAULT_EVENT_DURATION_MS;

        return subgroupStart + duration;
      })
    );

    const from = new Date(startMs - WINDOW_BEFORE_MS);
    const to = new Date(Math.max(endMs, startMs + DEFAULT_EVENT_DURATION_MS) + WINDOW_AFTER_MS);

    const routeIds = [
      ...new Set(
        subgroups
          .map((subgroup) => subgroup.routeId)
          .filter((routeId): routeId is number => routeId != null)
      ),
    ];

    if (!routeIds.length) {
      throw new Error(`У заезда ${eventId} не определены маршруты подгрупп`);
    }

    const gameInfo = await getGameInfo();

    const segments = new Map<string, string | null>();

    for (const segment of gameInfo.segments) {
      if (segment.onRoutes.some((routeId) => routeIds.includes(routeId))) {
        segments.set(segment.id, segment.name);
      }
    }

    if (!segments.size) {
      throw new Error(`Не найдены сегменты для маршрутов заезда ${eventId}`);
    }

    return { event, segments, from, to };
  }

  /**
   * Id участников заезда (по сохранённым результатам заезда).
   *
   * @param {Types.ObjectId} zwiftEventId - _id заезда в БД сайта.
   * @returns {Promise<Set<number>>} Id атлетов.
   */
  private async getParticipantIds(zwiftEventId: Types.ObjectId): Promise<Set<number>> {
    const results = await ZwiftResult.find(
      { zwiftEventId },
      { profileId: true, _id: false }
    ).lean<{ profileId: number | null }[]>();

    return new Set(
      results
        .map((result) => result.profileId)
        .filter((profileId): profileId is number => profileId != null)
    );
  }

  /**
   * Лучший результат по сегменту среди всех прохождений участников заезда.
   *
   * @param {TZwiftSegmentResult[]} results - Результаты сегмента.
   * @param {TEventContext} context - Данные заезда.
   * @returns {TSegmentBestResult | null} Лучший результат.
   */
  private getBestResult(
    results: TZwiftSegmentResult[],
    context: TEventContext
  ): TSegmentBestResult | null {
    if (!results.length) {
      return null;
    }

    const best = results.reduce((acc, current) =>
      current.elapsedMs < acc.elapsedMs ? current : acc
    );

    return this.toBestResult(best, context, 1);
  }

  /**
   * Лучшие результаты по сегменту на каждом круге.
   * Круг определяется порядковым номером прохождения сегмента атлетом.
   *
   * @param {TZwiftSegmentResult[]} results - Результаты сегмента.
   * @param {TEventContext} context - Данные заезда.
   * @returns {TSegmentBestLap[]} Лучшие результаты по кругам.
   */
  private getBestResultsByLap(
    results: TZwiftSegmentResult[],
    context: TEventContext
  ): TSegmentBestLap[] {
    const resultsByAthlete = new Map<number, TZwiftSegmentResult[]>();

    for (const result of results) {
      const athleteResults = resultsByAthlete.get(result.athleteId) ?? [];
      athleteResults.push(result);
      resultsByAthlete.set(result.athleteId, athleteResults);
    }

    const bestByLap = new Map<number, { result: TZwiftSegmentResult; attempt: number }>();

    for (const athleteResults of resultsByAthlete.values()) {
      athleteResults
        .sort((a, b) => a.ts - b.ts)
        .forEach((result, index) => {
          const lap = index + 1;
          const current = bestByLap.get(lap);

          if (!current || result.elapsedMs < current.result.elapsedMs) {
            bestByLap.set(lap, { result, attempt: index + 1 });
          }
        });
    }

    return [...bestByLap.entries()]
      .sort(([a], [b]) => a - b)
      .map(([lap, { result }]) => ({
        lap,
        best: this.toBestResult(result, context, lap),
      }));
  }

  /**
   * Преобразование результата сегмента к виду для клиента.
   *
   * @param {TZwiftSegmentResult} result - Результат сегмента.
   * @param {TEventContext} context - Данные заезда.
   * @param {number} attempt - Номер прохождения (круг).
   * @returns {TEventSegmentResult} Результат для клиента.
   */
  private toEventSegmentResult(
    result: TZwiftSegmentResult,
    context: TEventContext,
    attempt: number
  ): TEventSegmentResult {
    return {
      segmentId: result.segmentId,
      segmentName: context.segments.get(result.segmentId) ?? null,
      athleteId: result.athleteId,
      firstName: result.firstName,
      lastName: result.lastName,
      attempt,
      ts: result.ts,
      elapsedSeconds: result.elapsedMs / 1000,
      avgPower: result.avgPower,
      weightKg: result.weightGrams != null ? result.weightGrams / 1000 : null,
    };
  }

  /**
   * Преобразование результата сегмента к виду лучшего результата.
   *
   * @param {TZwiftSegmentResult} result - Результат сегмента.
   * @param {TEventContext} context - Данные заезда.
   * @param {number} attempt - Номер прохождения (круг).
   * @returns {TSegmentBestResult} Лучший результат.
   */
  private toBestResult(
    result: TZwiftSegmentResult,
    context: TEventContext,
    attempt: number
  ): TSegmentBestResult {
    return {
      athleteId: result.athleteId,
      firstName: result.firstName,
      lastName: result.lastName,
      attempt,
      ts: result.ts,
      elapsedSeconds: result.elapsedMs / 1000,
      avgPower: result.avgPower,
    };
  }

  /**
   * Данные заезда для ответа клиенту.
   *
   * @param {TEventContext} context - Данные заезда.
   * @returns {TEventSegmentsInfo} Данные заезда.
   */
  private toEventInfo(context: TEventContext): TEventSegmentsInfo {
    return {
      id: context.event.id,
      name: context.event.name,
      from: context.from.toISOString(),
      to: context.to.toISOString(),
      segmentsCount: context.segments.size,
    };
  }

  /**
   * Приведение времени из БД к миллисекундам.
   *
   * @param {string | null} value - Время в ISO-формате.
   * @returns {number | null} Миллисекунды или null.
   */
  private toMs(value: string | null): number | null {
    if (!value) {
      return null;
    }

    const ms = +new Date(value);

    return Number.isFinite(ms) ? ms : null;
  }
}
