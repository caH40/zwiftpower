import type { Request } from 'express';

import { logErrorToDB } from '../../logger/logger-db.js';
import { toSafeJson } from '../../errors/sanitize.js';

// types
import { TClientError } from '../../utils/deserialization/client-error.js';

/**
 * Тип ошибки в логе по виду события с клиента.
 */
const ERROR_TYPES: Record<TClientError['kind'], string> = {
  error: 'ClientError',
  unhandledrejection: 'ClientUnhandledRejection',
  resource: 'ClientResourceError',
  app_stuck: 'ClientAppStuck',
};

/**
 * Сохранение ошибки, присланной из браузера, в общий лог ошибок (коллекция logserrors).
 * @param payload данные ошибки с клиента
 * @param req запрос, которым ошибка пришла (из него берутся IP и User-Agent)
 */
export async function saveClientErrorService(
  payload: TClientError,
  req: Request
): Promise<void> {
  const {
    kind,
    message,
    stack,
    name,
    source,
    line,
    column,
    resourceUrl,
    pageUrl,
    bundle,
    language,
    screen,
    resources,
    storageBlocked,
    cookieEnabled,
    readyState,
  } = payload;

  await logErrorToDB({
    type: ERROR_TYPES[kind],
    message,
    stack,
    source: 'client',
    url: pageUrl,
    ip: req.ip,
    userAgent: req.headers['user-agent'],
    errorsDetails: toSafeJson({
      name,
      source,
      line,
      column,
      resourceUrl,
      bundle,
      language,
      screen,
      resources,
      storageBlocked,
      cookieEnabled,
      readyState,
    }),
  });
}
