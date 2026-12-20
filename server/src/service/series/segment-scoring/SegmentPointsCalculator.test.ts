import { describe, expect, it } from 'vitest';

import { SegmentPointsCalculator } from './SegmentPointsCalculator.js';

import type { TSegmentPointsTable } from '../../../types/segmentScoring.types.js';

const calculator = new SegmentPointsCalculator();

const table: TSegmentPointsTable = {
  organizer: '507f1f77bcf86cd799439011' as unknown as TSegmentPointsTable['organizer'],
  name: 'Сегментная',
  rules: [
    { place: 1, points: 5 },
    { place: 2, points: 3 },
    { place: 3, points: 1 },
  ],
  fallbackPoints: 0,
};

describe('SegmentPointsCalculator', () => {
  it('начисляет очки за каждый выбранный проезд сегмента', () => {
    const passages = [
      { profileId: 1, male: true, segmentId: 's1', attempt: 1, elapsedMs: 10000 },
      { profileId: 2, male: true, segmentId: 's1', attempt: 1, elapsedMs: 11000 },
      { profileId: 1, male: true, segmentId: 's1', attempt: 2, elapsedMs: 9500 },
      { profileId: 2, male: true, segmentId: 's1', attempt: 2, elapsedMs: 10500 },
    ];

    const results = calculator.calculatePassages({ passages, table, mode: 'sprint' });
    const standings = calculator.buildStandings({ passageResults: results, mode: 'sprint' });

    const rider1 = standings.find((s) => s.profileId === 1);
    const rider2 = standings.find((s) => s.profileId === 2);

    // Райдер 1: лучший в обеих попытках → 5 + 5 очков, райдер 2: 3 + 3.
    expect(rider1?.points).toBe(10);
    expect(rider2?.points).toBe(6);
    expect(rider1?.places).toHaveLength(2);
  });

  it('считает места отдельно для мужской и женской групп', () => {
    const passages = [
      { profileId: 1, male: true, segmentId: 's1', attempt: 1, elapsedMs: 12000 },
      { profileId: 2, male: false, segmentId: 's1', attempt: 1, elapsedMs: 9000 },
      { profileId: 3, male: false, segmentId: 's1', attempt: 1, elapsedMs: 9500 },
    ];

    const results = calculator.calculatePassages({ passages, table, mode: 'climb' });

    const male = results.filter((r) => r.male === true);
    const female = results.filter((r) => r.male === false);

    // В мужской группе один райдер → 1-е место и полные очки, несмотря на медленное время.
    expect(male[0].place).toBe(1);
    expect(male[0].points).toBe(5);
    // В женской: быстрее — выше.
    expect(female.find((r) => r.profileId === 2)?.place).toBe(1);
    expect(female.find((r) => r.profileId === 3)?.place).toBe(2);
  });

  it('при равном времени присваивает одинаковое место и одинаковые очки', () => {
    const passages = [
      { profileId: 1, male: true, segmentId: 's1', attempt: 1, elapsedMs: 10000 },
      { profileId: 2, male: true, segmentId: 's1', attempt: 1, elapsedMs: 10000 },
      { profileId: 3, male: true, segmentId: 's1', attempt: 1, elapsedMs: 11000 },
    ];

    const results = calculator.calculatePassages({ passages, table, mode: 'sprint' });
    const byPlace = results.map((r) => r.place).sort();

    expect(byPlace).toEqual([1, 1, 3]);

    const standings = calculator.buildStandings({ passageResults: results, mode: 'sprint' });
    expect(standings.find((s) => s.profileId === 1)?.points).toBe(5);
    expect(standings.find((s) => s.profileId === 2)?.points).toBe(5);
    expect(standings.find((s) => s.profileId === 3)?.points).toBe(1);
  });

  it('использует fallbackPoints для мест вне таблицы', () => {
    const passages = [
      { profileId: 1, male: true, segmentId: 's1', attempt: 1, elapsedMs: 10000 },
      { profileId: 2, male: true, segmentId: 's1', attempt: 1, elapsedMs: 10000 + 100 },
      { profileId: 3, male: true, segmentId: 's1', attempt: 1, elapsedMs: 10000 + 200 },
      { profileId: 4, male: true, segmentId: 's1', attempt: 1, elapsedMs: 10000 + 300 },
    ];

    const tableWithFallback: TSegmentPointsTable = {
      ...table,
      fallbackPoints: 2,
    };

    const results = calculator.calculatePassages({
      passages,
      table: tableWithFallback,
      mode: 'sprint',
    });

    expect(results.find((r) => r.profileId === 4)?.points).toBe(2);
  });

  it('считает разные сегменты независимо', () => {
    const passages = [
      { profileId: 1, male: true, segmentId: 's1', attempt: 1, elapsedMs: 10000 },
      { profileId: 2, male: true, segmentId: 's1', attempt: 1, elapsedMs: 11000 },
      { profileId: 2, male: true, segmentId: 's2', attempt: 1, elapsedMs: 20000 },
      { profileId: 1, male: true, segmentId: 's2', attempt: 1, elapsedMs: 21000 },
    ];

    const results = calculator.calculatePassages({ passages, table, mode: 'sprint' });
    const standings = calculator.buildStandings({ passageResults: results, mode: 'sprint' });

    expect(standings.find((s) => s.profileId === 1)?.points).toBe(8); // 5 + 3
    expect(standings.find((s) => s.profileId === 2)?.points).toBe(8); // 3 + 5
  });
});
