import { worlds } from '../../assets/zwift/lib/cjs/worlds.js';
import { routes } from '../../assets/zwift/lib/cjs/routes.js';
import { ROUTE_MAP_EXTRAS } from '../../assets/zwift/route-map-extras.js';

import { handleAndLogError } from '../../errors/error.js';
import { Rider } from '../../Model/Rider.js';
import { Segment } from '../../Model/Segment.js';
import { SegmentResult } from '../../Model/SegmentResult.js';
import { ZwiftEvent } from '../../Model/ZwiftEvent.js';
import { getCurrentDocsOnPage } from '../../utils/pagination.js';
import { SegmentsCatalogService } from './SegmentsCatalog.js';

// types
import { SegmentResultSchema, TSegment } from '../../types/model.interface.js';
import {
  TSegmentGender,
  TSegmentPage,
  TSegmentPageInfo,
  TSegmentPageRow,
  TSegmentRiderProfile,
} from '../../types/segments.types.js';

// Количество результатов на странице по умолчанию.
const RESULTS_ON_PAGE = 20;
// Максимальное количество результатов на странице.
const MAX_RESULTS_ON_PAGE = 100;
// Допустимые периоды фильтра результатов по дате заезда, дни.
const PERIOD_DAYS = [7, 30, 90];
// Период по умолчанию, если параметр не передан или некорректен.
const DEFAULT_PERIOD_DAYS = 90;

/** Маршруты, для которых доступна карта: из каталога и дополнительные новые. */
const ROUTES_BY_ID = new Map<number, { id: number; name: string; imageUrl: string }>();

for (const route of routes) {
  const routeId = Number(route.id);
  const routeName = typeof route.name === 'string' ? route.name : null;

  if (Number.isFinite(routeId) && routeName && typeof route.imageUrl === 'string') {
    ROUTES_BY_ID.set(routeId, {
      id: routeId,
      name: routeName,
      imageUrl: route.imageUrl,
    });
  }
}

for (const route of ROUTE_MAP_EXTRAS) {
  ROUTES_BY_ID.set(route.id, route);
}

/** Лучший результат райдера на сегменте (результат агрегации). */
type TSegmentWinner = {
  _id: number; // ZwiftId райдера.
  result: SegmentResultSchema;
};

/** Профиль райдера из справочника. */
type TRiderDB = {
  zwiftId: number;
  firstName?: string | null;
  lastName?: string | null;
  imageSrc?: string | null;
  countryAlpha3?: string | null;
  male?: boolean | null;
};

/** Заезд, в котором был установлен результат. */
type TEventDB = {
  id: number;
  name?: string | null;
  eventStart?: string | null;
};

/**
 * Сервис страницы сегмента: лучшие результаты всех райдеров на сегменте
 * с общим зачётом и разделением по полу.
 */
export class SegmentPageService {
  /**
   * Лучшие результаты райдеров на сегменте: общий зачёт и разделение по полу.
   * Результаты выбранной таблицы отдаются одной страницей.
   *
   * @param {Object} params - Параметры запроса.
   * @param {string} params.segmentId - Id сегмента (signed int64 строкой).
   * @param {TSegmentGender} [params.gender] - Таблица результатов: all | male | female.
   * @param {number} [params.page] - Номер страницы.
   * @param {number} [params.docsOnPage] - Количество результатов на странице.
   * @param {number} [params.periodDays] - Период результатов по дате заезда: 7, 30, 90 дней (по умолчанию 90).
   * @returns {Promise<TSegmentPage>} Данные страницы сегмента.
   */
  async getSegmentPage({
    segmentId,
    gender = 'all',
    page = 1,
    docsOnPage = RESULTS_ON_PAGE,
    periodDays = DEFAULT_PERIOD_DAYS,
  }: {
    segmentId: string;
    gender?: TSegmentGender;
    page?: number;
    docsOnPage?: number;
    periodDays?: number;
  }): Promise<TSegmentPage> {
    let segmentDB = await Segment.findOne({ id: segmentId }).lean<TSegment | null>();

    if (!segmentDB) {
      throw new Error(`Сегмент ${segmentId} не найден в справочнике сегментов`);
    }

    // Справочник мог быть сохранён до появления деталей сегмента — обновляем его.
    if (segmentDB.distanceInKilometers == null || segmentDB.type == null) {
      try {
        await new SegmentsCatalogService().getByWorlds();
        segmentDB = await Segment.findOne({ id: segmentId }).lean<TSegment | null>();
      } catch (error) {
        handleAndLogError(error);
      }
    }

    if (!segmentDB) {
      throw new Error(`Сегмент ${segmentId} не найден в справочнике сегментов`);
    }

    // В зачёт идут только заезды за выбранный период (7, 30 или 90 дней).
    const eventIds = await this.getEventIdsForPeriod(this.toPeriodDays(periodDays));

    // Один лучший результат каждого райдера на сегменте (по заездам периода).
    const winners = await SegmentResult.aggregate<TSegmentWinner>([
      {
        $match: { segmentId, eventId: { $in: eventIds } },
      },
      { $sort: { elapsedMs: 1 } },
      { $group: { _id: '$profileId', result: { $first: '$$ROOT' } } },
    ]);

    const profileIds = winners.map((winner) => winner._id);
    const ridersMap = await this.getRidersProfiles(profileIds);
    const eventsMap = await this.getEvents(winners);

    const rows = winners.map((winner) => {
      const rider = ridersMap.get(winner._id);
      // Пол берётся из сохранённого прохождения (денормализация), справочник Rider —
      // только запасной вариант для старых записей.
      const male = winner.result.male ?? rider?.male ?? null;

      return {
        row: this.toRow(winner, rider, eventsMap.get(winner.result.eventId)),
        male,
      };
    });

    // Места считаются по всей таблице, затем отдаётся запрошенная страница.
    const sortByTime = (a: TSegmentPageRow, b: TSegmentPageRow) =>
      a.elapsedSeconds - b.elapsedSeconds;

    const all = rows.map((item) => item.row).sort(sortByTime).map(this.withPlace);

    // Неизвестный пол не попадает в мужскую и женскую таблицы — только в общий зачёт.
    const male = rows
      .filter((item) => item.male === true)
      .map((item) => item.row)
      .sort(sortByTime)
      .map(this.withPlace);
    const female = rows
      .filter((item) => item.male === false)
      .map((item) => item.row)
      .sort(sortByTime)
      .map(this.withPlace);

    const lists: Record<TSegmentGender, TSegmentPageRow[]> = { all, male, female };
    const list = lists[gender];

    const { currentDocs, currentPage, quantityPages } = getCurrentDocsOnPage(
      list,
      this.toPage(page),
      this.toDocsOnPage(docsOnPage)
    );

    return {
      segment: this.toSegmentInfo(segmentDB),
      gender,
      results: currentDocs,
      total: list.length,
      currentPage,
      quantityPages,
    };
  }

  /**
   * Номер страницы (положительное целое, по умолчанию первая).
   *
   * @param {number} page - Запрошенный номер страницы.
   * @returns {number} Номер страницы.
   */
  private toPage(page: number): number {
    return Number.isInteger(page) && page > 0 ? page : 1;
  }

  /**
   * Период фильтра результатов в днях (по умолчанию 90 дней).
   *
   * @param {number} periodDays - Запрошенный период, дни.
   * @returns {number} Допустимый период.
   */
  private toPeriodDays(periodDays: number): number {
    return PERIOD_DAYS.includes(periodDays) ? periodDays : DEFAULT_PERIOD_DAYS;
  }

  /**
   * Id заездов за последние N дней (по дате старта заезда).
   *
   * @param {number} periodDays - Период, дни.
   * @returns {Promise<number[]>} Id заездов.
   */
  private async getEventIdsForPeriod(periodDays: number): Promise<number[]> {
    const cutoff = new Date(Date.now() - periodDays * 24 * 60 * 60 * 1000)
      .toISOString()
      .replace('Z', '+0000');

    const eventsDB = await ZwiftEvent.find(
      { eventStart: { $gte: cutoff } },
      { _id: false, id: true }
    ).lean<{ id: number }[]>();

    return eventsDB.map((event) => event.id);
  }

  /**
   * Количество результатов на странице (в допустимых пределах).
   *
   * @param {number} docsOnPage - Запрошенное количество результатов.
   * @returns {number} Количество результатов на странице.
   */
  private toDocsOnPage(docsOnPage: number): number {
    if (!Number.isInteger(docsOnPage) || docsOnPage <= 0) {
      return RESULTS_ON_PAGE;
    }

    return Math.min(docsOnPage, MAX_RESULTS_ON_PAGE);
  }

  /**
   * Номер места в таблице.
   *
   * @param {TSegmentPageRow} row - Строка таблицы.
   * @param {number} index - Индекс строки.
   * @returns {TSegmentPageRow} Строка с местом.
   */
  private withPlace(row: TSegmentPageRow, index: number): TSegmentPageRow {
    return { ...row, place: index + 1 };
  }

  /**
   * Данные сегмента для заголовка страницы.
   *
   * @param {TSegment} segmentDB - Сегмент из справочника.
   * @returns {TSegmentPageInfo} Данные сегмента.
   */
  private toSegmentInfo(segmentDB: TSegment): TSegmentPageInfo {
    const worldsMap = new Map(worlds.map((world) => [world.id, world.name]));

    return {
      segmentId: segmentDB.id,
      name: segmentDB.name,
      direction: segmentDB.direction,
      worlds: (segmentDB.worlds ?? []).map((worldId) => ({
        id: worldId,
        name: worldsMap.get(worldId) ?? `Мир ${worldId}`,
      })),
      routes: (segmentDB.onRoutes ?? [])
        .map((routeId) => ROUTES_BY_ID.get(routeId))
        .filter(
          (route): route is { id: number; name: string; imageUrl: string } => Boolean(route)
        ),
      distanceInKilometers: segmentDB.distanceInKilometers ?? null,
      elevationGainInMeters: segmentDB.elevationGainInMeters ?? null,
      avgInclineInPercent: segmentDB.avgInclineInPercent ?? null,
      type: segmentDB.type ?? null,
    };
  }

  /**
   * Преобразование результата агрегации в строку таблицы.
   *
   * @param {TSegmentWinner} winner - Лучший результат райдера.
   * @param {TRiderDB} [rider] - Профиль райдера.
   * @param {TEventDB} [event] - Заезд результата.
   * @returns {TSegmentPageRow} Строка таблицы.
   */
  private toRow(
    winner: TSegmentWinner,
    rider?: TRiderDB,
    event?: TEventDB
  ): TSegmentPageRow {
    const { result } = winner;
    const weightKg = result.weightGrams != null ? result.weightGrams / 1000 : null;
    const wattsPerKg =
      result.avgPower != null && weightKg
        ? Math.round((result.avgPower / weightKg) * 100) / 100
        : null;

    const profile: TSegmentRiderProfile = {
      firstName: rider?.firstName ?? result.firstName,
      lastName: rider?.lastName ?? result.lastName,
      imageSrc: rider?.imageSrc ?? null,
      countryAlpha3: rider?.countryAlpha3 ?? null,
      gender: this.getGender(rider),
    };

    return {
      place: 0,
      athleteId: result.profileId,
      firstName: result.firstName,
      lastName: result.lastName,
      profile,
      elapsedSeconds: result.elapsedMs / 1000,
      avgPower: result.avgPower,
      wattsPerKg,
      lap: result.lap,
      eventId: result.eventId,
      eventName: event?.name ?? null,
      eventStart: event?.eventStart ?? null,
    };
  }

  /**
   * Пол райдера по справочнику.
   *
   * @param {TRiderDB} [rider] - Профиль райдера.
   * @returns {string | null} FEMALE | MALE | null.
   */
  private getGender(rider?: TRiderDB): string | null {
    if (rider?.male === false) {
      return 'FEMALE';
    }

    return rider?.male ? 'MALE' : null;
  }

  /**
   * Профили райдеров из справочника Rider.
   *
   * @param {number[]} profileIds - ZwiftId райдеров.
   * @returns {Promise<Map<number, TRiderDB>>} Профили райдеров.
   */
  private async getRidersProfiles(profileIds: number[]): Promise<Map<number, TRiderDB>> {
    if (!profileIds.length) {
      return new Map();
    }

    const ridersDB = await Rider.find(
      { zwiftId: { $in: profileIds } },
      {
        _id: false,
        zwiftId: true,
        firstName: true,
        lastName: true,
        imageSrc: true,
        countryAlpha3: true,
        male: true,
      }
    ).lean<TRiderDB[]>();

    return new Map(ridersDB.map((rider) => [rider.zwiftId, rider]));
  }

  /**
   * Заезды, в которых были установлены результаты.
   *
   * @param {TSegmentWinner[]} winners - Лучшие результаты райдеров.
   * @returns {Promise<Map<number, TEventDB>>} Заезды по их Zwift id.
   */
  private async getEvents(winners: TSegmentWinner[]): Promise<Map<number, TEventDB>> {
    const eventIds = [...new Set(winners.map((winner) => winner.result.eventId))];

    if (!eventIds.length) {
      return new Map();
    }

    const eventsDB = await ZwiftEvent.find(
      { id: { $in: eventIds } },
      { _id: false, id: true, name: true, eventStart: true }
    ).lean<TEventDB[]>();

    return new Map(eventsDB.map((event) => [event.id, event]));
  }
}
