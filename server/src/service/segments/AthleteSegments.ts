import { SegmentResult } from '../../Model/SegmentResult.js';
import { ZwiftEvent } from '../../Model/ZwiftEvent.js';

// types
import { SegmentResultSchema } from '../../types/model.interface.js';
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

    return winners
      .map((winner) => this.toRow(winner, eventsMap.get(winner.result.eventId)))
      .sort((a, b) => (a.segmentName ?? '').localeCompare(b.segmentName ?? '', 'en'));
  }

  /**
   * Преобразование результата агрегации в строку таблицы.
   *
   * @param {TSegmentWinner} winner - Лучший результат на сегменте.
   * @param {TEventDB} [event] - Заезд, в котором установлен результат.
   * @returns {TAthleteSegmentBestRow} Строка таблицы.
   */
  private toRow(winner: TSegmentWinner, event?: TEventDB): TAthleteSegmentBestRow {
    const { result } = winner;
    const weightKg = result.weightGrams != null ? result.weightGrams / 1000 : null;
    const wattsPerKg =
      result.avgPower != null && weightKg
        ? Math.round((result.avgPower / weightKg) * 100) / 100
        : null;

    return {
      segmentId: result.segmentId,
      segmentName: result.segmentName,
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
}
