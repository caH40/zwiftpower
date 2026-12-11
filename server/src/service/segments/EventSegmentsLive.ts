import { Types } from 'mongoose';

import { SegmentResultLive } from '../../Model/SegmentResultLive.js';
import { Rider } from '../../Model/Rider.js';
import { ZwiftEvent } from '../../Model/ZwiftEvent.js';
import { ZwiftResult } from '../../Model/ZwiftResult.js';
import { ZwiftSignedRiders } from '../../Model/ZwiftSignedRiders.js';

import { getRequest } from '../zwift/api/request-get.js';
import { getTokenForEvent } from '../zwift/token.js';
import { acquireLock, releaseLock } from '../jobs/lock.js';
import { handleAndLogError } from '../../errors/error.js';
import { getSegmentResults } from './zwift-segments-api.js';
import { SegmentsCatalogService } from './SegmentsCatalog.js';
import { getSegmentPassCounts } from './route-segments.js';

// types
import { SegmentResultSchema } from '../../types/model.interface.js';
import {
  TLiveSegmentsBestResults,
  TLiveSegmentsRefreshResult,
  TSegmentBest,
  TSegmentBestLap,
  TSegmentBestResult,
  TSegmentRiderProfile,
  TSegmentsBestResults,
  TZwiftSegmentResult,
} from '../../types/segments.types.js';
import { SignedRiderFromZwiftAPI } from '../../types/zwiftAPI/signedRidersFromZwift.interface.js';

// Запас окна запроса результатов до старта заезда.
const WINDOW_BEFORE_MS = 10 * 60 * 1000;
// Через сколько после окончания заезда онлайн-результаты перестают обновляться.
const LIVE_AFTER_MS = 60 * 60 * 1000;
// Длительность заезда по умолчанию, если в БД нет данных.
const DEFAULT_EVENT_DURATION_MS = 4 * 60 * 60 * 1000;
// Количество документов в одной вставке.
const INSERT_BATCH_SIZE = 1000;
// Размер страницы участников подгруппы в API Zwift.
const ENTRANTS_PAGE_SIZE = 100;
// Максимальное количество страниц участников (защита от бесконечной пагинации).
const ENTRANTS_MAX_PAGES = 20;
// Блокировка обновления онлайн-сегментов заезда.
const LIVE_LOCK_TYPE = 'signed';
const LIVE_JOB_ID = 'zp-live-segments';

type TSubgroupDB = {
  _id: Types.ObjectId;
  id: number;
  eventSubgroupStart: string | null;
  durationInSeconds: number | null;
  routeId: number | null;
  laps: number | null;
  subgroupLabel: string | null;
};

type TEventDB = {
  _id: Types.ObjectId;
  id: number;
  name: string | null;
  organizer: string | null;
  organizerId?: Types.ObjectId | null;
  eventSubgroups: TSubgroupDB[];
};

type TEventWindow = {
  event: TEventDB;
  from: Date;
  to: Date;
  startMs: number;
  endMs: number;
  lapsLimit: number | null;
};

type TSegmentInfo = {
  name: string | null;
  order: number;
  passCount: number; // Сколько раз сегмент проезжается за один круг.
};

// Подгруппа, по которой собираются онлайн-результаты.
type TLiveSubgroup = {
  subgroup: TSubgroupDB;
  startMs: number; // Время старта подгруппы, мс.
  participants: Set<number>; // Зарегистрировавшиеся в игре участники подгруппы.
  segments: Map<string, TSegmentInfo>; // Сегменты маршрута подгруппы.
};

type TSegmentBestWinner = {
  _id: { segmentId: string; profileId: number; attempt: number };
  result: SegmentResultSchema;
};

// Новый документ онлайн-результата (без служебных полей Mongo).
type TNewSegmentResult = Omit<SegmentResultSchema, '_id' | 'createdAt' | 'updatedAt'>;

type TRiderProfileDB = {
  zwiftId: number;
  firstName?: string | null;
  lastName?: string | null;
  imageSrc?: string | null;
  countryAlpha3?: string | null;
  male?: boolean | null;
};

type TSegmentBestGroup = {
  segmentId: string;
  segmentName: string | null;
  segmentOrder: number;
  passCount: number; // Максимальное число прохождений сегмента на круг.
  best: Map<number, TSegmentBestResult>; // profileId → лучший результат за весь заезд.
  passes: Map<string, TSegmentBestLap>; // `${lap}:${pass}` → результаты на этом прохождении.
};

// Сортировка результатов по времени прохождения сегмента.
const byElapsedSeconds = (a: TSegmentBestResult, b: TSegmentBestResult): number =>
  a.elapsedSeconds - b.elapsedSeconds;

/**
 * Сервис онлайн-результатов на сегментах текущего заезда.
 * Участники берутся из API Zwift (`participation=registered`) после старта заезда,
 * прохождения сегментов сохраняются в отдельную коллекцию SegmentResultLive.
 */
export class EventSegmentsLiveService {
  // Время последнего обновления по заезду (в памяти процесса).
  private static lastUpdated = new Map<number, string>();

  /**
   * Лучшие результаты райдеров на сегментах текущего заезда из онлайн-коллекции.
   *
   * @param {Object} params - Параметры запроса.
   * @param {number} params.eventId - Id заезда в Zwift.
   * @returns {Promise<TLiveSegmentsBestResults>} Онлайн-результаты по сегментам.
   */
  async getLiveSegmentsBest({
    eventId,
  }: {
    eventId: number;
  }): Promise<TLiveSegmentsBestResults> {
    const window = await this.getEventWindow(eventId);
    const now = Date.now();
    const lastDoc = await SegmentResultLive.findOne({ eventId }, { updatedAt: true })
      .sort({ updatedAt: -1 })
      .lean<{ updatedAt: Date }>();

    const results = await this.aggregateBestResults(eventId, window.lapsLimit);

    // Параметры сегментов (тип, дистанция, набор высоты, уклон) для строки под названием.
    const paramsMap = await new SegmentsCatalogService().getParamsByIds(
      results.groups.map((group) => group.segmentId)
    );

    const segments: TSegmentBest[] = results.groups
      .sort((a, b) => a.segmentOrder - b.segmentOrder)
      .map((group) => ({
        segmentId: group.segmentId,
        segmentName: group.segmentName,
        passCount: group.passCount,
        params: paramsMap.get(group.segmentId) ?? null,
        // Сначала лучший результат: сортировка по времени прохождения сегмента.
        results: [...group.best.values()].sort(byElapsedSeconds),
        laps: [...group.passes.values()]
          .sort((a, b) => a.lap - b.lap || a.pass - b.pass)
          .map((passage): TSegmentBestLap => ({
            ...passage,
            results: [...passage.results].sort(byElapsedSeconds),
          })),
      }));

    return {
      event: this.toEventInfo(window, segments.length),
      segments,
      isLive: this.isLiveWindow(window, now),
      updatedAt:
        EventSegmentsLiveService.lastUpdated.get(eventId) ??
        lastDoc?.updatedAt?.toISOString() ??
        null,
    };
  }

  /**
   * Сбор онлайн-результатов сегментов заезда: участники из API Zwift и прохождения сегментов
   * с момента старта заезда до текущего времени.
   *
   * @param {Object} params - Параметры обновления.
   * @param {number} params.eventId - Id заезда в Zwift.
   * @returns {Promise<TLiveSegmentsRefreshResult>} Результат обновления.
   */
  async refreshLiveSegments({
    eventId,
  }: {
    eventId: number;
  }): Promise<TLiveSegmentsRefreshResult> {
    const window = await this.getEventWindow(eventId);
    const now = Date.now();

    // До старта собирать нечего: сегменты ещё никто не проехал.
    if (now < window.startMs - WINDOW_BEFORE_MS) {
      return { isLive: false, updatedAt: null, participants: 0, results: 0 };
    }

    const lockKey = `live-segments:${eventId}`;
    const isLocked = await acquireLock({
      key: lockKey,
      jobId: LIVE_JOB_ID,
      type: LIVE_LOCK_TYPE,
    });

    if (!isLocked) {
      // Обновление уже выполняется другим процессом.
      return {
        isLive: this.isLiveWindow(window, now),
        updatedAt: EventSegmentsLiveService.lastUpdated.get(eventId) ?? null,
        participants: 0,
        results: 0,
      };
    }

    try {
      const liveSubgroups = await this.getLiveSubgroups(window.event, now);

      if (!liveSubgroups.length) {
        return {
          isLive: this.isLiveWindow(window, now),
          updatedAt: null,
          participants: 0,
          results: 0,
        };
      }

      // Нумерация прохождений сегмента (кругов) для каждого атлета отдельно.
      // Прохождения сверх количества кругов заезда не сохраняются.
      const attempts = new Map<string, number>();
      const seenResults = new Set<string>();
      const participants = new Set<number>();
      const rows: TNewSegmentResult[] = [];

      for (const liveSubgroup of liveSubgroups) {
        const { startMs, segments } = liveSubgroup;

        if (!liveSubgroup.participants.size || !segments.size) {
          continue;
        }

        for (const athleteId of liveSubgroup.participants) {
          participants.add(athleteId);
        }

        let results: TZwiftSegmentResult[];

        try {
          // Окно запроса начинается со старта подгруппы: прохождения до её старта
          // (разминка на маршруте) в зачёт заезда не идут. Подгруппы стартуют в разное время,
          // поэтому запрос выполняется отдельно по каждой подгруппе.
          results = await getSegmentResults({
            segmentIds: [...segments.keys()],
            from: new Date(startMs),
            to: window.to,
          });
        } catch (error) {
          handleAndLogError(error);
          continue;
        }

        for (const result of results.sort((a, b) => a.ts - b.ts)) {
          const segment = segments.get(result.segmentId);

          if (!segment || !liveSubgroup.participants.has(result.athleteId)) {
            continue;
          }

          // Одно прохождение сегмента атлетом может прийти в ответе дважды.
          const resultKey = `${result.segmentId}:${result.athleteId}:${result.ts}`;

          if (seenResults.has(resultKey)) {
            continue;
          }

          seenResults.add(resultKey);

          const attemptKey = `${result.segmentId}:${result.athleteId}`;
          const attempt = (attempts.get(attemptKey) ?? 0) + 1;
          attempts.set(attemptKey, attempt);

          const passCount = segment.passCount || 1;
          const lap = Math.ceil(attempt / passCount);
          const pass = ((attempt - 1) % passCount) + 1;
          const subgroupLaps = Number(liveSubgroup.subgroup.laps) || null;

          if (subgroupLaps && attempt > subgroupLaps * passCount) {
            continue;
          }

          rows.push({
            eventId,
            segmentId: result.segmentId,
            segmentName: segment.name,
            segmentOrder: segment.order,
            profileId: result.athleteId,
            firstName: result.firstName,
            lastName: result.lastName,
            subgroupLabel: liveSubgroup.subgroup.subgroupLabel,
            attempt,
            lap,
            pass,
            passCount,
            ts: result.ts,
            elapsedMs: result.elapsedMs,
            avgPower: result.avgPower,
            weightGrams: result.weightGrams,
            activityId: result.activityId,
          });
        }
      }

      await SegmentResultLive.deleteMany({ eventId });

      for (let index = 0; index < rows.length; index += INSERT_BATCH_SIZE) {
        await SegmentResultLive.insertMany(rows.slice(index, index + INSERT_BATCH_SIZE), {
          ordered: false,
        });
      }

      const updatedAt = new Date().toISOString();
      EventSegmentsLiveService.lastUpdated.set(eventId, updatedAt);

      return {
        isLive: this.isLiveWindow(window, now),
        updatedAt,
        participants: participants.size,
        results: rows.length,
      };
    } finally {
      // Без паузы: следующее обновление должно быть возможно через минуту.
      await releaseLock({ key: lockKey, jobId: LIVE_JOB_ID, cooldownMs: 0 });
    }
  }

  /**
   * Обновление онлайн-результатов для всех заездов, которые идут в данный момент.
   * Вызывается по расписанию.
   */
  async updateActiveEvents(): Promise<void> {
    const now = Date.now();
    const sixHoursAgo = now - 6 * 60 * 60 * 1000;

    // Флаг started обновляется раз в 63 минуты, поэтому заезд может быть ещё не отмечен
    // стартовавшим. Отбираем по времени старта, а не по флагу.
    const eventsDB = await ZwiftEvent.find(
      { hasResults: false },
      { _id: false, id: true, eventStart: true }
    )
      .sort({ eventStart: -1 })
      .limit(50)
      .lean<{ id: number; eventStart: string | null }[]>();

    const activeEvents = eventsDB
      .filter((event) => {
        const startMs = event.eventStart ? +new Date(event.eventStart) : NaN;

        return Number.isFinite(startMs) && startMs >= sixHoursAgo && startMs <= now;
      })
      .slice(0, 5);

    for (const event of activeEvents) {
      try {
        await this.refreshLiveSegments({ eventId: event.id });
      } catch (error) {
        // Ошибка одного заезда не должна останавливать остальные.
        handleAndLogError(error);
      }
    }
  }

  /**
   * Лучшие результаты по сегментам заезда (агрегация по онлайн-коллекции).
   *
   * @param {number} eventId - Id заезда в Zwift.
   * @param {number | null} lapsLimit - Количество кругов заезда.
   * @returns {Promise<{ groups: TSegmentBestGroup[] }>} Группы результатов по сегментам.
   */
  private async aggregateBestResults(
    eventId: number,
    lapsLimit: number | null
  ): Promise<{ groups: TSegmentBestGroup[] }> {
    const winners = await SegmentResultLive.aggregate<TSegmentBestWinner>([
      { $match: { eventId, ...(lapsLimit ? { lap: { $lte: lapsLimit } } : {}) } },
      { $addFields: { attemptOrder: { $ifNull: ['$attempt', '$lap'] } } },
      { $sort: { segmentId: 1, attemptOrder: 1, elapsedMs: 1 } },
      {
        $group: {
          _id: { segmentId: '$segmentId', profileId: '$profileId', attempt: '$attemptOrder' },
          result: { $first: '$$ROOT' },
        },
      },
    ]);

    const ridersMap = await this.getRidersProfiles(
      winners.map((winner) => winner._id.profileId)
    );

    const groups = new Map<string, TSegmentBestGroup>();

    for (const winner of winners) {
      const { segmentId, profileId, attempt } = winner._id;

      // Безымянные сегменты (road segments) не показываем.
      if (!winner.result.segmentName) {
        continue;
      }

      const group: TSegmentBestGroup = groups.get(segmentId) ?? {
        segmentId,
        segmentName: winner.result.segmentName,
        segmentOrder: winner.result.segmentOrder,
        passCount: 1,
        best: new Map<number, TSegmentBestResult>(),
        passes: new Map<string, TSegmentBestLap>(),
      };

      const bestResult = this.toBestResult(winner.result, attempt, ridersMap.get(profileId));

      // Результаты райдера на конкретном прохождении сегмента.
      const passageKey = `${bestResult.lap}:${bestResult.pass}`;
      const passage: TSegmentBestLap = group.passes.get(passageKey) ?? {
        lap: bestResult.lap,
        pass: bestResult.pass,
        passCount: bestResult.passCount,
        results: [],
      };
      passage.passCount = Math.max(passage.passCount, bestResult.passCount);
      passage.results.push(bestResult);
      group.passes.set(passageKey, passage);
      group.passCount = Math.max(group.passCount, bestResult.passCount);

      // Лучший результат райдера за весь заезд.
      const athleteBest = group.best.get(profileId);

      if (!athleteBest || bestResult.elapsedSeconds < athleteBest.elapsedSeconds) {
        group.best.set(profileId, bestResult);
      }

      groups.set(segmentId, group);
    }

    return { groups: [...groups.values()] };
  }

  /**
   * Подгруппы, которые уже стартовали: участники (зарегистрировавшиеся в игре)
   * и сегменты маршрута каждой подгруппы.
   * Список участников запрашивается только после старта подгруппы и сохраняется
   * в коллекцию зарегистрированных райдеров (ZwiftSignedRiders).
   *
   * @param {TEventDB} event - Данные заезда.
   * @param {number} now - Текущее время, мс.
   * @returns {Promise<TLiveSubgroup[]>} Подгруппы для сбора онлайн-результатов.
   */
  private async getLiveSubgroups(event: TEventDB, now: number): Promise<TLiveSubgroup[]> {
    const startedSubgroups = event.eventSubgroups
      .map((subgroup) => ({
        subgroup,
        startMs: this.toMs(subgroup.eventSubgroupStart),
      }))
      .filter(
        (item): item is { subgroup: TSubgroupDB; startMs: number } => item.startMs != null
      )
      .filter((item) => now >= item.startMs)
      .sort((a, b) => a.startMs - b.startMs);

    if (!startedSubgroups.length) {
      return [];
    }

    const segmentsByRoute = await this.getSegmentsByRoute(
      startedSubgroups.map((item) => item.subgroup.routeId)
    );
    const token = await this.getOrganizerToken(event);
    const storedParticipants = await this.getStoredParticipants(event, now);

    const liveSubgroups: TLiveSubgroup[] = [];

    for (const { subgroup, startMs } of startedSubgroups) {
      const participants = new Set<number>();

      if (token) {
        try {
          const riders = await this.fetchRegisteredRiders(subgroup.id, token);

          await this.saveRegisteredRiders(subgroup, riders);

          for (const rider of riders) {
            participants.add(rider.id);
          }
        } catch (error) {
          handleAndLogError(error);
        }
      }

      // Дополняем сохранёнными данными: часть райдеров могла не попасть в ответ API
      // (нет токена, поздний вход, ошибка запроса).
      const storedIds = storedParticipants.get(String(subgroup._id));

      if (storedIds) {
        for (const athleteId of storedIds) {
          participants.add(athleteId);
        }
      }

      liveSubgroups.push({
        subgroup,
        startMs,
        participants,
        segments: segmentsByRoute.get(subgroup.routeId ?? -1) ?? new Map(),
      });
    }

    return liveSubgroups;
  }

  /**
   * Сегменты по маршрутам подгрупп.
   *
   * @param {Array<number | null>} routeIds - Id маршрутов Zwift.
   * @returns {Promise<Map<number, Map<string, TSegmentInfo>>>} Сегменты по каждому маршруту.
   */
  private async getSegmentsByRoute(
    routeIds: Array<number | null>
  ): Promise<Map<number, Map<string, TSegmentInfo>>> {
    const ids = [...new Set(routeIds)].filter((routeId): routeId is number => routeId != null);
    const segmentsByRoute = new Map<number, Map<string, TSegmentInfo>>();

    for (const routeId of ids) {
      segmentsByRoute.set(routeId, new Map());
    }

    if (!ids.length) {
      return segmentsByRoute;
    }

    const segmentsCatalogService = new SegmentsCatalogService();
    const segmentsDB = await segmentsCatalogService.getForRoutes(ids);

    for (const routeId of ids) {
      const routeSegments = segmentsDB.filter((segment) =>
        segment.onRoutes?.includes(routeId)
      );
      const passCounts = getSegmentPassCounts(routeId, routeSegments);

      for (const segment of routeSegments) {
        // Безымянные сегменты — внутренние участки дорог, в таблицы не включаются.
        if (!segment.name) {
          continue;
        }

        segmentsByRoute.get(routeId)?.set(segment.id, {
          name: segment.name,
          order: segment.order,
          passCount: passCounts.get(segment.id) ?? 1,
        });
      }
    }

    return segmentsByRoute;
  }

  /**
   * Токен организатора заезда для запросов в API Zwift.
   *
   * @param {TEventDB} event - Данные заезда.
   * @returns {Promise<string | null>} Токен или null.
   */
  private async getOrganizerToken(event: TEventDB): Promise<string | null> {
    try {
      return await getTokenForEvent({
        organizerLabel: event.organizer ?? undefined,
        organizerId: event.organizerId ?? undefined,
      });
    } catch (error) {
      // Без токена организатора API Zwift недоступно — работаем на сохранённых данных.
      handleAndLogError(error);
      return null;
    }
  }

  /**
   * Все зарегистрировавшиеся в игре райдеры подгруппы (постранично).
   *
   * @param {number} subgroupId - Id подгруппы в Zwift.
   * @param {string} token - Токен организатора.
   * @returns {Promise<SignedRiderFromZwiftAPI[]>} Райдеры подгруппы.
   */
  private async fetchRegisteredRiders(
    subgroupId: number,
    token: string
  ): Promise<SignedRiderFromZwiftAPI[]> {
    const riders: SignedRiderFromZwiftAPI[] = [];

    for (let page = 0; page < ENTRANTS_MAX_PAGES; page++) {
      const start = page * ENTRANTS_PAGE_SIZE;
      const url = `events/subgroups/entrants/${subgroupId}/?limit=${ENTRANTS_PAGE_SIZE}&participation=registered&start=${start}&type=all`;

      const data: SignedRiderFromZwiftAPI[] | null = await getRequest({
        url,
        tokenOrganizer: token,
      });

      if (!data?.length) {
        break;
      }

      riders.push(...data);

      if (data.length < ENTRANTS_PAGE_SIZE) {
        break;
      }
    }

    return riders;
  }

  /**
   * Сохранение зарегистрировавшихся райдеров в коллекцию зарегистрированных.
   * Существующие записи не перезаписываются (сохраняются привязки к командам).
   *
   * @param {TSubgroupDB} subgroup - Подгруппа заезда.
   * @param {SignedRiderFromZwiftAPI[]} riders - Райдеры из API Zwift.
   */
  private async saveRegisteredRiders(
    subgroup: TSubgroupDB,
    riders: SignedRiderFromZwiftAPI[]
  ): Promise<void> {
    if (!riders.length) {
      return;
    }

    await ZwiftSignedRiders.bulkWrite(
      riders.map((rider) => ({
        updateOne: {
          filter: { subgroup: subgroup._id, id: rider.id },
          update: {
            $setOnInsert: {
              subgroup: subgroup._id,
              id: rider.id,
              firstName: rider.firstName,
              lastName: rider.lastName,
              male: rider.male,
              countryAlpha3: rider.countryAlpha3,
              countryCode: rider.countryCode,
              ...(rider.imageSrc ? { imageSrc: rider.imageSrc } : {}),
              age: rider.age,
              height: rider.height,
              weight: rider.weight,
              subgroupLabel: subgroup.subgroupLabel ?? 'E',
            },
          },
          upsert: true,
        },
      })),
      { ordered: false }
    );
  }

  /**
   * Участники по сохранённым данным: зарегистрированные и уже имеющие результаты заезда,
   * сгруппированные по подгруппам. Ещё не стартовавшие подгруппы не учитываются.
   *
   * @param {TEventDB} event - Данные заезда.
   * @param {number} now - Текущее время, мс.
   * @returns {Promise<Map<string, Set<number>>>} Id подгруппы → id атлетов.
   */
  private async getStoredParticipants(
    event: TEventDB,
    now: number
  ): Promise<Map<string, Set<number>>> {
    const startedSubgroups = event.eventSubgroups.filter((subgroup) => {
      const startMs = this.toMs(subgroup.eventSubgroupStart);

      return startMs != null && now >= startMs;
    });

    const participants = new Map<string, Set<number>>();

    if (!startedSubgroups.length) {
      return participants;
    }

    const subgroupIds = startedSubgroups.map((subgroup) => subgroup._id);

    const [signedRiders, results] = await Promise.all([
      ZwiftSignedRiders.find(
        { subgroup: { $in: subgroupIds } },
        { id: true, subgroup: true, _id: false }
      ).lean<{ id: number; subgroup: Types.ObjectId }[]>(),
      ZwiftResult.find(
        { zwiftEventId: event._id },
        { profileId: true, subgroupId: true, _id: false }
      ).lean<{ profileId: number | null; subgroupId?: Types.ObjectId | null }[]>(),
    ]);

    const addParticipant = (subgroupId: Types.ObjectId, athleteId: number): void => {
      const key = String(subgroupId);
      const ids = participants.get(key) ?? new Set<number>();

      ids.add(athleteId);
      participants.set(key, ids);
    };

    for (const rider of signedRiders) {
      addParticipant(rider.subgroup, rider.id);
    }

    for (const result of results) {
      if (result.profileId == null || !result.subgroupId) {
        continue;
      }

      addParticipant(result.subgroupId, result.profileId);
    }

    return participants;
  }

  /**
   * Данные заезда и окно запроса результатов (маршруты из БД).
   *
   * @param {number} eventId - Id заезда в Zwift.
   * @returns {Promise<TEventWindow>} Данные заезда и окно запроса.
   */
  private async getEventWindow(eventId: number): Promise<TEventWindow> {
    const event = await ZwiftEvent.findOne({ id: eventId })
      .populate<{ eventSubgroups: TSubgroupDB[] }>({
        path: 'eventSubgroups',
        select:
          'id eventSubgroupStart durationInSeconds routeId laps subgroupLabel',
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
    // Для идущего заезда результаты запрашиваются до текущего момента.
    const to = new Date(Math.min(Date.now(), endMs + LIVE_AFTER_MS));

    // Количество кругов заезда: по нему отсекаются прохождения сегментов после финиша.
    const lapsLimit = Math.max(0, ...subgroups.map((subgroup) => Number(subgroup.laps) || 0)) || null;

    return { event, from, to, startMs, endMs, lapsLimit };
  }

  /**
   * Идёт ли заезд в данный момент.
   *
   * @param {TEventWindow} window - Окно заезда.
   * @param {number} now - Текущее время, мс.
   * @returns {boolean} true, если заезд идёт.
   */
  private isLiveWindow(window: TEventWindow, now: number): boolean {
    return now >= window.startMs && now <= window.endMs + LIVE_AFTER_MS;
  }

  /**
   * Профили райдеров из справочника Rider по их ZwiftId.
   *
   * @param {number[]} profileIds - Id атлетов в Zwift.
   * @returns {Promise<Map<number, TRiderProfileDB>>} Профили райдеров.
   */
  private async getRidersProfiles(profileIds: number[]): Promise<Map<number, TRiderProfileDB>> {
    const ids = [...new Set(profileIds)];

    if (!ids.length) {
      return new Map();
    }

    const ridersDB = await Rider.find(
      { zwiftId: { $in: ids } },
      {
        _id: false,
        zwiftId: true,
        firstName: true,
        lastName: true,
        imageSrc: true,
        countryAlpha3: true,
        male: true,
      }
    ).lean<TRiderProfileDB[]>();

    return new Map(ridersDB.map((rider) => [rider.zwiftId, rider]));
  }

  /**
   * Преобразование результата сегмента к виду «лучший результат».
   *
   * @param {SegmentResultSchema} result - Результат прохождения сегмента.
   * @param {number} attempt - Сквозной номер прохождения сегмента.
   * @param {TRiderProfileDB} [rider] - Профиль райдера из справочника.
   * @returns {TSegmentBestResult} Лучший результат.
   */
  private toBestResult(
    result: SegmentResultSchema,
    attempt: number,
    rider?: TRiderProfileDB
  ): TSegmentBestResult {
    return {
      athleteId: result.profileId,
      firstName: result.firstName,
      lastName: result.lastName,
      profile: this.toRiderProfile(result, rider),
      category: result.subgroupLabel ?? null,
      attempt,
      lap: result.lap,
      pass: result.pass ?? 1,
      passCount: result.passCount ?? 1,
      ts: result.ts,
      elapsedSeconds: result.elapsedMs / 1000,
      avgPower: result.avgPower,
      wattsPerKg: this.toWattsPerKg(result),
    };
  }

  /**
   * Профиль райдера для клиента (имя, страна, аватар, пол).
   *
   * @param {SegmentResultSchema} result - Результат прохождения сегмента.
   * @param {TRiderProfileDB} [rider] - Профиль райдера из справочника.
   * @returns {TSegmentRiderProfile} Профиль райдера.
   */
  private toRiderProfile(
    result: SegmentResultSchema,
    rider?: TRiderProfileDB
  ): TSegmentRiderProfile {
    return {
      firstName: rider?.firstName ?? result.firstName,
      lastName: rider?.lastName ?? result.lastName,
      imageSrc: rider?.imageSrc ?? null,
      countryAlpha3: rider?.countryAlpha3 ?? null,
      gender: rider?.male === false ? 'FEMALE' : rider?.male ? 'MALE' : null,
    };
  }

  /**
   * Удельная мощность (Вт/кг) по данным результата сегмента.
   *
   * @param {SegmentResultSchema} result - Результат прохождения сегмента.
   * @returns {number | null} Удельная мощность или null.
   */
  private toWattsPerKg(result: SegmentResultSchema): number | null {
    if (result.avgPower == null || !result.weightGrams) {
      return null;
    }

    return Math.round((result.avgPower / (result.weightGrams / 1000)) * 100) / 100;
  }

  /**
   * Данные заезда для ответа клиенту.
   *
   * @param {TEventWindow} window - Данные заезда и окно запроса.
   * @param {number} segmentsCount - Количество сегментов с результатами.
   * @returns {TSegmentsBestResults['event']} Данные заезда.
   */
  private toEventInfo(
    window: TEventWindow,
    segmentsCount: number
  ): TSegmentsBestResults['event'] {
    return {
      id: window.event.id,
      name: window.event.name,
      from: window.from.toISOString(),
      to: window.to.toISOString(),
      segmentsCount,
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
