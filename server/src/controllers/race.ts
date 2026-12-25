import { Request, Response } from 'express';

import { deleteEventAndResultsService } from '../service/race/events-delete.js';
import { postEventService } from '../service/race/event_post/events-post.js';
import { getEventAndSignedRidersService } from '../service/race/eventAndSignedRiders/eventAndSignedRiders.js';
import {
  getEventsForSeriesService,
  getEventsService,
} from '../service/race/events_list/events.js';
import { getResultsService } from '../service/race/results.js';
import { getResultsPowerCurveService } from '../service/race/results-power-curve.js';
import { handleAndLogError, handleErrorInController } from '../errors/error.js';
import { checkModeratorClub } from '../service/moderator-club.js';
import { getRequestedOrganizerId } from '../service/organizer/access.js';
import { eventParamsDto } from '../dto/eventParams.dto.js';
import { getNextWeekRacesService } from '../service/race/events_list/next-week.js';
import { SeriesOrganizerController } from './SeriesOrganizer.js';
import { enqueueUpdate, getUpdateJob, TEnqueueUpdateResult } from '../service/jobs/queue.js';
import { RacePointsService } from '../service/RacePoints/RacePointsService.js';

// types
import { GetEvents, PostEvent } from '../types/http.interface.js';

/**
 * Получение Event (описание) и зарегистрировавшихся райдеров
 */
export async function getEvent(req: Request, res: Response) {
  try {
    const { eventId } = req.params;
    const event = await getEventAndSignedRidersService(eventId);

    res.status(200).json({ event });
  } catch (error) {
    handleAndLogError(error);
    if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    }
  }
}
// получение данных заезда (started=false для расписания, started:true для результатов)
export async function getEvents(req: Request, res: Response) {
  try {
    const query: GetEvents = req.query;
    const events = await getEventsService(query);
    res.status(200).json(events);
  } catch (error) {
    handleAndLogError(error);
    if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    }
  }
}

/**
 * Создание(сохранение) нового Эвента в БД
 */
export async function postEvent(req: Request, res: Response) {
  try {
    const { userId } = req.params;
    const event: PostEvent = req.body.event;

    // подготовка данных для сервиса
    const eventAfterDto = eventParamsDto(event);

    // Проверка является ли userId модератором клуба в котором создается данный Эвент
    await checkModeratorClub({ userId, clubId: eventAfterDto.microserviceExternalResourceId });

    const eventSaved = await postEventService(eventAfterDto, userId);
    res.status(201).json(eventSaved);
  } catch (error) {
    handleAndLogError(error);
    if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    }
  }
}
/**
 * Ответ клиенту на постановку обновления в очередь.
 */
function sendUpdateQueued(res: Response, result: TEnqueueUpdateResult) {
  if (result.state === 'created') {
    return res.status(202).json({ message: result.message, jobId: result.jobId });
  }

  if (result.state === 'active') {
    return res.status(409).json({ message: result.message, jobId: result.jobId });
  }

  if (result.state === 'offline') {
    return res.status(503).json({ message: result.message });
  }

  const minutes = Math.max(1, Math.ceil(result.retryAfter / 60));

  return res.status(429).json({
    message: `${result.message}: через ${minutes} мин`,
    retryAfter: result.retryAfter,
  });
}

/**
 * Обновление данных Эвента и зарегистрированных райдеров в БД после запроса Модератора.
 * Тяжёлое обновление выполняется в zp-worker, контроллер только ставит задачу в очередь.
 */
export async function putEvent(req: Request, res: Response) {
  try {
    const { userId } = req.params;
    const eventId: number = req.body.eventId;

    if (!eventId) {
      throw new Error('Нет eventId!');
    }

    const result = await enqueueUpdate({ type: 'signed', eventId, requestedBy: userId });

    return sendUpdateQueued(res, result);
  } catch (error) {
    handleAndLogError(error);

    const message = error instanceof Error ? error.message : 'Неизвестная ошибка';
    return res.status(400).json({ message });
  }
}

/**
 * Удаления Эвента и зарегистрированных райдеров, результатов райдеров в БД
 */
export async function deleteEvent(req: Request, res: Response) {
  try {
    const { userId } = req.params;
    const eventId: number = req.body.eventId;

    const eventDeleted = await deleteEventAndResultsService(eventId, userId);
    res.status(200).json(eventDeleted);
  } catch (error) {
    handleAndLogError(error);
    if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    }
  }
}

/**
 * Обновление результатов Эвента.
 * Тяжёлое обновление выполняется в zp-worker, контроллер только ставит задачу в очередь.
 */
export async function putResults(req: Request, res: Response) {
  try {
    const { userId } = req.params;
    const eventId: number = req.body.eventId;

    if (!eventId) {
      throw new Error('Нет eventId!');
    }

    const result = await enqueueUpdate({ type: 'results', eventId, requestedBy: userId });

    return sendUpdateQueued(res, result);
  } catch (error) {
    handleAndLogError(error);

    const message = error instanceof Error ? error.message : 'Неизвестная ошибка';
    return res.status(400).json({ message });
  }
}

/**
 * Состояние задачи обновления данных Эвента (для опроса с клиента).
 */
export async function getUpdateJobStatus(req: Request, res: Response) {
  try {
    const { jobId } = req.params;

    if (!jobId) {
      throw new Error('Нет jobId!');
    }

    const job = await getUpdateJob(jobId);

    if (!job) {
      return res.status(404).json({ message: 'Задача обновления не найдена' });
    }

    return res.status(200).json(job);
  } catch (error) {
    handleAndLogError(error);

    const message = error instanceof Error ? error.message : 'Неизвестная ошибка';
    return res.status(400).json({ message });
  }
}

/**
 * Удаления Эвента и зарегистрированных райдеров, результатов райдеров в БД
 */
export async function deleteEventAndResults(req: Request, res: Response) {
  try {
    const { userId } = req.params;
    const eventId: number = req.body.eventId;

    const eventDeleted = await deleteEventAndResultsService(eventId, userId);
    res.status(200).json(eventDeleted);
  } catch (error) {
    handleAndLogError(error);
    if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    }
  }
}

/**
 * Получение Эвента и результатов райдеров в Эвенте из БД.
 * Результаты пагинируются по 50 на страницу при передаче номера страницы `page`;
 * результаты сошедших райдеров (вкладка «Сход») отдаются в том же ответе целиком.
 */
export async function getResults(req: Request, res: Response) {
  try {
    const { eventId } = req.params;
    const { page, category, docsOnPage } = req.query as {
      page?: string;
      category?: string;
      docsOnPage?: string;
    };
    const pageNumber = page && Number(page) > 0 ? Math.trunc(Number(page)) : undefined;
    const categoryFilter =
      typeof category === 'string' && category.trim() ? category.trim() : undefined;
    const parsedDocsOnPage = Number(docsOnPage);
    const docsOnPageNumber =
      Number.isFinite(parsedDocsOnPage) && parsedDocsOnPage > 0
        ? Math.trunc(parsedDocsOnPage)
        : undefined;

    const eventResults = await getResultsService(+eventId, {
      page: pageNumber,
      category: categoryFilter,
      docsOnPage: docsOnPageNumber,
    });
    res.status(200).json(eventResults);
  } catch (error) {
    handleAndLogError(error);
    if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    }
  }
}

/**
 * Получение полной кривой мощности заезда по FIT-файлам выбранных райдеров.
 */
export async function getResultsPowerCurve(req: Request, res: Response) {
  try {
    const eventId = Number(req.params.eventId);
    const rawProfileIds = req.query.profileIds;
    const profileIdsString = Array.isArray(rawProfileIds)
      ? rawProfileIds.join(',')
      : String(rawProfileIds ?? '');
    const profileIds = [
      ...new Set(
        profileIdsString
          .split(',')
          .map((value) => Number(value.trim()))
          .filter((value) => Number.isInteger(value) && value > 0)
      ),
    ];

    if (!Number.isInteger(eventId) || eventId <= 0) {
      return res.status(400).json({ message: 'Некорректный идентификатор заезда.' });
    }

    if (!profileIds.length) {
      return res.status(400).json({ message: 'Не переданы идентификаторы райдеров.' });
    }

    if (profileIds.length > 50) {
      return res
        .status(400)
        .json({ message: 'Для сравнения можно выбрать не более 50 райдеров.' });
    }

    const data = await getResultsPowerCurveService(eventId, profileIds);

    return res.status(200).json({
      data,
      message: data.length
        ? 'Получена полная кривая мощности из FIT-файлов.'
        : 'Данные FIT-файлов для выбранных райдеров не найдены.',
    });
  } catch (error) {
    handleAndLogError(error);
    if (error instanceof Error) {
      return res.status(400).json({ message: error.message });
    }
    return res.status(400).json({ message: 'Не удалось получить полную кривую мощности.' });
  }
}

/**
 * Ручной пересчёт рейтинговых очков ZPRU в результатах заезда.
 */
export async function putRacePoints(req: Request, res: Response) {
  try {
    const { eventId } = req.body as { eventId?: string };

    if (!eventId) {
      return res.status(400).json({ message: 'Не передан eventId заезда' });
    }

    const racePoints = new RacePointsService();
    await racePoints.recalculatePoints(eventId);

    res.status(200).json({ message: 'Очки ZPRU пересчитаны' });
  } catch (error) {
    handleAndLogError(error);
    if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    }
  }
}

/**
 * Контроллер получения данных Эвентов с параметрами в расписании для рассылки информационного письма пользователям сайта.
 */
export async function getNextWeekRaces(req: Request, res: Response) {
  try {
    // Вызов сервиса.
    const response = await getNextWeekRacesService();

    // Возврат успешного ответа.
    return res.status(200).json(response);
  } catch (error) {
    handleErrorInController(res, error);
  }
}

/**
 * Контроллер получения всех эвентов Организатора для добавления в серию заездов.
 */
export async function getEventsForSeries(req: Request, res: Response) {
  try {
    const { userId } = req.params;

    // Проверка, что запрос происходит от Организатора.
    const seriesController = new SeriesOrganizerController();
    const organizerId = await seriesController.checkOrganizer(
      userId,
      getRequestedOrganizerId(req)
    );

    // Вызов сервиса.
    const response = await getEventsForSeriesService({ organizerId });

    // Возврат успешного ответа.
    return res.status(200).json(response);
  } catch (error) {
    handleErrorInController(res, error);
  }
}
