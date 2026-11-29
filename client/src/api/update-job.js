import { myAxios } from './axios';

// Интервал опроса состояния задачи обновления.
const POLL_INTERVAL_MS = 2000;

// Максимальное время ожидания завершения задачи (обновление результатов до 12 минут).
const POLL_TIMEOUT_MS = 25 * 60 * 1000;

/**
 * Состояние задачи обновления данных Эвента.
 */
export async function getUpdateJob(jobId) {
  try {
    const response = await myAxios({ url: `/api/race/updates/${jobId}`, method: 'get' });

    return response.data;
  } catch (error) {
    const message = error.response?.data?.message || error.message;
    throw new Error(message);
  }
}

/**
 * Ожидание завершения задачи обновления (опрос состояния).
 * @returns {Promise<Object>} Завершённая задача.
 */
export async function waitUpdateJob(jobId) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < POLL_TIMEOUT_MS) {
    const job = await getUpdateJob(jobId);

    if (job.status === 'done') {
      return job;
    }

    if (job.status === 'error') {
      throw new Error(job.error || 'Ошибка обновления данных');
    }

    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }

  throw new Error('Обновление не завершилось за отведённое время');
}
