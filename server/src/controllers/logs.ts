import { Request, Response } from 'express';

import {
  deleteLogErrorService,
  getLogErrorService,
  getLogsErrorsService,
} from '../service/logs_service/errors.js';
import { handleAndLogError } from '../errors/error.js';

// types
import { GetLogsAdmins } from '../types/http.interface.js';
import { LogsErrorFetch } from '../common/types/logs.interface.js';
import { LogsErrorSchema } from '../types/model.interface.js';
import {
  deleteLogAdminService,
  getLogAdminService,
} from '../service/logs_service/admins.js';
import { ClientErrorZSchema } from '../utils/deserialization/client-error.js';
import { saveClientErrorService } from '../service/logs_service/client-errors.js';

/**
 * Запрос логов ошибок на сервере
 */
export async function getLogsErrors(req: Request, res: Response) {
  try {
    const query: GetLogsAdmins = req.query;

    const logs: LogsErrorFetch = await getLogsErrorsService(query);

    return res.status(200).json(logs);
  } catch (error) {
    handleAndLogError(error);
    if (error instanceof Error) {
      res.status(401).json({ message: error.message });
    }
  }
}
/**
 * Запрос лога конкретной ошибки на сервере
 */
export async function getLogError(req: Request, res: Response) {
  try {
    const { id } = req.query;

    if (typeof id !== 'string') {
      throw new Error('Необходим id запрашиваемой ошибки');
    }

    const logError: LogsErrorSchema | null = await getLogErrorService(id);

    return res.status(200).json(logError);
  } catch (error) {
    handleAndLogError(error);
    if (error instanceof Error) {
      res.status(401).json({ message: error.message });
    }
  }
}
/**
 * Удаление логов ошибок
 */
export async function deleteLogError(req: Request, res: Response) {
  try {
    const ids = req.body;
    const response = await deleteLogErrorService(ids);
    return res.status(200).json(response);
  } catch (error) {
    handleAndLogError(error);
    if (error instanceof Error) {
      res.status(401).json({ message: error.message });
    }
  }
}
/**
 * Приём ошибки, присланной из браузера (window.onerror, unhandledrejection,
 * незагруженный скрипт, зависшая загрузка приложения) и запись в общий лог ошибок.
 */
export async function postClientErrorLog(req: Request, res: Response) {
  try {
    const result = ClientErrorZSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        message: 'Ошибка валидации',
        errors: result.error.flatten().fieldErrors,
      });
    }

    await saveClientErrorService(result.data, req);

    return res.status(204).end();
  } catch (error) {
    handleAndLogError(error, { source: 'client' });
    return res.status(500).json({ message: 'Внутренняя ошибка сервера' });
  }
}
/**
 * Удаление логов админов
 */
export async function deleteLogAdmin(req: Request, res: Response) {
  try {
    const ids = req.body;
    const response = await deleteLogAdminService(ids);
    return res.status(200).json(response);
  } catch (error) {
    handleAndLogError(error);
    if (error instanceof Error) {
      res.status(401).json({ message: error.message });
    }
  }
}

/**
 * Запрос лога конкретного действия по _id.
 */
export async function getLogAdmin(req: Request, res: Response) {
  try {
    const { id } = req.query;

    if (typeof id !== 'string') {
      throw new Error('Необходим id запрашиваемого лога');
    }

    const log = await getLogAdminService(id);

    return res.status(200).json(log);
  } catch (error) {
    handleAndLogError(error);
    if (error instanceof Error) {
      res.status(401).json({ message: error.message });
    }
  }
}
