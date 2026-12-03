import { ZwiftEvent } from '../../../Model/ZwiftEvent.js';
import { handleAndLogError } from '../../../errors/error.js';
import { putEventService } from '../../race/events-put.js';
import { acquireLock, getLockKey, releaseLock } from '../../jobs/lock.js';
import { MongooseUtils } from '../../../utils/MongooseUtils.js';
import {
  millisecondsInDay,
  millisecondsIn5Minutes,
  millisecondsInHour,
} from '../../../assets/date.js';

const jobId = 'zp-update';
const mongooseUtils = new MongooseUtils();

// Как часто проверяется, какие заезды пора обновлять.
export const SCHEDULE_CHECK_INTERVAL_MS = 60 * 1000;

// Интервалы обновления заезда в зависимости от времени до старта.
export const SCHEDULE_UPDATE_INTERVALS = {
  moreThanTwoDays: 4 * millisecondsInHour,
  daysToOneDay: 2 * millisecondsInHour,
  dayToOneHour: millisecondsInHour,
  lessThanOneHour: millisecondsIn5Minutes,
} as const;

// Окно после старта, в котором выполняется дополнительное обновление заезда.
const POST_START_UPDATE_WINDOW_MS = 2 * millisecondsInHour;

// Предыдущая проверка расписания еще выполняется.
let isCheckRunning = false;

type TEventForScheduleUpdate = {
  id: number;
  eventStart: string | null;
  updated?: number | null;
};

/**
 * Интервал планового обновления заезда по времени до старта.
 */
export function getScheduleUpdateIntervalMs(msUntilStart: number): number {
  if (msUntilStart > 2 * millisecondsInDay) {
    return SCHEDULE_UPDATE_INTERVALS.moreThanTwoDays;
  }

  if (msUntilStart > millisecondsInDay) {
    return SCHEDULE_UPDATE_INTERVALS.daysToOneDay;
  }

  if (msUntilStart > millisecondsInHour) {
    return SCHEDULE_UPDATE_INTERVALS.dayToOneHour;
  }

  return SCHEDULE_UPDATE_INTERVALS.lessThanOneHour;
}

/**
 * Пора ли обновлять еще не стартовавший заезд.
 * После старта заезд обновляется сразу, без учета интервала.
 */
function isUpdateDue(event: TEventForScheduleUpdate, now: number): boolean {
  const startTime = event.eventStart ? new Date(event.eventStart).getTime() : NaN;

  // Некорректная дата старта: обновление с самым большим интервалом.
  if (!Number.isFinite(startTime)) {
    return now - (event.updated ?? 0) >= SCHEDULE_UPDATE_INTERVALS.moreThanTwoDays;
  }

  if (startTime <= now) {
    return true;
  }

  return now - (event.updated ?? 0) >= getScheduleUpdateIntervalMs(startTime - now);
}

/**
 * Пора ли делать дополнительное обновление после старта заезда.
 * Нужно ровно одно обновление, если предыдущее было до старта.
 */
function isPostStartUpdateDue(event: TEventForScheduleUpdate, now: number): boolean {
  const startTime = event.eventStart ? new Date(event.eventStart).getTime() : NaN;

  if (!Number.isFinite(startTime) || startTime > now) {
    return false;
  }

  if (startTime < now - POST_START_UPDATE_WINDOW_MS) {
    return false;
  }

  return (event.updated ?? 0) < startTime;
}

/**
 * Обновление одного заезда с блокировкой от параллельного обновления.
 * Успешное плановое обновление не ставит паузу: следующее время определяет расписание.
 */
async function updateEvent({ id }: { id: number }): Promise<void> {
  const key = getLockKey('signed', id);
  const isLocked = await acquireLock({ key, jobId, type: 'signed' });

  if (!isLocked) {
    return;
  }

  try {
    await putEventService(id);
  } catch (error) {
    handleAndLogError(error);
    await releaseLock({ key, jobId }).catch(handleAndLogError);
    return;
  }

  await releaseLock({ key, jobId, cooldownMs: 0 }).catch(handleAndLogError);
}

/**
 * Обновление параметров заездов в расписании (еще не стартовавших).
 * Периодичность обновления зависит от времени до старта, после старта
 * выполняется дополнительное обновление.
 * Заезды, которые обновляются вручную (zp-worker), пропускаются.
 */
export async function updateScheduleEvents() {
  if (isCheckRunning) {
    return;
  }

  isCheckRunning = true;

  try {
    const now = Date.now();

    // Еще не стартовавшие заезды.
    const upcomingEvents = await ZwiftEvent.find(
      { started: false },
      { _id: false, id: true, eventStart: true, updated: true }
    ).lean<TEventForScheduleUpdate[]>();

    for (const event of upcomingEvents) {
      if (isUpdateDue(event, now)) {
        await updateEvent(event);
      }
    }

    // Только что стартовавшие заезды: одно дополнительное обновление после старта.
    const startedEvents = await ZwiftEvent.find(
      {
        started: true,
        eventStart: {
          $gte: mongooseUtils.toMongoEventString(new Date(now - POST_START_UPDATE_WINDOW_MS)),
        },
      },
      { _id: false, id: true, eventStart: true, updated: true }
    ).lean<TEventForScheduleUpdate[]>();

    for (const event of startedEvents) {
      if (isPostStartUpdateDue(event, now)) {
        await updateEvent(event);
      }
    }
  } catch (error) {
    handleAndLogError(error);
  } finally {
    isCheckRunning = false;
  }
}
