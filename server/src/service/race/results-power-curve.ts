import type { Types } from 'mongoose';

import { FitFile } from '../../Model/FitFile.js';
import { ZwiftEvent } from '../../Model/ZwiftEvent.js';
import { ZwiftResult } from '../../Model/ZwiftResult.js';
import { sliceExcess } from '../updates/results_event/criticalpower/slice-excess.js';

export type TResultPowerCurveEffort = {
  duration: number;
  watts: number | null;
  wattsKg: number | null;
};

export type TResultPowerCurve = {
  profileId: number;
  cpBestEfforts: TResultPowerCurveEffort[];
};

type TPowerResult = {
  profileId: number;
  profileDataMain?: { profileIdMain: number } | null;
  profileData?: { weightInGrams?: number } | null;
  activityData?: { durationInMilliseconds?: number };
};

type TPowerFitFile = {
  zwiftId: number;
  activities: {
    powerInWatts?: string;
    weightInGrams?: number | null;
  }[];
};

// До 30 с — шаг 1 с, далее до 60 с — 5 с, до 120 с — 10 с,
// до 600 с — 30 с, до 3600 с — 60 с, далее — 300 с.
const DURATION_RANGES = [
  { end: 30, step: 1 },
  { end: 60, step: 5 },
  { end: 120, step: 10 },
  { end: 600, step: 30 },
  { end: 3600, step: 60 },
  { end: Number.POSITIVE_INFINITY, step: 300 },
];

/**
 * Длительности интервалов для полной кривой мощности заезда.
 * Последняя точка всегда равна длительности заезда, даже если она не кратна шагу.
 */
export function buildPowerDurations(maxDurationSeconds: number): number[] {
  const maxDuration = Math.floor(maxDurationSeconds);

  if (!Number.isFinite(maxDuration) || maxDuration < 1) {
    return [];
  }

  const durations: number[] = [];
  let previousEnd = 0;
  let lastAdded = 0;

  for (const { end, step } of DURATION_RANGES) {
    if (lastAdded >= maxDuration) {
      break;
    }

    const rangeEnd = Math.min(end, maxDuration);
    const rangeStart = Math.floor(previousEnd / step) * step + step;

    for (let duration = rangeStart; duration <= rangeEnd; duration += step) {
      durations.push(duration);
      lastAdded = duration;
    }

    previousEnd = end;
  }

  if (lastAdded < maxDuration) {
    durations.push(maxDuration);
  }

  return durations;
}

/**
 * Разбор посекундного массива мощности из FitFile.
 */
export function parsePowerInWatts(powerInWatts: unknown): number[] {
  if (typeof powerInWatts !== 'string') {
    return [];
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(powerInWatts);
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) {
    return [];
  }

  return parsed.map((value) => {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? Math.max(0, numeric) : 0;
  });
}

/**
 * Лучшая средняя мощность на каждом интервале по массиву посекундной мощности.
 */
export function getBestEffortsForDurations(
  powerInWatts: number[],
  weightInKilograms: number,
  durations: number[]
): TResultPowerCurveEffort[] {
  if (!powerInWatts.length) {
    return [];
  }

  const prefixSum = new Float64Array(powerInWatts.length + 1);

  for (let index = 0; index < powerInWatts.length; index++) {
    prefixSum[index + 1] = prefixSum[index] + powerInWatts[index];
  }

  const efforts: { duration: number; averageWatts: number }[] = [];
  const sortedDurations = [...new Set(durations)].sort((a, b) => a - b);

  for (const duration of sortedDurations) {
    if (!Number.isInteger(duration) || duration < 1 || duration > powerInWatts.length) {
      continue;
    }

    let maxPowerSum = -Infinity;
    const windowCount = powerInWatts.length - duration + 1;

    for (let start = 0; start < windowCount; start++) {
      const powerSum = prefixSum[start + duration] - prefixSum[start];

      if (powerSum > maxPowerSum) {
        maxPowerSum = powerSum;
      }
    }

    const averageWatts = maxPowerSum / duration;

    efforts.push({ duration, averageWatts });
  }

  // Максимум среднего на более длинном окне может оказаться выше, если
  // высокие значения стоят на обоих его краях. Для кривой мощности требуется
  // невозрастающая последовательность, поэтому переносим максимум от более
  // длинных интервалов к более коротким.
  for (let index = efforts.length - 2; index >= 0; index--) {
    if (efforts[index].averageWatts < efforts[index + 1].averageWatts) {
      efforts[index].averageWatts = efforts[index + 1].averageWatts;
    }
  }

  return efforts.map(({ duration, averageWatts }) => ({
    duration,
    watts: Math.round(averageWatts),
    wattsKg:
      weightInKilograms > 0
        ? Math.round((averageWatts / weightInKilograms) * 100) / 100
        : null,
  }));
}

/**
 * Полная кривая мощности заезда для выбранных райдеров по данным FitFile.
 */
export async function getResultsPowerCurveService(
  eventId: number,
  requestedProfileIds: number[]
): Promise<TResultPowerCurve[]> {
  const eventDB = await ZwiftEvent.findOne({ id: eventId }, { _id: true }).lean<{
    _id: Types.ObjectId;
  } | null>();

  if (!eventDB) {
    throw new Error(`Заезд id=${eventId} не найден на zwiftpower.ru`);
  }

  const requestedIds = new Set(requestedProfileIds);
  const resultDB = await ZwiftResult.find(
    {
      zwiftEventId: eventDB._id,
      $or: [
        { profileId: { $in: requestedProfileIds } },
        { 'profileDataMain.profileIdMain': { $in: requestedProfileIds } },
      ],
    },
    {
      profileId: 1,
      'profileDataMain.profileIdMain': 1,
      'profileData.weightInGrams': 1,
      'activityData.durationInMilliseconds': 1,
    }
  ).lean<TPowerResult[]>();

  const resultsByDisplayedId = new Map<number, TPowerResult>();

  for (const result of resultDB) {
    const displayedProfileId = result.profileDataMain?.profileIdMain ?? result.profileId;

    if (requestedIds.has(displayedProfileId) && !resultsByDisplayedId.has(displayedProfileId)) {
      resultsByDisplayedId.set(displayedProfileId, result);
    }
  }

  const fitFileIds = [...new Set(resultDB.map((result) => result.profileId))];
  const fitFilesDB =
    fitFileIds.length > 0
      ? await FitFile.find(
          {
            zwiftId: { $in: fitFileIds },
            activities: {
              $elemMatch: { eventId, banned: { $ne: true } },
            },
          },
          {
            _id: 0,
            zwiftId: 1,
            activities: {
              $elemMatch: { eventId, banned: { $ne: true } },
            },
          }
        ).lean<TPowerFitFile[]>()
      : [];

  const fitFilesByZwiftId = new Map(fitFilesDB.map((fitFile) => [fitFile.zwiftId, fitFile]));
  const powerCurves: TResultPowerCurve[] = [];

  for (const requestedId of requestedProfileIds) {
    const result = resultsByDisplayedId.get(requestedId);
    if (!result) {
      continue;
    }

    const activity = fitFilesByZwiftId.get(result.profileId)?.activities[0];
    if (!activity) {
      continue;
    }

    const parsedPower = parsePowerInWatts(activity.powerInWatts);
    const durationInMilliseconds = Number(result.activityData?.durationInMilliseconds);
    const powerInWatts =
      Number.isFinite(durationInMilliseconds) && durationInMilliseconds > 0
        ? sliceExcess(parsedPower, durationInMilliseconds)
        : parsedPower;

    if (!powerInWatts.length) {
      continue;
    }

    const weightInGrams = Number(activity.weightInGrams ?? result.profileData?.weightInGrams);
    const weightInKilograms = Number.isFinite(weightInGrams) ? weightInGrams / 1000 : 0;
    const durations = buildPowerDurations(powerInWatts.length);
    const cpBestEfforts = getBestEffortsForDurations(
      powerInWatts,
      weightInKilograms,
      durations
    );

    if (!cpBestEfforts.length) {
      continue;
    }

    powerCurves.push({ profileId: requestedId, cpBestEfforts });
  }

  return powerCurves;
}
