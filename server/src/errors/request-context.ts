import { AsyncLocalStorage } from 'node:async_hooks';
import type { Request } from 'express';

import { toSafeJson } from './sanitize.js';

// types
import { LogsErrorSchema } from '../types/model.interface.js';

/**
 * Контекст выполнения HTTP-запроса.
 * Хранится в AsyncLocalStorage, поэтому доступен и внутри сервисов,
 * которым Request не передаётся.
 */
export type TRequestContext = {
  requestId: string;
  req: Request;
  startedAt: number;
};

export const requestContextStorage = new AsyncLocalStorage<TRequestContext>();

/**
 * Текущий контекст запроса (undefined вне обработки HTTP-запроса).
 */
export function getRequestContext(): TRequestContext | undefined {
  return requestContextStorage.getStore();
}

/**
 * Данные запроса для лога ошибки: маршрут, параметры, тело, пользователь и т.д.
 * Чувствительные поля скрываются, длинные значения обрезаются.
 */
export function buildRequestSnapshot(): Partial<LogsErrorSchema> | undefined {
  const context = getRequestContext();

  if (!context) {
    return undefined;
  }

  const { req, requestId, startedAt } = context;

  const route = req.route?.path ? `${req.baseUrl || ''}${req.route.path}` : req.baseUrl || undefined;

  return {
    requestId,
    source: 'http',
    method: req.method,
    url: req.originalUrl,
    route,
    params: toSafeJson(req.params),
    query: toSafeJson(req.query),
    body: toSafeJson(req.body),
    userId: req.params?.userId || req.user?.id,
    ip: req.ip,
    userAgent: req.headers['user-agent'],
    contentType: req.headers['content-type'],
    durationMs: Date.now() - startedAt,
  };
}
