import { AxiosError } from 'axios';

import { maskSensitive, toSafeJson } from './sanitize.js';

// types
import { LogsErrorSchema } from '../types/model.interface.js';

/**
 * Разобранные данные ошибки для записи в лог.
 * Контекст HTTP-запроса добавляется отдельно (handleAndLogError).
 */
export type TErrorParsed = Omit<LogsErrorSchema, 'timestamp'>;

/**
 * Код ошибки: Node (errno), MongoDB (code), Axios (code).
 */
function getErrorCode(error: Error): string | undefined {
  const { code, errno } = error as Error & { code?: unknown; errno?: unknown };

  if (code !== undefined && code !== null) {
    return String(code);
  }

  if (errno !== undefined && errno !== null) {
    return String(errno);
  }

  return undefined;
}

/**
 * Детали ошибки: ошибки валидации Mongoose, ключи дубликата, вложенные ошибки AggregateError.
 */
function getErrorDetails(error: Error): string | undefined {
  const errorWithDetails = error as Error & {
    errors?: unknown;
    keyPattern?: unknown;
    keyValue?: unknown;
  };

  if (errorWithDetails.keyPattern || errorWithDetails.keyValue) {
    return toSafeJson({
      keyPattern: errorWithDetails.keyPattern,
      keyValue: errorWithDetails.keyValue,
    });
  }

  if (errorWithDetails.errors) {
    if (Array.isArray(errorWithDetails.errors)) {
      return toSafeJson(errorWithDetails.errors.map((item) => String(item)));
    }

    if (error instanceof AggregateError) {
      return toSafeJson(error.errors.map((item) => String(item)));
    }

    return toSafeJson(errorWithDetails.errors);
  }

  if (error instanceof AggregateError) {
    return toSafeJson(error.errors.map((item) => String(item)));
  }

  return undefined;
}

/**
 * Безопасная копия конфигурации Axios: заголовки скрываются, тело запроса
 * (сериализованный JSON) разбирается и очищается от чувствительных полей.
 */
function maskAxiosConfig(config: unknown): unknown {
  if (!config || typeof config !== 'object') {
    return maskSensitive(config);
  }

  const { data, ...rest } = config as { data?: unknown };

  let safeData = data;

  if (typeof data === 'string') {
    try {
      safeData = maskSensitive(JSON.parse(data));
    } catch {
      safeData = maskSensitive(data);
    }
  } else {
    safeData = maskSensitive(data);
  }

  return { ...(maskSensitive(rest) as object), data: safeData };
}

/**
 * Обработка получаемого error и возврат в нужном формате.
 */
export const parseError = (error: unknown): TErrorParsed => {
  // Ошибка не типа Error.
  if (!(error instanceof Error)) {
    return {
      type: typeof error,
      message: 'Сгенерированная ошибка не типа Error',
      errorsDetails: toSafeJson(error),
    };
  }

  const base: TErrorParsed = {
    type: error.name || 'Error',
    message: error.message || 'Нет описания ошибки',
    stack: error.stack,
    errorCode: getErrorCode(error),
    cause: error.cause ? toSafeJson(error.cause) : undefined,
    errorsDetails: getErrorDetails(error),
  };

  // Дубликат уникального ключа в MongoDB.
  if (base.errorCode === '11000') {
    base.type = 'MongoDuplicateKeyError';
  }

  // Ошибки валидации Mongoose.
  if (error.name === 'ValidationError') {
    base.type = 'MongoValidationError';
  }

  // Ошибки Axios.
  if (error instanceof AxiosError) {
    const requestData = error.config
      ? `${(error.config.method || 'unknown').toUpperCase()} ${error.config.baseURL || ''}${
          error.config.url || ''
        }`
      : undefined;

    if (error.response) {
      return {
        ...base,
        requestData,
        responseData: toSafeJson(error.response.data),
        statusCode: error.response.status,
        config: maskAxiosConfig(error.config),
      };
    }

    if (error.request) {
      // Запрос был сделан, но ответ не получен (таймаут, сеть).
      return {
        ...base,
        type: 'AxiosError (нет ответа)',
        requestData,
        config: maskAxiosConfig(error.config),
      };
    }

    // Ошибка при настройке запроса.
    return {
      ...base,
      type: 'AxiosError (ошибка настройки запроса)',
      requestData,
      config: maskAxiosConfig(error.config),
    };
  }

  return base;
};
