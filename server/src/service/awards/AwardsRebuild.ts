import { Types } from 'mongoose';

import { Award } from '../../Model/Award.js';
import { NSeriesModel } from '../../Model/NSeries.js';
import { PowerCurve } from '../../Model/PowerCurve.js';
import { Rider } from '../../Model/Rider.js';
import { SegmentResult } from '../../Model/SegmentResult.js';

import { handleAndLogError } from '../../errors/error.js';
import { getResultsSeriesCatchup } from '../series/catchup/index.js';
import { backfillSegmentResults } from '../segments/SegmentBackfill.js';
import { rankWithTies } from './ranking.js';

// types
import { SegmentResultSchema } from '../../types/model.interface.js';
import { TAward, TAwardEntry, TAwardGender, TAwardKind } from '../../types/awards.types.js';

// Окно награды по мощности: данные powercurves собираются из активностей за 60 дней.
const POWER_WINDOW_DAYS = 60;
// Окно награды по сегментам: прохождения живут 90 дней (TTL).
const SEGMENT_WINDOW_DAYS = 90;
// Интервалы мощности как на странице лидеров.
const POWER_INTERVALS = [15, 60, 300, 1200];
// Количество мест для наград по мощности и сегментам.
const POWER_PLACES = 3;
const SEGMENT_PLACES = 3;
// Количество мест для Catchup (настраивается: 1 — только победитель).
const CATCHUP_PLACES = 1;
// Размер пачки при записи наград.
const WRITE_BATCH_SIZE = 500;

// Заполнение старых прохождений сегментов достаточно выполнить один раз за запуск процесса:
// новые документы сохраняются с датой и полом сразу.
let isBackfilled = false;

const DAY_MS = 24 * 60 * 60 * 1000;

type TPowerPoint = {
  isVirtualPower?: boolean | null;
  duration?: number | null;
  value?: number | null;
  date?: number | null;
  eventId?: number | null;
  bannedForLeaderboard?: boolean | null;
};

type TPowerCurveDB = {
  zwiftId: number;
  pointsWatts?: TPowerPoint[];
  pointsWattsPerKg?: TPowerPoint[];
};

type TPowerMetric = {
  kind: TAwardKind;
  field: 'pointsWatts' | 'pointsWattsPerKg';
};

const POWER_METRICS: TPowerMetric[] = [
  { kind: 'power', field: 'pointsWatts' },
  { kind: 'powerPerKg', field: 'pointsWattsPerKg' },
];

type TSegmentBestAgg = {
  _id: { segmentId: string; profileId: number };
  best: SegmentResultSchema;
};

type TSegmentCandidate = {
  profileId: number;
  male: boolean | null;
  elapsedMs: number;
  eventId: number;
  eventStart: Date | null;
};

type TSeriesDB = {
  _id: Types.ObjectId;
  name: string;
  urlSlug: string;
  dateStart: Date;
  dateEnd: Date;
};

/**
 * Награды по мощности: места 1–3 по абсолютной и удельной мощности на интервалах,
 * раздельно для мужчин и женщин. Источник — та же коллекция, что читает страница лидеров.
 *
 * @param {Date} now - Момент пересчёта.
 * @returns {Promise<TAward[]>} Документы наград.
 */
export async function buildPowerAwards(now: Date): Promise<TAward[]> {
  const curvesDB = await PowerCurve.find(
    {},
    { _id: false, zwiftId: true, pointsWatts: true, pointsWattsPerKg: true }
  ).lean<TPowerCurveDB[]>();

  if (!curvesDB.length) {
    return [];
  }

  const ridersDB = await Rider.find(
    { zwiftId: { $in: curvesDB.map((curve) => curve.zwiftId) }, male: { $ne: null } },
    { _id: false, zwiftId: true, male: true }
  ).lean<Array<{ zwiftId: number; male: boolean }>>();

  const maleById = new Map(ridersDB.map((rider) => [rider.zwiftId, rider.male]));
  const from = new Date(now.getTime() - POWER_WINDOW_DAYS * DAY_MS);
  const awards: TAward[] = [];

  for (const metric of POWER_METRICS) {
    for (const gender of ['male', 'female'] as const) {
      for (const interval of POWER_INTERVALS) {
        const candidates: Array<{
          zwiftId: number;
          value: number;
          eventId: number | null;
          achievedAt: Date | null;
        }> = [];

        for (const curve of curvesDB) {
          if (maleById.get(curve.zwiftId) !== (gender === 'male')) {
            continue;
          }

          const point = curve[metric.field]?.find((item) => item.duration === interval);

          if (
            !point ||
            point.isVirtualPower ||
            point.bannedForLeaderboard ||
            point.value == null ||
            !Number.isFinite(point.value) ||
            point.value <= 0
          ) {
            continue;
          }

          candidates.push({
            zwiftId: curve.zwiftId,
            value: point.value,
            eventId: point.eventId ?? null,
            achievedAt: point.date ? new Date(point.date) : null,
          });
        }

        const ranked = rankWithTies(candidates, (item) => item.value, POWER_PLACES, 'desc');

        if (!ranked.length) {
          continue;
        }

        const entries: TAwardEntry[] = ranked.map((item) => ({
          zwiftId: item.item.zwiftId,
          place: item.place,
          value: item.value,
          eventId: item.item.eventId,
          achievedAt: item.item.achievedAt,
        }));

        awards.push({
          key: `${metric.kind}:${gender}:${interval}`,
          kind: metric.kind,
          gender,
          interval,
          segmentId: null,
          seriesId: null,
          title: null,
          urlSlug: null,
          places: POWER_PLACES,
          period: { from, to: now },
          entries,
          computedAt: now,
        });
      }
    }
  }

  return awards;
}

/**
 * Награды по сегментам: места 1–3 по лучшему времени райдера за 90 дней,
 * в общем зачёте и раздельно по полу.
 *
 * @param {Date} now - Момент пересчёта.
 * @returns {Promise<TAward[]>} Документы наград.
 */
export async function buildSegmentAwards(now: Date): Promise<TAward[]> {
  const from = new Date(now.getTime() - SEGMENT_WINDOW_DAYS * DAY_MS);

  // Одно лучшее прохождение каждого райдера на каждом сегменте за окно.
  const bestDB = await SegmentResult.aggregate<TSegmentBestAgg>(
    [
      { $match: { eventStart: { $gte: from } } },
      { $sort: { elapsedMs: 1 } },
      {
        $group: {
          _id: { segmentId: '$segmentId', profileId: '$profileId' },
          best: { $first: '$$ROOT' },
        },
      },
    ],
    { allowDiskUse: true }
  );

  if (!bestDB.length) {
    return [];
  }

  // Сегмент → лучшие результаты его участников.
  const bySegment = new Map<string, TSegmentCandidate[]>();
  const segmentNames = new Map<string, string | null>();

  for (const { _id, best } of bestDB) {
    const candidate: TSegmentCandidate = {
      profileId: _id.profileId,
      male: best.male ?? null,
      elapsedMs: best.elapsedMs,
      eventId: best.eventId,
      eventStart: best.eventStart ? new Date(best.eventStart) : null,
    };

    const list = bySegment.get(_id.segmentId) ?? [];
    list.push(candidate);
    bySegment.set(_id.segmentId, list);

    if (!segmentNames.has(_id.segmentId)) {
      segmentNames.set(_id.segmentId, best.segmentName ?? null);
    }
  }

  const awards: TAward[] = [];
  const genders: TAwardGender[] = ['all', 'male', 'female'];

  for (const [segmentId, candidates] of bySegment) {
    for (const gender of genders) {
      const filtered =
        gender === 'all'
          ? candidates
          : candidates.filter((candidate) => candidate.male === (gender === 'male'));

      const ranked = rankWithTies(filtered, (item) => item.elapsedMs, SEGMENT_PLACES, 'asc');

      if (!ranked.length) {
        continue;
      }

      const entries: TAwardEntry[] = ranked.map((item) => ({
        zwiftId: item.item.profileId,
        place: item.place,
        value: item.value,
        eventId: item.item.eventId,
        achievedAt: item.item.eventStart,
      }));

      awards.push({
        key: `segment:${gender}:${segmentId}`,
        kind: 'segment',
        gender,
        interval: null,
        segmentId,
        seriesId: null,
        title: segmentNames.get(segmentId) ?? null,
        urlSlug: null,
        places: SEGMENT_PLACES,
        period: { from, to: now },
        entries,
        computedAt: now,
      });
    }
  }

  return awards;
}

/**
 * Награды Catchup: общий лидер (лидеры) по числу побед за период серии.
 * Считается по тем же данным, что таблица «Лидеры по победам» на странице серии.
 *
 * @param {Date} now - Момент пересчёта.
 * @returns {Promise<TAward[]>} Документы наград.
 */
export async function buildCatchupAwards(now: Date): Promise<TAward[]> {
  const seriesDB = await NSeriesModel.find(
    {
      type: 'catchUp',
      $or: [{ isFinished: true }, { dateEnd: { $lt: now } }],
    },
    { _id: true, name: true, urlSlug: true, dateStart: true, dateEnd: true }
  ).lean<TSeriesDB[]>();

  const awards: TAward[] = [];

  for (const series of seriesDB) {
    try {
      const seriesResults = await getResultsSeriesCatchup(series._id);
      const leaders = seriesResults.seasonLeader ?? [];

      if (!leaders.length) {
        continue;
      }

      const entries: TAwardEntry[] = leaders.map((leader) => ({
        zwiftId: leader.zwiftId,
        place: 1,
        value: leader.wins,
        eventId: null,
        achievedAt: null,
      }));

      awards.push({
        key: `catchup:${series._id.toString()}`,
        kind: 'catchup',
        gender: null,
        interval: null,
        segmentId: null,
        seriesId: series._id,
        title: series.name,
        urlSlug: series.urlSlug,
        places: CATCHUP_PLACES,
        period: { from: series.dateStart, to: series.dateEnd },
        entries,
        computedAt: now,
      });
    } catch (error) {
      handleAndLogError(error);
    }
  }

  return awards;
}

/**
 * Запись наград в БД: документ области заменяется целиком.
 *
 * @param {TAward[]} awards - Документы наград.
 */
async function saveAwards(awards: TAward[]): Promise<void> {
  for (let index = 0; index < awards.length; index += WRITE_BATCH_SIZE) {
    const batch = awards.slice(index, index + WRITE_BATCH_SIZE);

    await Award.bulkWrite(
      batch.map((award) => ({
        replaceOne: { filter: { key: award.key }, replacement: award, upsert: true },
      }))
    );
  }
}

/**
 * Полный пересчёт наград: мощность (60 дней), сегменты (90 дней), Catchup.
 * Вызывается ночью после обновления кривых мощности и один раз после закрытия серии.
 *
 * @returns {Promise<{ total: number; durationMs: number }>} Количество областей и время.
 */
export async function rebuildAllAwards(): Promise<{ total: number; durationMs: number }> {
  const started = Date.now();
  const now = new Date();

  if (!isBackfilled) {
    await backfillSegmentResults();
    isBackfilled = true;
  }

  const powerAwards = await buildPowerAwards(now);
  const segmentAwards = await buildSegmentAwards(now);
  const catchupAwards = await buildCatchupAwards(now);

  const awards = [...powerAwards, ...segmentAwards, ...catchupAwards];

  await saveAwards(awards);

  // Области, которых больше нет (сегмент без результатов в окне), удаляются.
  // Награды Catchup — история сезонов, они не удаляются.
  await Award.deleteMany({
    kind: { $in: ['power', 'powerPerKg', 'segment'] },
    key: { $nin: awards.filter((award) => award.kind !== 'catchup').map((award) => award.key) },
  });

  const durationMs = Date.now() - started;

  // eslint-disable-next-line no-console
  console.log(`[awards] пересчитано областей: ${awards.length} за ${durationMs} мс`);

  return { total: awards.length, durationMs };
}
