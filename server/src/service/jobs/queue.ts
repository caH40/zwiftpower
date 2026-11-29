import { Types } from 'mongoose';

import { UpdateJobModel } from '../../Model/UpdateJob.js';
import { TUpdateJobType } from '../../types/model.interface.js';
import { getLockKey, getLockedUntil, isWorkerOnline } from './lock.js';

/**
 * Результат постановки задачи обновления в очередь.
 */
export type TEnqueueUpdateResult =
  | { state: 'created'; jobId: string; message: string }
  | { state: 'active'; jobId: string; message: string }
  | { state: 'cooldown'; retryAfter: number; message: string }
  | { state: 'offline'; message: string };

/**
 * Сообщение о запуске задачи по её типу.
 */
function getStartedMessage(type: TUpdateJobType): string {
  if (type === 'signed') {
    return 'Обновление запущено, это займёт около 10 секунд';
  }

  return 'Обновление запущено, это может занять до 12 минут';
}

/**
 * Постановка задачи обновления в очередь (выполняется в zp-worker).
 * Повторная задача по той же сущности не создаётся: если обновление идёт,
 * возвращается активная задача, если недавно завершилось — пауза до конца cooldown.
 */
export async function enqueueUpdate({
  type,
  eventId,
  requestedBy,
}: {
  type: TUpdateJobType;
  eventId: number;
  requestedBy?: string;
}): Promise<TEnqueueUpdateResult> {
  // Обработчик очереди не запущен — задача осталась бы висеть в ожидании.
  if (!(await isWorkerOnline())) {
    return {
      state: 'offline',
      message: 'Сервис обновлений временно недоступен, попробуйте позже',
    };
  }

  // Уже есть активная задача по этой сущности.
  const activeJob = await UpdateJobModel.findOne(
    { type, eventId, isActive: true },
    { _id: true }
  ).lean<{ _id: Types.ObjectId }>();

  if (activeJob) {
    return {
      state: 'active',
      jobId: String(activeJob._id),
      message: 'Обновление уже выполняется',
    };
  }

  // Недавно завершилось обновление — действует пауза.
  const lockedUntil = await getLockedUntil(getLockKey(type, eventId));

  if (lockedUntil && lockedUntil.getTime() > Date.now()) {
    const retryAfter = Math.ceil((lockedUntil.getTime() - Date.now()) / 1000);

    return {
      state: 'cooldown',
      retryAfter,
      message: `Обновление выполняется или было недавно. Повторите позже`,
    };
  }

  try {
    const job = await UpdateJobModel.create({
      type,
      eventId,
      requestedBy,
      status: 'pending',
      isActive: true,
      priority: type === 'rating' ? -1 : 0,
    });

    return {
      state: 'created',
      jobId: String(job._id),
      message: getStartedMessage(type),
    };
  } catch (error) {
    // Задачу успел создать параллельный запрос.
    if (error && typeof error === 'object' && (error as { code?: number }).code === 11000) {
      const job = await UpdateJobModel.findOne(
        { type, eventId, isActive: true },
        { _id: true }
      ).lean<{ _id: Types.ObjectId }>();

      return {
        state: 'active',
        jobId: job ? String(job._id) : '',
        message: 'Обновление уже выполняется',
      };
    }

    throw error;
  }
}

/**
 * Состояние задачи обновления для клиента.
 */
export async function getUpdateJob(jobId: string) {
  const job = await UpdateJobModel.findOne(
    { _id: jobId },
    {
      _id: true,
      type: true,
      eventId: true,
      status: true,
      message: true,
      error: true,
      attempts: true,
      startedAt: true,
      finishedAt: true,
      createdAt: true,
    }
  ).lean<{
    _id: Types.ObjectId;
    type: TUpdateJobType;
    eventId: number;
    status: string;
    message?: string;
    error?: string;
    attempts: number;
    startedAt?: Date;
    finishedAt?: Date;
    createdAt: Date;
  }>();

  if (!job) {
    return null;
  }

  return {
    jobId: String(job._id),
    type: job.type,
    eventId: job.eventId,
    status: job.status,
    message: job.message,
    error: job.error,
    attempts: job.attempts,
    startedAt: job.startedAt,
    finishedAt: job.finishedAt,
    createdAt: job.createdAt,
  };
}
