import { Response } from 'express';
import { AxiosError } from 'axios';

import { nodeEnvType } from '../config/environment.js';
import { logError } from '../logger/logger.js';
import { ignoreError } from './ignore.js';
import { parseError } from './parse.js';
import { logErrorToDB } from '../logger/logger-db.js';
import { addInvalidZwiftId } from '../service/zwift/invalid_zwift_id/add.js';
import { buildRequestSnapshot } from './request-context.js';

// types
import { LogsErrorSchema } from '../types/model.interface.js';

/**
 * Функция выбирает способ и необходимость логирования ошибок.
 * В лог попадают данные запроса (метод, путь, шаблон маршрута, параметры, тело, пользователь),
 * код ответа, длительность обработки и расширенные данные самой ошибки.
 * @param error ошибка
 * @param extra дополнительные данные (например, код ответа или источник для фоновых задач)
 */
export const handleAndLogError = (
  error: unknown,
  extra?: Partial<LogsErrorSchema>
): void => {
  try {
    // выход, если ошибка из списка игнорируемых
    if (ignoreError(error)) {
      return;
    }

    const errorParsed = parseError(error);
    const requestSnapshot = buildRequestSnapshot();

    const payload: Omit<LogsErrorSchema, 'timestamp'> = {
      ...errorParsed,
      source: 'background',
      ...requestSnapshot,
      ...extra,
    };

    if (nodeEnvType === 'development') {
      // если разработка, то выводить ошибку в консоль с контекстом запроса
      console.error('[error]', payload); // eslint-disable-line
    } else {
      // логирование ошибки в БД
      logErrorToDB(payload);
    }
  } catch (error) {
    // при ошибке выполнения текущего модуля сохранять в файл
    const errorParsed = parseError(error);
    logError(errorParsed);
    console.error('[error]', errorParsed); // eslint-disable-line
  }
};

/**
 * Обработчик ошибки из ZwiftAPI если она Profile not found.
 * Обработчик для функции getRequest запросов на ZwiftAPI.
 */
export const handleInvalidZwiftIdError = async (error: unknown): Promise<void> => {
  try {
    if (!(error instanceof AxiosError)) {
      return;
    }

    const responseKey: string | undefined = error.response?.data?.key;

    if (responseKey && responseKey.includes('Profile not found')) {
      const match = responseKey.match(/\d+$/);
      const zwiftId = match ? Number(match[0]) : NaN;

      if (!isNaN(zwiftId)) {
        await addInvalidZwiftId(zwiftId);
      }
    }
  } catch (error) {
    // при ошибке выполнения текущего модуля сохранять в файл.
    const errorParsed = parseError(error);
    logError(errorParsed);
    console.error('[error]', errorParsed); // eslint-disable-line
  }
};

/**
 * Код ответа и сообщение, которые получает клиент при ошибке.
 */
function getErrorResponse(error: unknown): { status: number; message: string } {
  if (error instanceof AxiosError) {
    // Ошибки от Axios (например, 401 или 400).
    if (error.response) {
      return {
        status: error.response.status || 400,
        message:
          error.response.data?.message ||
          error.response.data?.key ||
          'Ошибка при запросе к стороннему API',
      };
    }

    return { status: 500, message: 'Ошибка сети или сервера Axios' };
  }

  if (error instanceof Error) {
    // Обычные ошибки.
    return { status: 400, message: error.message };
  }

  // Непредвиденные ошибки.
  return { status: 500, message: 'Произошла неизвестная ошибка' };
}

/**
 * Функция для централизованной обработки ошибок в контроллерах.
 */
export function handleErrorInController(res: Response, error: unknown) {
  const { status, message } = getErrorResponse(error);

  // Логируем ошибку с помощью внешнего обработчика, с кодом ответа клиенту.
  handleAndLogError(error, { statusCode: status });

  return res.status(status).json({ message });
}
