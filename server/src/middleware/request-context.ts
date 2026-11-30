import crypto from 'node:crypto';
import { NextFunction, Request, Response } from 'express';

import { requestContextStorage } from '../errors/request-context.js';

/**
 * Назначение запросу идентификатора и контекста выполнения (AsyncLocalStorage).
 * Идентификатор возвращается клиенту в заголовке X-Request-Id — по нему
 * ошибку из логов легко сопоставить с обращением пользователя.
 */
export function requestContextMiddleware(req: Request, res: Response, next: NextFunction): void {
  const requestId = crypto.randomUUID();
  const startedAt = Date.now();

  res.setHeader('X-Request-Id', requestId);

  requestContextStorage.run({ requestId, req, startedAt }, () => next());
}
