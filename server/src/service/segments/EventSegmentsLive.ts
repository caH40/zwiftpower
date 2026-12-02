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

// types
import { SegmentResultSchema } from '../../types/model.interface.js';
import {
  TLiveSegmentsBestResults,
  TLiveSegmentsRefreshResult,
  TSegmentBest,
  TSegmentBestResult,
  TSegmentRiderProfile,
  TSegmentsBestResults,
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
};

type TSegmentBestWinner = {
  _id: { segmentId: string; profileId: number };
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
  results: TSegmentBestResult[];
};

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

    const segments: TSegmentBest[] = results.groups
      .sort((a, b) => a.segmentOrder - b.segmentOrder)
      .map(({ segmentId, segmentName, results: segmentResults }) => ({
        segmentId,
        segmentName,
        results: segmentResults,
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
      const segments = await this.getEventSegments(window.event);
      const participants = await this.getParticipantIds(window.event, now);

      if (!participants.size) {
        return {
          isLive: this.isLiveWindow(window, now),
          updatedAt: null,
          participants: 0,
          results: 0,
        };
      }

      const results = await getSegmentResults({
        segmentIds: [...segments.keys()],
        from: window.from,
        to: window.to,
      });

      const eventResults = results.filter(
        (result) => segments.has(result.segmentId) && participants.has(result.athleteId)
      );

      // Одно прохождение сегмента атлетом может прийти в ответе дважды — дедупликация.
      const uniqKeys = new Set<string>();
      const uniqResults = eventResults.filter((result) => {
        const key = `${result.segmentId}:${result.athleteId}:${result.ts}`;

        if (uniqKeys.has(key)) {
          return false;
        }

        uniqKeys.add(key);

        return true;
      });

      // Нумерация прохождений сегмента (кругов) для каждого атлета отдельно.
      // Прохождения сверх количества кругов заезда не сохраняются.
      const attempts = new Map<string, number>();
      const rows: TNewSegmentResult[] = [];

      for (const result of uniqResults.sort((a, b) => a.ts - b.ts)) {
        // Подгруппы стартуют в разное время: прохождения до старта своей подгруппы
        // (разминка на маршруте) в зачёт заезда не идут.
        const subgroupStart = participants.get(result.athleteId);

        if (subgroupStart == null || result.ts < subgroupStart) {
          continue;
        }

        const segment = segments.get(result.segmentId);
        const attemptKey = `${result.segmentId}:${result.athleteId}`;
        const lap = (attempts.get(attemptKey) ?? 0) + 1;
        attempts.set(attemptKey, lap);

        if (window.lapsLimit && lap > window.lapsLimit) {
          continue;
        }

        rows.push({
          eventId,
          segmentId: result.segmentId,
          segmentName: segment?.name ?? null,
          segmentOrder: segment?.order ?? 0,
          profileId: result.athleteId,
          firstName: result.firstName,
          lastName: result.lastName,
          lap,
          ts: result.ts,
          elapsedMs: result.elapsedMs,
          avgPower: result.avgPower,
          weightGrams: result.weightGrams,
          activityId: result.activityId,
        });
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
    const eventsDB = await ZwiftEvent.find(
      {
        started: true,
        hasResults: false,
        eventStart: { $gte: new Date(now - 6 * 60 * 60 * 1000).toISOString() },
      },
      { _id: false, id: true, eventStart: true }
    )
      .limit(5)
      .lean<{ id: number; eventStart: string | null }[]>();

    for (const event of eventsDB) {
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
      { $sort: { segmentId: 1, elapsedMs: 1 } },
      {
        $group: {
          _id: { segmentId: '$segmentId', profileId: '$profileId' },
          result: { $first: '$$ROOT' },
        },
      },
    ]);

    const ridersMap = await this.getRidersProfiles(
      winners.map((winner) => winner._id.profileId)
    );

    const groups = new Map<string, TSegmentBestGroup>();

    for (const winner of winners) {
      const { segmentId, profileId } = winner._id;

      // Безымянные сегменты (road segments) не показываем.
      if (!winner.result.segmentName) {
        continue;
      }

      const group = groups.get(segmentId) ?? {
        segmentId,
        segmentName: winner.result.segmentName,
        segmentOrder: winner.result.segmentOrder,
        results: [],
      };

      group.results.push(
        this.toBestResult(winner.result, winner.result.lap, ridersMap.get(profileId))
      );
      groups.set(segmentId, group);
    }

    return { groups: [...groups.values()] };
  }

  /**
   * Участники заезда: зарегистрировавшиеся в игре, с временем старта их подгруппы.
   * Список запрашивается только по подгруппам, которые уже стартовали, и сохраняется
   * в коллекцию зарегистрированных райдеров (ZwiftSignedRiders).
   *
   * @param {TEventDB} event - Данные заезда.
   * @param {number} now - Текущее время, мс.
   * @returns {Promise<Map<number, number>>} Id атлета → время старта его подгруппы (мс).
   */
  private async getParticipantIds(
    event: TEventDB,
    now: number
  ): Promise<Map<number, number>> {
    const participants = new Map<number, number>();

    // Подгруппы в порядке старта: у атлета остаётся более раннее время старта.
    const subgroups = event.eventSubgroups
      .map((subgroup) => ({
        subgroup,
        startMs: this.toMs(subgroup.eventSubgroupStart),
      }))
      .filter(
        (item): item is { subgroup: TSubgroupDB; startMs: number } => item.startMs != null
      )
      .filter((item) => now >= item.startMs)
      .sort((a, b) => a.startMs - b.startMs);

    let token: string | null = null;

    try {
      token = await getTokenForEvent({
        organizerLabel: event.organizer ?? undefined,
        organizerId: event.organizerId ?? undefined,
      });
    } catch (error) {
      // Без токена организатора API Zwift недоступно — работаем на сохранённых данных.
      handleAndLogError(error);
    }

    for (const { subgroup, startMs } of subgroups) {
      if (!token) {
        break;
      }

      try {
        const riders = await this.fetchRegisteredRiders(subgroup.id, token);

        await this.saveRegisteredRiders(subgroup, riders);

        for (const rider of riders) {
          if (!participants.has(rider.id)) {
            participants.set(rider.id, startMs);
          }
        }
      } catch (error) {
        handleAndLogError(error);
      }
    }

    // Дополняем сохранёнными данными: часть райдеров могла не попасть в ответ API
    // (нет токена, поздний вход, ошибка запроса).
    const stored = await this.getStoredParticipants(event, now);

    for (const [athleteId, startMs] of stored) {
      if (!participants.has(athleteId)) {
        participants.set(athleteId, startMs);
      }
    }

    return participants;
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
   * Участники по сохранённым данным: зарегистрированные и уже имеющие результаты заезда.
   * Время старта берётся из подгруппы атлета; ещё не стартовавшие подгруппы не учитываются.
   *
   * @param {TEventDB} event - Данные заезда.
   * @param {number} now - Текущее время, мс.
   * @returns {Promise<Map<number, number>>} Id атлета → время старта его подгруппы (мс).
   */
  private async getStoredParticipants(
    event: TEventDB,
    now: number
  ): Promise<Map<number, number>> {
    const startBySubgroup = new Map<string, number>();

    for (const subgroup of event.eventSubgroups) {
      const startMs = this.toMs(subgroup.eventSubgroupStart);

      if (startMs != null && now >= startMs) {
        startBySubgroup.set(String(subgroup._id), startMs);
      }
    }

    if (!startBySubgroup.size) {
      return new Map();
    }

    const subgroupIds = event.eventSubgroups.map((subgroup) => subgroup._id);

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

    const participants = new Map<number, number>();

    for (const rider of signedRiders) {
      const startMs = startBySubgroup.get(String(rider.subgroup));

      if (startMs != null && !participants.has(rider.id)) {
        participants.set(rider.id, startMs);
      }
    }

    for (const result of results) {
      if (result.profileId == null || !result.subgroupId) {
        continue;
      }

      const startMs = startBySubgroup.get(String(result.subgroupId));

      if (startMs != null && !participants.has(result.profileId)) {
        participants.set(result.profileId, startMs);
      }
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
   * Сегменты заезда из справочника Zwift по маршрутам подгрупп.
   *
   * @param {TEventDB} event - Данные заезда.
   * @returns {Promise<Map<string, TSegmentInfo>>} Сегменты заезда.
   */
  private async getEventSegments(event: TEventDB): Promise<Map<string, TSegmentInfo>> {
    const routeIds = [
      ...new Set(
        event.eventSubgroups
          .map((subgroup) => subgroup.routeId)
          .filter((routeId): routeId is number => routeId != null)
      ),
    ];

    if (!routeIds.length) {
      throw new Error(`У заезда ${event.id} не определены маршруты подгрупп`);
    }

    const segmentsCatalogService = new SegmentsCatalogService();
    const segmentsDB = await segmentsCatalogService.getForRoutes(routeIds);

    const segments = new Map<string, TSegmentInfo>();

    for (const segment of segmentsDB) {
      // Безымянные сегменты — внутренние участки дорог, в таблицы не включаются.
      if (!segment.name) {
        continue;
      }

      segments.set(segment.id, { name: segment.name, order: segment.order });
    }

    if (!segments.size) {
      throw new Error(`Не найдены сегменты для маршрутов заезда ${event.id}`);
    }

    return segments;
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
   * @param {number} attempt - Номер прохождения (круг).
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
      attempt,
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
