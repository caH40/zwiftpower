import { routes } from '../../../assets/zwift/lib/cjs/routes.js';
import {
  FINISH_TIME_ADDITIONAL_CONST,
  FINISH_TIME_ADJUSTMENT,
  groupTargetWattsPerKg,
} from '../../../assets/constants.js';
import { cyclingTimeInMilliseconds } from '../../../utils/cycling-time.js';

// types
import { ZwiftEventSubgroupSchema } from '../../../types/model.interface.js';

// Обновление результатов начинается не раньше, чем через 30 минут после старта Эвента.
const RESULTS_UPDATE_DELAY_MS = 30 * 60 * 1000;

// Длительность обновления результатов, если время финиша групп рассчитать не удалось.
const FALLBACK_UPDATE_DURATION_MS = 2 * 60 * 60 * 1000;

// Целевая мощность для группы E: в базовой раскладке это открытая группа,
// в раскладке с A+ (label 5) — самая сильная группа.
const DEFAULT_TARGET_WATTS_PER_KG = 1.8;
const APLUS_TARGET_WATTS_PER_KG = 4.6;

// Средняя скорость для пересчета дистанции из времени прохождения.
const AVERAGE_SPEED_KMH = 30;

export type TResultsUpdateWindow = {
  start: number;
  end: number;
  isEstimated: boolean;
};

type TSubgroupFinishTime = {
  finish: number;
  activeTime: number;
};

/**
 * Целевая удельная мощность группы для расчета времени прохождения.
 */
function getTargetWattsPerKg({
  label,
  accessExpressionName,
}: {
  label: number;
  accessExpressionName?: string;
}): number {
  const target = groupTargetWattsPerKg[label];

  if (target) {
    return target;
  }

  // В раскладке "defaultAndAPlus" группа E (label 5) — это A+.
  if (accessExpressionName === 'defaultAndAPlus') {
    return APLUS_TARGET_WATTS_PER_KG;
  }

  return DEFAULT_TARGET_WATTS_PER_KG;
}

/**
 * Дистанция и набор высоты подгруппы с учетом подводки к маршруту.
 * Подводка проезжается один раз и не умножается на количество кругов.
 */
function getSubgroupGeometry(
  subgroup: ZwiftEventSubgroupSchema
): { distanceKilometers: number; ascentMeters: number } | null {
  const route = routes.find((route) => route.id === subgroup.routeId);

  if (!route) {
    return null;
  }

  const routeDistance = Number(route.distance);
  const routeElevation = Number(route.elevation);
  const leadInDistance = Number(route.leadInDistance) || 0;
  const leadInElevation = Number(route.leadInElevation) || 0;

  if (!Number.isFinite(routeDistance) || routeDistance <= 0) {
    return null;
  }

  const laps = Number(subgroup.laps);

  // Заезд задан количеством кругов.
  if (Number.isFinite(laps) && laps > 0) {
    return {
      distanceKilometers: leadInDistance + routeDistance * laps,
      ascentMeters: leadInElevation + routeElevation * laps,
    };
  }

  const distanceMeters = Number(subgroup.distanceInMeters);

  // Заезд задан дистанцией.
  if (Number.isFinite(distanceMeters) && distanceMeters > 0) {
    const distanceKilometers = distanceMeters / 1000;

    return {
      distanceKilometers: leadInDistance + distanceKilometers,
      ascentMeters:
        leadInElevation + (routeElevation / routeDistance) * distanceKilometers,
    };
  }

  const durationInSeconds = Number(subgroup.durationInSeconds);

  // Заезд задан временем прохождения.
  if (Number.isFinite(durationInSeconds) && durationInSeconds > 0) {
    const distanceKilometers = (durationInSeconds / 3600) * AVERAGE_SPEED_KMH;

    return {
      distanceKilometers,
      ascentMeters:
        leadInElevation + (routeElevation / routeDistance) * distanceKilometers,
    };
  }

  // Не заданы ни круги, ни дистанция, ни время — один полный круг маршрута.
  return {
    distanceKilometers: leadInDistance + routeDistance,
    ascentMeters: leadInElevation + routeElevation,
  };
}

/**
 * Расчетное время финиша подгруппы.
 */
function getSubgroupFinishTime({
  subgroup,
  accessExpressionName,
}: {
  subgroup: ZwiftEventSubgroupSchema;
  accessExpressionName?: string;
}): TSubgroupFinishTime | null {
  const geometry = getSubgroupGeometry(subgroup);

  if (!geometry) {
    return null;
  }

  const startTime = new Date(subgroup.eventSubgroupStart).getTime();

  if (!Number.isFinite(startTime)) {
    return null;
  }

  const activeTime = cyclingTimeInMilliseconds({
    distanceKilometers: geometry.distanceKilometers,
    ascentMeters: geometry.ascentMeters,
    avgPowerWatts: getTargetWattsPerKg({
      label: subgroup.label,
      accessExpressionName,
    }),
    laps: 1,
  });

  if (!Number.isFinite(activeTime) || activeTime <= 0) {
    return null;
  }

  return { finish: startTime + Math.trunc(activeTime), activeTime };
}

/**
 * Окно обновления результатов Эвента: от расчетного финиша самой быстрой группы
 * до расчетного финиша самой медленной группы + запас времени.
 *
 * Запас: FINISH_TIME_ADJUSTMENT от времени прохождения последней группы
 * плюс FINISH_TIME_ADDITIONAL_CONST на обработку результатов.
 *
 * Если время финиша рассчитать не удалось (неизвестный маршрут, некорректные данные),
 * используется прежнее окно: 30 минут после старта и 2 часа на обновление.
 */
export function getResultsUpdateWindow({
  eventStart,
  eventSubgroups,
  accessExpressionName,
}: {
  eventStart: string;
  eventSubgroups: ZwiftEventSubgroupSchema[];
  accessExpressionName?: string;
}): TResultsUpdateWindow | null {
  const eventStartTime = new Date(eventStart).getTime();

  if (!Number.isFinite(eventStartTime)) {
    return null;
  }

  const fallback: TResultsUpdateWindow = {
    start: eventStartTime + RESULTS_UPDATE_DELAY_MS,
    end: eventStartTime + FALLBACK_UPDATE_DURATION_MS,
    isEstimated: false,
  };

  const finishTimes = eventSubgroups
    .map((subgroup) => getSubgroupFinishTime({ subgroup, accessExpressionName }))
    .filter((time): time is TSubgroupFinishTime => time !== null);

  if (finishTimes.length === 0) {
    return fallback;
  }

  finishTimes.sort((a, b) => a.finish - b.finish);

  const firstFinish = finishTimes[0];
  const lastFinish = finishTimes[finishTimes.length - 1];

  const additionalTime =
    lastFinish.activeTime * FINISH_TIME_ADJUSTMENT + FINISH_TIME_ADDITIONAL_CONST;

  return {
    start: Math.max(firstFinish.finish, eventStartTime + RESULTS_UPDATE_DELAY_MS),
    end: lastFinish.finish + additionalTime,
    isEstimated: true,
  };
}
