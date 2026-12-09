import { worlds } from '../../assets/zwift/lib/cjs/worlds.js';

import { Segment } from '../../Model/Segment.js';
import { Rider } from '../../Model/Rider.js';
import { SegmentResult } from '../../Model/SegmentResult.js';
import { ZwiftEvent } from '../../Model/ZwiftEvent.js';

// types
import { SegmentResultSchema, TSegment } from '../../types/model.interface.js';
import { TAthleteSegmentBestRow } from '../../types/segments.types.js';

/** Лучший результат атлета на сегменте (результат агрегации). */
type TSegmentWinner = {
  _id: string; // Id сегмента.
  result: SegmentResultSchema;
};

/** Заезд, в котором установлен результат. */
type TEventDB = {
  id: number;
  name?: string | null;
  eventStart?: string | null;
};

/** Место райдера в общем зачёте на сегменте (результат агрегации). */
type TSegmentPlace = {
  _id: { segmentId: string; profileId: number };
  place: number;
};

// Названия миров Zwift по их id.
const WORLD_NAMES = new Map(worlds.map((world) => [world.id, world.name]));

/**
 * Сервис лучших результатов атлета на сегментах (страница «Сегменты» в профиле).
 */
export class AthleteSegmentsService {
  /**
   * Лучшие результаты атлета на каждом сегменте по всем заездам.
   *
   * @param {Object} params - Параметры запроса.
   * @param {number} params.athleteId - ZwiftId атлета.
   * @returns {Promise<TAthleteSegmentBestRow[]>} Лучшие результаты по сегментам.
   */
  async getBestSegments({
    athleteId,
  }: {
    athleteId: number;
  }): Promise<TAthleteSegmentBestRow[]> {
    // Один лучший результат атлета на каждом сегменте (по всем заездам).
    const winners = await SegmentResult.aggregate<TSegmentWinner>([
      { $match: { profileId: athleteId } },
      { $sort: { elapsedMs: 1 } },
      { $group: { _id: '$segmentId', result: { $first: '$$ROOT' } } },
    ]);

    if (!winners.length) {
      return [];
    }

    const eventsMap = await this.getEvents(winners);
    const worldsMap = await this.getSegmentWorlds(winners);
    const placesMap = await this.getSegmentPlaces(winners, athleteId);

    return winners
      .map((winner) => {
        const worldId = worldsMap.get(winner._id) ?? null;

        return this.toRow(
          winner,
          worldId,
          eventsMap.get(winner.result.eventId),
          placesMap.get(winner._id) ?? null
        );
      })
      .sort((a, b) => {
        // Сначала по миру, внутри мира — по названию сегмента.
        const worldDiff = (a.worldId ?? 0) - (b.worldId ?? 0);

        return worldDiff !== 0
          ? worldDiff
          : (a.segmentName ?? '').localeCompare(b.segmentName ?? '', 'en');
      });
  }

  /**
   * Преобразование результата агрегации в строку таблицы.
   *
   * @param {TSegmentWinner} winner - Лучший результат на сегменте.
   * @param {number | null} worldId - Id мира сегмента.
   * @param {TEventDB} [event] - Заезд, в котором установлен результат.
   * @param {number | null} [place] - Место в общем зачёте всех райдеров на сегменте.
   * @returns {TAthleteSegmentBestRow} Строка таблицы.
   */
  private toRow(
    winner: TSegmentWinner,
    worldId: number | null,
    event?: TEventDB,
    place?: number | null
  ): TAthleteSegmentBestRow {
    const { result } = winner;
    const weightKg = result.weightGrams != null ? result.weightGrams / 1000 : null;
    const wattsPerKg =
      result.avgPower != null && weightKg
        ? Math.round((result.avgPower / weightKg) * 100) / 100
        : null;

    const worldsNames = WORLD_NAMES;

    return {
      segmentId: result.segmentId,
      segmentName: result.segmentName,
      worldId,
      worldName: worldId != null ? worldsNames.get(worldId) ?? `Мир ${worldId}` : null,
      elapsedSeconds: result.elapsedMs / 1000,
      avgPower: result.avgPower,
      wattsPerKg,
      place: place ?? null,
      lap: result.lap,
      eventId: result.eventId,
      eventName: event?.name ?? null,
      eventStart: event?.eventStart ?? null,
    };
  }

  /**
   * Заезды, в которых были установлены результаты.
   *
   * @param {TSegmentWinner[]} winners - Лучшие результаты на сегментах.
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

  /**
   * Места атлета в зачёте своего пола на каждом сегменте.
   *
   * @param {TSegmentWinner[]} winners - Лучшие результаты атлета на сегментах.
   * @param {number} athleteId - ZwiftId атлета.
   * @returns {Promise<Map<string, number>>} Место по id сегмента.
   */
  private async getSegmentPlaces(
    winners: TSegmentWinner[],
    athleteId: number
  ): Promise<Map<string, number>> {
    const segmentIds = winners.map((winner) => winner._id);

    if (!segmentIds.length) {
      return new Map();
    }

    // Пол атлета: место считается только среди участников своего пола.
    const rider = await Rider.findOne(
      { zwiftId: athleteId },
      { _id: false, male: true }
    ).lean<{ male?: boolean | null }>();

    const male = rider?.male ?? null;

    if (male === null) {
      return new Map();
    }

    // Лучшее время каждого райдера на сегменте, затем место атлета среди своего пола:
    // ранжирование по времени внутри сегмента.
    const places = await SegmentResult.aggregate<TSegmentPlace>([
      { $match: { segmentId: { $in: segmentIds }, male } },
      {
        $group: {
          _id: { segmentId: '$segmentId', profileId: '$profileId' },
          elapsedMs: { $min: '$elapsedMs' },
        },
      },
      {
        $setWindowFields: {
          partitionBy: '$_id.segmentId',
          sortBy: { elapsedMs: 1 },
          output: { place: { $rank: {} } },
        },
      },
      { $match: { '_id.profileId': athleteId } },
    ]);

    return new Map(places.map((item) => [item._id.segmentId, item.place]));
  }

  /**
   * Миры сегментов из справочника сегментов.
   *
   * @param {TSegmentWinner[]} winners - Лучшие результаты на сегментах.
   * @returns {Promise<Map<string, number | null>>} Id мира по id сегмента.
   */
  private async getSegmentWorlds(
    winners: TSegmentWinner[]
  ): Promise<Map<string, number | null>> {
    const segmentIds = winners.map((winner) => winner._id);

    const segmentsDB = await Segment.find(
      { id: { $in: segmentIds } },
      { _id: false, id: true, worlds: true }
    ).lean<Pick<TSegment, 'id' | 'worlds'>[]>();

    return new Map(
      segmentsDB.map((segment) => [segment.id, segment.worlds?.[0] ?? null])
    );
  }
}
