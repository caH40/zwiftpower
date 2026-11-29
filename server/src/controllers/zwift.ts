import { Request, Response } from 'express';
import { AxiosError } from 'axios';

import { postZwiftEventService } from '../service/zwift/create.js';
import { checkModeratorClub } from '../service/moderator-club.js';
import { getZwiftEventResultsService } from '../service/zwift/download.js';
import {
  getEventZwiftForEditService,
  getEventZwiftService,
  getEventsForTemplateService,
  putEventZwiftService,
} from '../service/zwift/events.js';
import { getZwiftRiderService } from '../service/zwift/rider.js';
import { handleAndLogError, handleErrorInController } from '../errors/error.js';

//types
import { PostZwiftEvent, PutEvent } from '../types/http.interface.js';
import { ZwiftIdZSchema } from '../utils/deserialization/zwiftid.js';

/**
 * Получение данных Эвента для последующего редактирование параметров Эвента, просмотра параметров Эвента, или добавления в БД.
 */
export async function getEventZwift(req: Request, res: Response) {
  try {
    const { eventId, userId, organizerId } = req.params;

    // Преобразование параметра в логическое значение. Если есть organizerId, значит для модерации.
    const forViewBoolean = organizerId === 'undefined';

    const event = await getEventZwiftService({
      eventId: +eventId,
      ...(!forViewBoolean && { organizerId }),
    });

    // Проверка является ли userId модератором клуба в котором создается данный Эвент
    await checkModeratorClub({
      userId,
      clubId: event.microserviceExternalResourceId,
      forView: forViewBoolean,
    });

    res.status(200).json(event);
  } catch (error) {
    handleAndLogError(error);
    if (error instanceof AxiosError) {
      if (error.response) {
        res.status(400).json(error.response.data);
      }
    } else if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    }
  }
}

/**
 * Получение данных Эвента для последующего редактирование параметров Эвента.
 */
export async function getEventZwiftForEdit(req: Request, res: Response) {
  try {
    const { eventId, userId } = req.params;

    const event = await getEventZwiftForEditService({
      eventId: +eventId,
    });

    // Проверка является ли userId модератором клуба в котором создается данный Эвент
    await checkModeratorClub({
      userId,
      clubId: event.microserviceExternalResourceId,
    });

    res.status(200).json(event);
  } catch (error) {
    handleAndLogError(error);
    if (error instanceof AxiosError) {
      if (error.response) {
        res.status(400).json(error.response.data);
      }
    } else if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    }
  }
}

/**
 * Получение заездов клуба для выбора одного из них в качестве шаблона при создании нового Эвента.
 */
export async function getEventsForTemplate(req: Request, res: Response) {
  try {
    const { userId } = req.params;
    const { clubId } = req.query;

    if (!clubId || typeof clubId !== 'string') {
      throw new Error('Нет clubId!');
    }

    // Проверка, что пользователь является модератором клуба.
    await checkModeratorClub({ userId, clubId });

    const events = await getEventsForTemplateService({ clubId });

    res.status(200).json(events);
  } catch (error) {
    handleErrorInController(res, error);
  }
}

/**
 * Контроллер для внесения изменений (обновление) данных заезда на сервере Zwift в Эвенте
 */
export async function putEventZwift(req: Request, res: Response) {
  try {
    const { userId } = req.params;
    const event: PutEvent = req.body.event;

    // Проверка является ли userId модератором клуба в котором создается данный Эвент
    await checkModeratorClub({
      userId,
      clubId: event.eventData.microserviceExternalResourceId,
    });

    // Сервис добавления Эвента в БД.
    const eventChanged = await putEventZwiftService(event, userId);

    res.status(200).json(eventChanged);
  } catch (error) {
    handleErrorInController(res, error);
  }
}

export async function getZwiftRider(req: Request, res: Response) {
  try {
    const result = ZwiftIdZSchema.safeParse(req.params.zwiftId);

    if (!result.success) {
      return res.status(400).json({ message: result.error.format()._errors.join(', ') });
    }

    const rider = await getZwiftRiderService(result.data);
    res.status(200).json(rider);
  } catch (error) {
    handleAndLogError(error);
    if (error instanceof AxiosError) {
      if (error.response) {
        res.status(400).json(error.response.data);
      }
    } else if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    }
  }
}

/**
 * Получение результатов Эвента для скачивания
 */
export async function getZwiftEventResults(req: Request, res: Response) {
  try {
    const { authorization } = req.headers;
    const { eventId } = req.params;
    const { results } = await getZwiftEventResultsService(eventId, authorization);

    res.send(results);
  } catch (error) {
    handleAndLogError(error);
    if (error instanceof AxiosError) {
      if (error.response) {
        res.status(400).json(error.response.data);
      }
    } else if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    }
  }
}

/**
 * Создание нового Эвента в Звифте
 */
export async function postZwiftEvent(req: Request, res: Response) {
  try {
    const { userId } = req.params;
    const event: PostZwiftEvent = req.body.event;

    // Id клуба в котором создается Эвент.
    const clubId = event.eventData.microserviceExternalResourceId;

    // Проверка является ли userId модератором клуба в котором создается данный Эвент
    await checkModeratorClub({ userId, clubId });

    const response = await postZwiftEventService({ event });

    res.status(201).json(response);
  } catch (error) {
    handleErrorInController(res, error);
  }
}
