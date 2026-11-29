import { UpdateLockModel } from '../../Model/UpdateLock.js';
import { TUpdateJobType } from '../../types/model.interface.js';

// Пауза между обновлениями одной сущности (отсчитывается от завершения задачи).
export const UPDATE_COOLDOWN_MS = 6 * 60 * 1000;

// Время, на которое блокировка выдаётся без продления.
const LOCK_TTL_MS: Record<TUpdateJobType, number> = {
  signed: 3 * 60 * 1000,
  results: 25 * 60 * 1000,
  rating: 25 * 60 * 1000,
};

/**
 * Ключ блокировки сущности, например results:5325771.
 */
export function getLockKey(type: TUpdateJobType, eventId: number): string {
  return `${type}:${eventId}`;
}

/**
 * Время блокировки по типу задачи.
 */
export function getLockTtlMs(type: TUpdateJobType): number {
  return LOCK_TTL_MS[type];
}

function isDuplicateKeyError(error: unknown): boolean {
  return Boolean(
    error && typeof error === 'object' && (error as { code?: number }).code === 11000
  );
}

/**
 * Захват блокировки сущности. Атомарная операция, поэтому подходит для
 * нескольких процессов (zp-server, zp-worker, zp-update).
 * @returns true, если блокировка получена этим процессом.
 */
export async function acquireLock({
  key,
  jobId,
  type,
}: {
  key: string;
  jobId: string;
  type: TUpdateJobType;
}): Promise<boolean> {
  const now = new Date();
  const lockedUntil = new Date(now.getTime() + getLockTtlMs(type));

  try {
    const lock = await UpdateLockModel.findOneAndUpdate(
      { key, lockedUntil: { $lt: now } },
      { $set: { lockedUntil, jobId } },
      { upsert: true, new: true }
    );

    return Boolean(lock);
  } catch (error) {
    // Существующая блокировка была активна, при upsert произошла попытка вставки.
    if (isDuplicateKeyError(error)) {
      return false;
    }
    throw error;
  }
}

/**
 * Продление блокировки на время выполнения задачи.
 */
export async function extendLock({
  key,
  jobId,
  type,
}: {
  key: string;
  jobId: string;
  type: TUpdateJobType;
}): Promise<void> {
  const lockedUntil = new Date(Date.now() + getLockTtlMs(type));

  await UpdateLockModel.updateOne({ key, jobId }, { $set: { lockedUntil } });
}

/**
 * Освобождение блокировки с паузой между обновлениями.
 */
export async function releaseLock({
  key,
  jobId,
  cooldownMs = UPDATE_COOLDOWN_MS,
}: {
  key: string;
  jobId: string;
  cooldownMs?: number;
}): Promise<void> {
  await UpdateLockModel.updateOne(
    { key, jobId },
    { $set: { lockedUntil: new Date(Date.now() + cooldownMs) } }
  );
}

/**
 * Досрочное снятие блокировки (например, при восстановлении зависшей задачи).
 */
export async function forceReleaseLock(key: string): Promise<void> {
  await UpdateLockModel.updateOne({ key }, { $set: { lockedUntil: new Date() } });
}

/**
 * Дата, до которой сущность заблокирована от обновления.
 */
export async function getLockedUntil(key: string): Promise<Date | null> {
  const lock = await UpdateLockModel.findOne(
    { key },
    { lockedUntil: true, _id: false }
  ).lean<{ lockedUntil: Date }>();

  return lock?.lockedUntil ?? null;
}

/**
 * Проверка, что сущность сейчас обновляется или находится на паузе.
 * Используется в планировщике (zp-update), чтобы не дублировать ручные задачи.
 */
export async function isEntityLocked({
  type,
  eventId,
}: {
  type: TUpdateJobType;
  eventId: number;
}): Promise<boolean> {
  const lockedUntil = await getLockedUntil(getLockKey(type, eventId));

  return Boolean(lockedUntil && lockedUntil.getTime() > Date.now());
}

// Ключ и время жизни отметки о работе воркера.
const WORKER_HEARTBEAT_KEY = 'worker';
const WORKER_HEARTBEAT_TTL_MS = 60 * 1000;

/**
 * Отметка о том, что воркер жив (вызывается самим воркером по таймеру).
 */
export async function setWorkerHeartbeat(): Promise<void> {
  await UpdateLockModel.updateOne(
    { key: WORKER_HEARTBEAT_KEY },
    { $set: { lockedUntil: new Date(Date.now() + WORKER_HEARTBEAT_TTL_MS) } },
    { upsert: true }
  );
}

/**
 * Проверка, что воркер запущен и обрабатывает очередь.
 */
export async function isWorkerOnline(): Promise<boolean> {
  const lockedUntil = await getLockedUntil(WORKER_HEARTBEAT_KEY);

  return Boolean(lockedUntil && lockedUntil.getTime() > Date.now());
}
