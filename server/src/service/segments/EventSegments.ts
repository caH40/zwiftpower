import { Types } from 'mongoose';

import { SegmentResult } from '../../Model/SegmentResult.js';
import { Rider } from '../../Model/Rider.js';
import { ZwiftEvent } from '../../Model/ZwiftEvent.js';
import { ZwiftResult } from '../../Model/ZwiftResult.js';

import { getSegmentResults } from './zwift-segments-api.js';
import { SegmentsCatalogService } from './SegmentsCatalog.js';

// types
import { SegmentResultSchema } from '../../types/model.interface.js';
import {
  TAthleteSegmentResults,
  TEventSegmentResult,
  TEventSegmentsInfo,
  TSegmentBest,
  TSegmentBestLap,
  TSegmentBestResult,
  TSegmentRiderProfile,
  TSegmentsBestResults,
} from '../../types/segments.types.js';

// Запас окна запроса результатов до старта и после окончания заезда.
const WINDOW_BEFORE_MS = 10 * 60 * 1000;
const WINDOW_AFTER_MS = 60 * 60 * 1000;
// Длительность заезда по умолчанию, если в БД нет данных.
const DEFAULT_EVENT_DURATION_MS = 4 * 60 * 60 * 1000;
// Количество документов в одной вставке.
const INSERT_BATCH_SIZE = 1000;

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

type TEventWindow = {
  event: TEventDB;
  from: Date;
  to: Date;
  lapsLimit: number | null; // Количество кругов заезда (для отсечения результатов после финиша).
};

type TSegmentInfo = {
  name: string | null;
  order: number; // Порядок сегмента в справочнике Zwift.
};

// Лучший результат райдера на сегменте (результат агрегации по кругу).
type TSegmentBestWinner = {
  _id: { segmentId: string; profileId: number; lap: number };
  result: SegmentResultSchema;
};

// Новый документ результата сегмента (без служебных полей Mongo).
type TNewSegmentResult = Omit<SegmentResultSchema, '_id' | 'createdAt' | 'updatedAt'>;

// Профиль райдера из справочника Rider (для ячейки райдера как в таблице результатов).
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
  best: Map<number, TSegmentBestResult>; // profileId → лучший результат за весь заезд.
  laps: Map<number, TSegmentBestResult[]>; // Круг → результаты райдеров на этом круге.
};

// Сортировка результатов по времени прохождения сегмента.
const byElapsedSeconds = (a: TSegmentBestResult, b: TSegmentBestResult): number =>
  a.elapsedSeconds - b.elapsedSeconds;

/**
 * Сервис данных по сегментам заезда (без сторонних приложений).
 * Данные берутся из серверного API Zwift, без расчётов по FIT-файлам,
 * сохраняются в БД при обновлении результатов заезда и отдаются клиенту из БД.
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
    const { event, from, to, lapsLimit } = await this.getEventWindow(eventId);

    const resultsDB = await SegmentResult.find({ eventId, profileId: athleteId })
      .sort({ ts: 1 })
      .lean<SegmentResultSchema[]>();

    // Безымянные сегменты (road segments) и прохождения после финиша (вне кругов заезда)
    // в ответ не включаем.
    const namedResults = resultsDB.filter(
      (result) =>
        Boolean(result.segmentName) && (!lapsLimit || result.lap <= lapsLimit)
    );
    const segmentsCount = new Set(namedResults.map((result) => result.segmentId)).size;

    return {
      event: this.toEventInfo(event, from, to, segmentsCount),
      athleteId,
      results: namedResults.map((result) => this.toEventSegmentResult(result)),
    };
  }

  /**
   * Лучшие результаты райдеров по всем сегментам заезда.
   *
   * @param {Object} params - Параметры запроса.
   * @param {number} params.eventId - Id заезда в Zwift.
   * @returns {Promise<TSegmentsBestResults>} Лучшие результаты райдеров по сегментам.
   */
  async getSegmentsBestResults({
    eventId,
  }: {
    eventId: number;
  }): Promise<TSegmentsBestResults> {
    const { event, from, to, lapsLimit } = await this.getEventWindow(eventId);

    // Один лучший результат каждого райдера на каждом сегменте и на каждом круге
    // (в пределах кругов заезда).
    const winners = await SegmentResult.aggregate<TSegmentBestWinner>([
      { $match: { eventId, ...(lapsLimit ? { lap: { $lte: lapsLimit } } : {}) } },
      { $sort: { segmentId: 1, lap: 1, elapsedMs: 1 } },
      {
        $group: {
          _id: { segmentId: '$segmentId', profileId: '$profileId', lap: '$lap' },
          result: { $first: '$$ROOT' },
        },
      },
    ]);

    // Профили райдеров для отображения (страна, аватар) как в таблице результатов заезда.
    const ridersMap = await this.getRidersProfiles(
      winners.map((winner) => winner._id.profileId)
    );
    // Категории (подгруппы) райдеров заезда.
    const categoriesMap = await this.getRiderCategories(event._id);

    const groups = new Map<string, TSegmentBestGroup>();

    for (const winner of winners) {
      const { segmentId, profileId, lap } = winner._id;

      // Безымянные сегменты (road segments) из старых сохранённых данных не показываем.
      if (!winner.result.segmentName) {
        continue;
      }

      const group: TSegmentBestGroup = groups.get(segmentId) ?? {
        segmentId,
        segmentName: winner.result.segmentName,
        segmentOrder: winner.result.segmentOrder,
        best: new Map<number, TSegmentBestResult>(),
        laps: new Map<number, TSegmentBestResult[]>(),
      };

      const bestResult = this.toBestResult(
        winner.result,
        lap,
        ridersMap.get(profileId),
        categoriesMap.get(profileId)
      );

      // Результаты райдера на конкретном круге.
      const lapResults = group.laps.get(lap) ?? [];
      lapResults.push(bestResult);
      group.laps.set(lap, lapResults);

      // Лучший результат райдера за весь заезд.
      const athleteBest = group.best.get(profileId);

      if (!athleteBest || bestResult.elapsedSeconds < athleteBest.elapsedSeconds) {
        group.best.set(profileId, bestResult);
      }

      groups.set(segmentId, group);
    }

    // Параметры сегментов (тип, дистанция, набор высоты, уклон) для строки под названием.
    const paramsMap = await new SegmentsCatalogService().getParamsByIds([...groups.keys()]);

    const segments: TSegmentBest[] = [...groups.values()]
      .sort((a, b) => a.segmentOrder - b.segmentOrder)
      .map((group) => ({
        segmentId: group.segmentId,
        segmentName: group.segmentName,
        params: paramsMap.get(group.segmentId) ?? null,
        results: [...group.best.values()].sort(byElapsedSeconds),
        laps: [...group.laps.entries()]
          .sort(([a], [b]) => a - b)
          .map(([lap, results]): TSegmentBestLap => ({
            lap,
            results: results.sort(byElapsedSeconds),
          })),
      }));

    return { event: this.toEventInfo(event, from, to, segments.length), segments };
  }

  /**
   * Получение результатов прохождения сегментов заезда из API Zwift и сохранение в БД.
   * Выполняется при обновлении результатов заезда.
   *
   * @param {Object} params - Параметры запроса.
   * @param {number} params.eventId - Id заезда в Zwift.
   */
  async saveEventSegments({ eventId }: { eventId: number }): Promise<void> {
    const { event, from, to, lapsLimit } = await this.getEventWindow(eventId);
    const segments = await this.getEventSegments(event);
    const participantIds = await this.getParticipantIds(event._id);

    // Пока результаты заезда не сохранены в БД, участники неизвестны: сегменты не сохраняем,
    // иначе в таблицы попадут райдеры, не участвовавшие в заезде.
    if (!participantIds.size) {
      return;
    }

    const results = await getSegmentResults({
      segmentIds: [...segments.keys()],
      from,
      to,
    });

    const eventResults = results.filter(
      (result) =>
        segments.has(result.segmentId) && participantIds.has(result.athleteId)
    );

    // Нумерация прохождений сегмента (кругов) для каждого атлета отдельно.
    // Прохождения сверх количества кругов заезда (райдер продолжил кататься по маршруту
    // после финиша) не сохраняются.
    const attempts = new Map<string, number>();
    const rows: TNewSegmentResult[] = [];

    for (const result of eventResults.sort((a, b) => a.ts - b.ts)) {
      const segment = segments.get(result.segmentId);
      const attemptKey = `${result.segmentId}:${result.athleteId}`;
      const lap = (attempts.get(attemptKey) ?? 0) + 1;
      attempts.set(attemptKey, lap);

      if (lapsLimit && lap > lapsLimit) {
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

    const resultsDB = rows;

    await SegmentResult.deleteMany({ eventId });

    for (let index = 0; index < resultsDB.length; index += INSERT_BATCH_SIZE) {
      await SegmentResult.insertMany(resultsDB.slice(index, index + INSERT_BATCH_SIZE), {
        ordered: false,
      });
    }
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

    // Количество кругов заезда: по нему отсекаются прохождения сегментов после финиша.
    const lapsLimit = Math.max(0, ...subgroups.map((subgroup) => Number(subgroup.laps) || 0)) || null;

    return { event, from, to, lapsLimit };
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
        (event.eventSubgroups ?? [])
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
      // Сегменты без названия в справочнике Zwift — это внутренние участки дорог
      // (road segments), а не спринты/KOM. В таблицы сегментов заезда они не включаются.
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
   * Преобразование результата сегмента к виду для клиента.
   *
   * @param {SegmentResultSchema} result - Результат прохождения сегмента.
   * @returns {TEventSegmentResult} Результат для клиента.
   */
  private toEventSegmentResult(result: SegmentResultSchema): TEventSegmentResult {
    return {
      segmentId: result.segmentId,
      segmentName: result.segmentName,
      athleteId: result.profileId,
      firstName: result.firstName,
      lastName: result.lastName,
      attempt: result.lap,
      ts: result.ts,
      elapsedSeconds: result.elapsedMs / 1000,
      avgPower: result.avgPower,
      wattsPerKg: this.toWattsPerKg(result),
      weightKg: result.weightGrams != null ? result.weightGrams / 1000 : null,
    };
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
   * Категории (подгруппы) райдеров заезда по сохранённым результатам.
   *
   * @param {Types.ObjectId} zwiftEventId - _id заезда в БД сайта.
   * @returns {Promise<Map<number, string>>} Id атлета → категория.
   */
  private async getRiderCategories(zwiftEventId: Types.ObjectId): Promise<Map<number, string>> {
    const results = await ZwiftResult.find(
      { zwiftEventId },
      { profileId: true, subgroupLabel: true, _id: false }
    ).lean<{ profileId: number | null; subgroupLabel?: string | null }[]>();

    const categories = new Map<number, string>();

    for (const result of results) {
      if (result.profileId == null || !result.subgroupLabel) {
        continue;
      }

      categories.set(result.profileId, result.subgroupLabel);
    }

    return categories;
  }

  /**
   * Преобразование результата сегмента к виду лучшего результата.
   *
   * @param {SegmentResultSchema} result - Результат прохождения сегмента.
   * @param {number} attempt - Номер прохождения (круг).
   * @param {TRiderProfileDB} [rider] - Профиль райдера из справочника.
   * @param {string} [category] - Категория (подгруппа) райдера.
   * @returns {TSegmentBestResult} Лучший результат.
   */
  private toBestResult(
    result: SegmentResultSchema,
    attempt: number,
    rider?: TRiderProfileDB,
    category?: string
  ): TSegmentBestResult {
    return {
      athleteId: result.profileId,
      firstName: result.firstName,
      lastName: result.lastName,
      profile: this.toRiderProfile(result, rider),
      category: category ?? null,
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
   * @param {TEventDB} event - Данные заезда.
   * @param {Date} from - Начало окна запроса результатов.
   * @param {Date} to - Конец окна запроса результатов.
   * @param {number} segmentsCount - Количество сегментов с результатами.
   * @returns {TEventSegmentsInfo} Данные заезда.
   */
  private toEventInfo(
    event: TEventDB,
    from: Date,
    to: Date,
    segmentsCount: number
  ): TEventSegmentsInfo {
    return {
      id: event.id,
      name: event.name,
      from: from.toISOString(),
      to: to.toISOString(),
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
