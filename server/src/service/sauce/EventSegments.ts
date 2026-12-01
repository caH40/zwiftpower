import pLimit from 'p-limit';

import { sauceRpc } from './sauce-rpc.js';

// types
import {
  TAthleteSegmentResult,
  TAthleteSegmentResults,
  TEventSegmentsInfo,
  TSauceAthlete,
  TSauceEvent,
  TSauceRoute,
  TSauceSegment,
  TSauceSegmentResult,
  TSegmentBest,
  TSegmentBestLap,
  TSegmentBestResult,
  TSegmentsBestResults,
} from '../../types/sauce.types.js';

// Количество одновременных запросов к Sauce for Zwift.
const RPC_CONCURRENCY = 3;
// Запас окна запроса результатов до старта и после окончания заезда.
const WINDOW_BEFORE_MS = 10 * 60 * 1000;
const WINDOW_AFTER_MS = 30 * 60 * 1000;
// Время жизни кэша данных события (событие, маршрут, список сегментов).
const EVENT_CONTEXT_CACHE_TTL_MS = 10 * 60 * 1000;

type TSubgroupInfo = {
  id: number;
  ts: number | null;
  end: number | null;
  routeId: number | null;
};

type TEventContext = {
  event: TSauceEvent;
  subgroupIds: Set<number>;
  segmentIds: number[];
  from: string;
  to: string;
  fromMs: number;
  toMs: number;
};

type TSegmentData = {
  segmentId: number;
  segment: TSauceSegment | null;
  results: TSauceSegmentResult[];
};

const eventContextCache = new Map<number, { value: TEventContext; expiresAt: number }>();

/**
 * Сервис данных по сегментам заезда из Sauce for Zwift (локальный RPC API).
 */
export class EventSegmentsService {
  /**
   * Атлет и все его результаты на сегментах заезда.
   *
   * @param {Object} params - Параметры запроса.
   * @param {number} params.eventId - Id заезда в Zwift.
   * @param {number} params.athleteId - Id атлета в Zwift.
   * @returns {Promise<TAthleteSegmentResults>} Данные атлета и его результаты по сегментам.
   */
  async getAthleteSegmentResults({
    eventId,
    athleteId,
  }: {
    eventId: number;
    athleteId: number;
  }): Promise<TAthleteSegmentResults> {
    const context = await this.getEventContext(eventId);

    const [segmentsData, athlete] = await Promise.all([
      this.loadSegments(context, { athleteId }),
      this.getAthlete(athleteId),
    ]);

    const results: TAthleteSegmentResult[] = [];

    for (const { segmentId, segment, results: rawResults } of segmentsData) {
      const athleteResults = rawResults
        .filter(
          (result) => Number(result.athleteId) === athleteId && this.isEventResult(result, context)
        )
        .sort((a, b) => Number(a.ts) - Number(b.ts));

      athleteResults.forEach((result, index) => {
        results.push({
          segmentId,
          segmentName: segment?.name ?? null,
          segmentDistance: segment?.distance ?? null,
          attempt: index + 1,
          ts: Number(result.ts),
          elapsed: Number(result.elapsed),
          avgPower: result.avgPower ?? null,
          avgHR: result.avgHR ?? null,
          eventSubgroupId: result.eventSubgroupId != null ? Number(result.eventSubgroupId) : null,
        });
      });
    }

    results.sort((a, b) => a.ts - b.ts);

    return { event: this.toEventInfo(context), athlete, results };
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
    const segmentsData = await this.loadSegments(context);

    const segments: TSegmentBest[] = segmentsData.map(({ segmentId, segment, results }) => {
      const eventResults = results.filter((result) => this.isEventResult(result, context));

      return {
        segmentId,
        segmentName: segment?.name ?? null,
        segmentDistance: segment?.distance ?? null,
        best: this.getBestResult(eventResults),
        laps: this.getBestResultsByLap(eventResults),
      };
    });

    return { event: this.toEventInfo(context), segments };
  }

  /**
   * Загрузка результатов по всем сегментам заезда.
   * Ошибки отдельных сегментов не прерывают запрос (кроме случая, когда не удалось получить
   * результаты ни по одному сегменту).
   *
   * @param {TEventContext} context - Данные события и окно времени.
   * @param {Object} [options] - Дополнительные параметры запроса результатов.
   * @param {number} [options.athleteId] - Фильтр по атлету.
   * @returns {Promise<TSegmentData[]>} Результаты по сегментам.
   */
  private async loadSegments(
    context: TEventContext,
    options: { athleteId?: number } = {}
  ): Promise<TSegmentData[]> {
    const limit = pLimit(RPC_CONCURRENCY);

    let failedCount = 0;
    let receivedCount = 0;

    const segmentsData = await Promise.all(
      context.segmentIds.map((segmentId) =>
        limit(async (): Promise<TSegmentData> => {
          const segment = await this.getSegment(segmentId);

          try {
            const results = await this.getSegmentResults(segmentId, {
              ...(options.athleteId ? { athleteId: options.athleteId } : {}),
              from: context.from,
              to: context.to,
            });

            receivedCount += 1;

            return { segmentId, segment, results };
          } catch {
            failedCount += 1;

            return { segmentId, segment, results: [] };
          }
        })
      )
    );

    if (!receivedCount && failedCount) {
      throw new Error(
        `Не удалось получить результаты сегментов заезда ${context.event.id} из Sauce for Zwift`
      );
    }

    return segmentsData;
  }

  /**
   * Получение данных события и параметров заезда (маршрут, сегменты, окно времени).
   * Результат кэшируется на короткое время.
   *
   * @param {number} eventId - Id заезда в Zwift.
   * @returns {Promise<TEventContext>} Данные события и сегментов.
   */
  private async getEventContext(eventId: number): Promise<TEventContext> {
    const cached = eventContextCache.get(eventId);

    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    const event = await this.loadEvent(eventId);

    if (!event) {
      throw new Error(`Событие с id: ${eventId} не найдено в Sauce for Zwift`);
    }

    const subgroups = this.getSubgroups(event);
    const subgroupIds = new Set(subgroups.map((subgroup) => subgroup.id));

    const starts = subgroups
      .map((subgroup) => subgroup.ts)
      .filter((ts): ts is number => ts !== null);
    const ends = subgroups
      .map((subgroup) => subgroup.end)
      .filter((end): end is number => end !== null);

    const eventTs = this.toMs(event.ts) ?? this.toMs(event.eventStart);
    const startMs = starts.length ? Math.min(...starts) : eventTs;
    const endMs = ends.length
      ? Math.max(...ends)
      : startMs
        ? startMs + 4 * 60 * 60 * 1000
        : null;

    if (!startMs || !endMs || startMs >= endMs) {
      throw new Error(`Не удалось определить время проведения события ${eventId}`);
    }

    const segmentIds = await this.getSegmentIds(event, subgroups);

    if (!segmentIds.length) {
      throw new Error(
        `Не удалось определить сегменты события ${eventId} (маршрут ${event.routeId ?? 'неизвестен'})`
      );
    }

    const value: TEventContext = {
      event,
      subgroupIds,
      segmentIds,
      fromMs: startMs - WINDOW_BEFORE_MS,
      toMs: endMs + WINDOW_AFTER_MS,
      from: new Date(startMs - WINDOW_BEFORE_MS).toISOString(),
      to: new Date(endMs + WINDOW_AFTER_MS).toISOString(),
    };

    eventContextCache.set(eventId, {
      value,
      expiresAt: Date.now() + EVENT_CONTEXT_CACHE_TTL_MS,
    });

    return value;
  }

  /**
   * Загрузка события: обычное, приватный митап или из кэша Sauce.
   *
   * @param {number} eventId - Id заезда в Zwift.
   * @returns {Promise<TSauceEvent | null>} Событие или null.
   */
  private async loadEvent(eventId: number): Promise<TSauceEvent | null> {
    try {
      const event = await sauceRpc<TSauceEvent | null | undefined>('getEvent', eventId);
      if (event) {
        return event;
      }
    } catch {
      // Событие может быть приватным митапом или отсутствовать в API.
    }

    try {
      const meetupEvent = await sauceRpc<TSauceEvent | null | undefined>('getEvent', eventId, {
        meetup: true,
      });
      if (meetupEvent) {
        return meetupEvent;
      }
    } catch {
      // Приватный митап тоже может быть недоступен.
    }

    try {
      const cachedEvent = await sauceRpc<TSauceEvent | null | undefined>('getCachedEvent', eventId);
      return cachedEvent ?? null;
    } catch {
      return null;
    }
  }

  /**
   * Подгруппы события с временем старта, окончания и маршрутом.
   *
   * @param {TSauceEvent} event - Событие Sauce.
   * @returns {TSubgroupInfo[]} Подгруппы события.
   */
  private getSubgroups(event: TSauceEvent): TSubgroupInfo[] {
    return (event.eventSubgroups ?? [])
      .map((subgroup) => ({
        id: Number(subgroup.id),
        ts: this.toMs(subgroup.ts) ?? this.toMs(subgroup.eventSubgroupStart),
        end: this.toMs(subgroup.endTS) ?? this.toMs(subgroup.estimatedFinish),
        routeId: subgroup.routeId != null ? Number(subgroup.routeId) : null,
      }))
      .filter((subgroup) => Number.isFinite(subgroup.id) && subgroup.id > 0);
  }

  /**
   * Список сегментов маршрута(ов) события.
   * Если разметка маршрута недоступна — берутся все сегменты курса.
   *
   * @param {TSauceEvent} event - Событие Sauce.
   * @param {TSubgroupInfo[]} subgroups - Подгруппы события.
   * @returns {Promise<number[]>} Id сегментов.
   */
  private async getSegmentIds(
    event: TSauceEvent,
    subgroups: TSubgroupInfo[]
  ): Promise<number[]> {
    const routeIds = new Set<number>();

    if (event.routeId != null) {
      routeIds.add(Number(event.routeId));
    }

    for (const subgroup of subgroups) {
      if (subgroup.routeId) {
        routeIds.add(subgroup.routeId);
      }
    }

    const segmentIds = new Set<number>();

    for (const routeId of routeIds) {
      try {
        const route = await sauceRpc<TSauceRoute | null | undefined>('getRoute', routeId);

        for (const manifestItem of route?.manifest ?? []) {
          for (const segmentId of manifestItem.segmentIds ?? []) {
            const id = Number(segmentId);
            if (Number.isFinite(id) && id > 0) {
              segmentIds.add(id);
            }
          }
        }
      } catch {
        // Маршрут может отсутствовать в локальных данных Sauce.
      }
    }

    if (!segmentIds.size && event.courseId != null) {
      try {
        const courseSegments = await sauceRpc<TSauceSegment[] | null | undefined>(
          'getCourseSegments',
          Number(event.courseId)
        );

        for (const segment of courseSegments ?? []) {
          const id = Number(segment.id);
          if (Number.isFinite(id) && id > 0) {
            segmentIds.add(id);
          }
        }
      } catch {
        // Сегменты курса могут быть недоступны.
      }
    }

    return [...segmentIds];
  }

  /**
   * Метаданные сегмента (необязательны для ответа).
   *
   * @param {number} segmentId - Id сегмента.
   * @returns {Promise<TSauceSegment | null>} Сегмент или null.
   */
  private async getSegment(segmentId: number): Promise<TSauceSegment | null> {
    try {
      const segment = await sauceRpc<TSauceSegment | null | undefined>('getSegment', segmentId);
      return segment ?? null;
    } catch {
      return null;
    }
  }

  /**
   * Результаты прохождения сегмента.
   *
   * @param {number} segmentId - Id сегмента.
   * @param {Object} options - Параметры запроса результатов.
   * @param {number} [options.athleteId] - Фильтр по атлету.
   * @param {string} options.from - Начало окна времени (ISO).
   * @param {string} options.to - Конец окна времени (ISO).
   * @returns {Promise<TSauceSegmentResult[]>} Результаты сегмента.
   */
  private async getSegmentResults(
    segmentId: number,
    options: { athleteId?: number; from: string; to: string }
  ): Promise<TSauceSegmentResult[]> {
    const results = await sauceRpc<TSauceSegmentResult[] | null | undefined>(
      'getSegmentResults',
      segmentId,
      options
    );

    return Array.isArray(results) ? results : [];
  }

  /**
   * Данные атлета (для ответа клиенту).
   *
   * @param {number} athleteId - Id атлета в Zwift.
   * @returns {Promise<{ id: number; name: string | null; team: string | null } | null>} Атлет.
   */
  private async getAthlete(
    athleteId: number
  ): Promise<{ id: number; name: string | null; team: string | null } | null> {
    try {
      const athlete = await sauceRpc<TSauceAthlete | null | undefined>('getAthlete', athleteId);

      if (!athlete) {
        return null;
      }

      const name =
        athlete.fullname ||
        [athlete.firstName, athlete.lastName].filter(Boolean).join(' ') ||
        null;

      return { id: Number(athlete.id ?? athleteId), name, team: athlete.team ?? null };
    } catch {
      return null;
    }
  }

  /**
   * Проверка, что результат относится к участникам заезда.
   *
   * @param {TSauceSegmentResult} result - Результат сегмента.
   * @param {TEventContext} context - Данные события.
   * @returns {boolean} true, если результат из этого заезда.
   */
  private isEventResult(result: TSauceSegmentResult, context: TEventContext): boolean {
    const subgroupId = result.eventSubgroupId != null ? Number(result.eventSubgroupId) : 0;

    if (subgroupId && context.subgroupIds.size) {
      return context.subgroupIds.has(subgroupId);
    }

    return result.ts >= context.fromMs && result.ts <= context.toMs;
  }

  /**
   * Данные события для ответа клиенту.
   *
   * @param {TEventContext} context - Данные события.
   * @returns {TEventSegmentsInfo} Данные события.
   */
  private toEventInfo(context: TEventContext): TEventSegmentsInfo {
    return {
      id: Number(context.event.id),
      name: context.event.name ?? null,
      routeId: context.event.routeId != null ? Number(context.event.routeId) : null,
      laps: context.event.laps != null ? Number(context.event.laps) : null,
      from: context.from,
      to: context.to,
    };
  }

  /**
   * Преобразование результата сегмента к виду для клиента.
   *
   * @param {TSauceSegmentResult} result - Результат сегмента.
   * @returns {TSegmentBestResult} Результат для клиента.
   */
  private toBestResult(result: TSauceSegmentResult): TSegmentBestResult {
    return {
      athleteId: Number(result.athleteId),
      elapsed: Number(result.elapsed),
      ts: Number(result.ts),
      eventSubgroupId: result.eventSubgroupId != null ? Number(result.eventSubgroupId) : null,
    };
  }

  /**
   * Лучший результат по сегменту среди всех прохождений.
   *
   * @param {TSauceSegmentResult[]} results - Результаты сегмента.
   * @returns {TSegmentBestResult | null} Лучший результат.
   */
  private getBestResult(results: TSauceSegmentResult[]): TSegmentBestResult | null {
    if (!results.length) {
      return null;
    }

    const best = results.reduce((acc, current) =>
      Number(current.elapsed) < Number(acc.elapsed) ? current : acc
    );

    return this.toBestResult(best);
  }

  /**
   * Лучшие результаты по сегменту на каждом круге.
   * Круг определяется порядковым номером прохождения сегмента атлетом.
   *
   * @param {TSauceSegmentResult[]} results - Результаты сегмента.
   * @returns {TSegmentBestLap[]} Лучшие результаты по кругам.
   */
  private getBestResultsByLap(results: TSauceSegmentResult[]): TSegmentBestLap[] {
    const resultsByAthlete = new Map<number, TSauceSegmentResult[]>();

    for (const result of results) {
      const athleteId = Number(result.athleteId);
      const athleteResults = resultsByAthlete.get(athleteId) ?? [];
      athleteResults.push(result);
      resultsByAthlete.set(athleteId, athleteResults);
    }

    const bestByLap = new Map<number, TSegmentBestResult>();

    for (const athleteResults of resultsByAthlete.values()) {
      athleteResults
        .sort((a, b) => Number(a.ts) - Number(b.ts))
        .forEach((result, index) => {
          const lap = index + 1;
          const current = bestByLap.get(lap);

          if (!current || Number(result.elapsed) < current.elapsed) {
            bestByLap.set(lap, this.toBestResult(result));
          }
        });
    }

    return [...bestByLap.entries()]
      .sort(([a], [b]) => a - b)
      .map(([lap, best]) => ({ lap, best }));
  }

  /**
   * Приведение времени Sauce (мс или ISO-строка) к миллисекундам.
   *
   * @param {number | string | null} [value] - Время.
   * @returns {number | null} Миллисекунды или null.
   */
  private toMs(value?: number | string | null): number | null {
    if (value == null) {
      return null;
    }

    const ms = typeof value === 'number' ? value : +new Date(value);

    return Number.isFinite(ms) && ms > 0 ? ms : null;
  }
}
