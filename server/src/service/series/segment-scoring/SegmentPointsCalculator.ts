// types
import {
  TSegmentPointsTable,
  TSegmentScoringGender,
  TSegmentScoringMode,
} from '../../../types/segmentScoring.types.js';

/** Проезд сегмента участником (минимальные данные для расчёта). */
export type TSegmentPassage = {
  profileId: number;
  male: boolean | null;
  segmentId: string;
  attempt: number;
  elapsedMs: number;
};

/** Строка очков за проезд сегмента. */
export type TSegmentPassageResult = {
  profileId: number;
  male: boolean | null;
  segmentId: string;
  attempt: number;
  elapsedMs: number;
  place: number; // Место в проезде (внутри своего пола).
  points: number;
};

/** Очки одного зачёта (спринт/гора × пол) по этапу или серии. */
export type TSegmentStanding = {
  mode: TSegmentScoringMode;
  gender: TSegmentScoringGender;
  profileId: number;
  points: number;
  places: { segmentId: string; attempt: number; place: number; points: number }[];
};

/**
 * Расчёт очков за сегментные зачёты.
 *
 * Правило: очки начисляются за КАЖДЫЙ выбранный проезд сегмента (попытку),
 * поэтому если райдер проехал сегмент несколько раз и в настройках выбраны
 * несколько попыток — очки начисляются за каждую. Внутри проезда участники
 * своего пола ранжируются по времени, место → очки по таблице (общая таблица
 * на все зачёты; fallbackPoints — очки для мест вне таблицы).
 */
export class SegmentPointsCalculator {
  /**
   * Расчёт очков за все проезды одного проезда/этапа.
   *
   * @param passages - Проезды (райдер × сегмент × попытка).
   * @param table - Таблица очков.
   * @param mode - Зачёт (спринт/гора).
   * @returns Строки с местами и очками.
   */
  calculatePassages = ({
    passages,
    table,
    mode,
  }: {
    passages: TSegmentPassage[];
    table: TSegmentPointsTable;
    mode: TSegmentScoringMode;
  }): TSegmentPassageResult[] => {
    const pointsByPlace = new Map(table.rules.map((rule) => [rule.place, rule.points]));
    const fallbackPoints = table.fallbackPoints ?? 0;

    // Группировка: сегмент × попытка × пол.
    const groups = new Map<string, TSegmentPassage[]>();

    for (const passage of passages) {
      const genderKey = passage.male === false ? 'female' : passage.male === true ? 'male' : 'none';
      const key = `${mode}:${passage.segmentId}:${passage.attempt}:${genderKey}`;
      const group = groups.get(key) ?? [];
      group.push(passage);
      groups.set(key, group);
    }

    const results: TSegmentPassageResult[] = [];

    for (const group of groups.values()) {
      const ranked = [...group].sort((a, b) => a.elapsedMs - b.elapsedMs);

      // Равное время — равное место (как в турнирных таблицах).
      let previousElapsed: number | null = null;
      let previousPlace = 0;

      ranked.forEach((passage, index) => {
        const place =
          previousElapsed !== null && passage.elapsedMs === previousElapsed
            ? previousPlace
            : index + 1;
        previousElapsed = passage.elapsedMs;
        previousPlace = place;

        results.push({
          ...passage,
          place,
          points: pointsByPlace.get(place) ?? fallbackPoints,
        });
      });
    }

    return results;
  };

  /**
   * Суммирование очков по райдерам в зачёт (mode × пол).
   */
  buildStandings = ({
    passageResults,
    mode,
  }: {
    passageResults: TSegmentPassageResult[];
    mode: TSegmentScoringMode;
  }): TSegmentStanding[] => {
    const standings = new Map<string, TSegmentStanding>();

    for (const result of passageResults) {
      if (result.male === null) {
        continue;
      }
      const gender: TSegmentScoringGender = result.male ? 'male' : 'female';
      const key = `${mode}:${gender}:${result.profileId}`;

      const standing: TSegmentStanding = standings.get(key) ?? {
        mode,
        gender,
        profileId: result.profileId,
        points: 0,
        places: [],
      };

      standing.points += result.points;
      standing.places.push({
        segmentId: result.segmentId,
        attempt: result.attempt,
        place: result.place,
        points: result.points,
      });
      standings.set(key, standing);
    }

    return [...standings.values()];
  };
}
