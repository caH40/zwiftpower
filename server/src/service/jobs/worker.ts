import { Types } from 'mongoose';

import { UpdateJobModel } from '../../Model/UpdateJob.js';
import { handleAndLogError } from '../../errors/error.js';
import { TUpdateJob } from '../../types/model.interface.js';
import { runJob } from './handlers.js';
import {
  acquireLock,
  extendLock,
  forceReleaseLock,
  getLockKey,
  releaseLock,
  setWorkerHeartbeat,
  UPDATE_COOLDOWN_MS,
} from './lock.js';

type TJob = TUpdateJob & { _id: Types.ObjectId };

// Как часто воркер проверяет очередь.
const POLL_INTERVAL_MS = 1000;

// Как часто продлевается блокировка во время выполнения задачи.
const HEARTBEAT_INTERVAL_MS = 30 * 1000;

// Как часто проверяются зависшие задачи.
const RECOVERY_INTERVAL_MS = 5 * 60 * 1000;

// Пауза линии, если сущность заблокирована другим процессом (zp-update).
const LANE_PAUSE_MS = 15 * 1000;

// Задача считается зависшей, если выполняется дольше этого времени.
const STUCK_JOB_MS = 30 * 60 * 1000;

// Максимальное количество попыток для задачи.
const MAX_ATTEMPTS = 2;

// Линии выполнения: лёгкие (регистрации) и тяжёлые (результаты, рейтинг).
const LANES = {
  light: { types: ['signed'], capacity: 1 },
  heavy: { types: ['results', 'rating'], capacity: 1 },
} as const;

type TLane = keyof typeof LANES;

const running: Record<TLane, number> = { light: 0, heavy: 0 };

// До какого времени линия не берёт новые задачи.
const lanePauseUntil: Record<TLane, number> = { light: 0, heavy: 0 };

/**
 * Запуск воркера: восстановление упавших задач и цикл обработки очереди.
 */
export async function startWorker(): Promise<void> {
  await recoverInterruptedJobs();
  await recoverStuckJobs();

  await setWorkerHeartbeat();
  setInterval(() => {
    void setWorkerHeartbeat().catch(handleAndLogError);
  }, HEARTBEAT_INTERVAL_MS);

  setInterval(() => {
    void tick();
  }, POLL_INTERVAL_MS);

  setInterval(() => {
    void recoverStuckJobs();
  }, RECOVERY_INTERVAL_MS);

  console.log('zp-worker запущен'); // eslint-disable-line no-console
}

async function tick(): Promise<void> {
  if (running.light < LANES.light.capacity && Date.now() > lanePauseUntil.light) {
    await startNextJob('light');
  }

  if (running.heavy < LANES.heavy.capacity && Date.now() > lanePauseUntil.heavy) {
    await startNextJob('heavy');
  }
}

/**
 * Захват следующей задачи в линии и её выполнение.
 */
async function startNextJob(lane: TLane): Promise<void> {
  const job = await claimJob(lane);

  if (!job) {
    return;
  }

  running[lane] += 1;

  void processJob(job, lane).finally(() => {
    running[lane] -= 1;
  });
}

/**
 * Атомарный захват ожидающей задачи (pending -> running).
 */
async function claimJob(lane: TLane): Promise<TJob | null> {
  return UpdateJobModel.findOneAndUpdate(
    { status: 'pending', type: { $in: LANES[lane].types } },
    { $set: { status: 'running', startedAt: new Date() }, $inc: { attempts: 1 } },
    { sort: { priority: -1, createdAt: 1 }, new: true }
  ).lean<TJob | null>();
}

/**
 * Выполнение задачи с блокировкой сущности и heartbeat блокировки.
 */
async function processJob(job: TJob, lane: TLane): Promise<void> {
  const key = getLockKey(job.type, job.eventId);
  const jobId = String(job._id);

  const isLocked = await acquireLock({ key, jobId, type: job.type });

  // Сущность уже обновляется или находится на паузе — возвращаем задачу в очередь.
  if (!isLocked) {
    await UpdateJobModel.updateOne(
      { _id: job._id },
      { $set: { status: 'pending', startedAt: null }, $inc: { attempts: -1 } }
    );

    // Не долбим БД каждую секунду, пока блокировку держит другой процесс.
    lanePauseUntil[lane] = Date.now() + LANE_PAUSE_MS;

    return;
  }

  const heartbeat = setInterval(() => {
    void extendLock({ key, jobId, type: job.type }).catch(handleAndLogError);
  }, HEARTBEAT_INTERVAL_MS);

  try {
    const response = await runJob(job);

    await UpdateJobModel.updateOne(
      { _id: job._id },
      {
        $set: {
          status: 'done',
          isActive: false,
          finishedAt: new Date(),
          message: response?.message,
        },
      }
    );
  } catch (error) {
    handleAndLogError(error);

    await UpdateJobModel.updateOne(
      { _id: job._id },
      {
        $set: {
          status: 'error',
          isActive: false,
          finishedAt: new Date(),
          error: error instanceof Error ? error.message : 'Неизвестная ошибка',
        },
      }
    );
  } finally {
    clearInterval(heartbeat);

    // После завершения задачи сущность недоступна для обновления заданный интервал.
    await releaseLock({ key, jobId, cooldownMs: UPDATE_COOLDOWN_MS }).catch(handleAndLogError);

    console.log(`zp-worker: задача ${job.type}:${job.eventId} (${lane}) завершена`); // eslint-disable-line no-console
  }
}

/**
 * Возврат задач, прерванных предыдущим запуском воркера (running без исполнителя).
 */
async function recoverInterruptedJobs(): Promise<void> {
  const jobs = await UpdateJobModel.find(
    { status: 'running' },
    { _id: true, type: true, eventId: true, attempts: true }
  ).lean<TJob[]>();

  for (const job of jobs) {
    const canRetry = job.attempts < MAX_ATTEMPTS;

    await UpdateJobModel.updateOne(
      { _id: job._id },
      {
        $set: canRetry
          ? { status: 'pending', startedAt: null }
          : {
              status: 'error',
              isActive: false,
              finishedAt: new Date(),
              error: 'Задача прервана перезапуском воркера',
            },
      }
    );

    await forceReleaseLock(getLockKey(job.type, job.eventId));
  }
}

/**
 * Завершение задач, которые выполняются дольше допустимого времени.
 */
async function recoverStuckJobs(): Promise<void> {
  const stuckJobs = await UpdateJobModel.find(
    { status: 'running', startedAt: { $lt: new Date(Date.now() - STUCK_JOB_MS) } },
    { _id: true, type: true, eventId: true }
  ).lean<TJob[]>();

  for (const job of stuckJobs) {
    await UpdateJobModel.updateOne(
      { _id: job._id },
      {
        $set: {
          status: 'error',
          isActive: false,
          finishedAt: new Date(),
          error: 'Превышено допустимое время выполнения обновления',
        },
      }
    );

    await forceReleaseLock(getLockKey(job.type, job.eventId));
  }
}
