import { Request, Response } from 'express';

import { handleAndLogError } from '../errors/error.js';
import { isValidNotifications } from './profile.js';
import {
  createNotificationLetterService,
  getNotificationRecipientsService,
  postEventsPreviewService,
  postNotificationService,
} from '../service/notifications/notofocations.js';
import {
  getUnsubscribeInfo,
  UnsubscribeTokenError,
  updateUnsubscribeInfo,
} from '../service/notifications/unsubscribe.js';
import { saveNotificationImageService } from '../service/notifications/notification-images.js';
import { TQueryParamsNotifications } from '../types/http.interface.js';
import { TEventForMailingPreviewDto } from '../types/dto.interface.js';
import { ObjectIdStrZSchema } from '../utils/deserialization/objectId.js';
import { UnsubscribeNotificationsZSchema } from '../utils/deserialization/notifications.js';

/**
 * Контроллер отправки письма-оповещения пользователям сайта.
 */
export async function postNotification(req: Request, res: Response) {
  try {
    const { text, notificationsTypes, subject, title, excludedUserIds } = req.body;

    if (!isValidNotifications(notificationsTypes, true)) {
      throw new Error(`Некорректные данные notificationsTypes`);
    }

    if (!title) {
      throw new Error('Нет заголовка для письма!');
    }

    if (!subject) {
      throw new Error('Нет темы для письма!');
    }

    if (!text) {
      throw new Error('Нет текстового сообщения!');
    }

    // Проверка id пользователей, исключаемых из рассылки.
    const validExcludedUserIds: string[] = Array.isArray(excludedUserIds)
      ? excludedUserIds.filter(
          (userId) => typeof userId === 'string' && ObjectIdStrZSchema.safeParse(userId).success
        )
      : [];

    const response = await postNotificationService({
      text,
      notificationsTypes,
      subject,
      title,
      excludedUserIds: validExcludedUserIds,
    });

    return res.status(200).json(response);
  } catch (error) {
    handleAndLogError(error);
    const message = error instanceof Error ? error.message : 'Неизвестная ошибка';
    return res.status(400).json({ message });
  }
}

/**
 * Контроллер получения списка пользователей, которым будет отправлено письмо-оповещение.
 */
export async function postNotificationRecipients(req: Request, res: Response) {
  try {
    const { notificationsTypes } = req.body;

    if (!isValidNotifications(notificationsTypes, true)) {
      throw new Error(`Некорректные данные notificationsTypes`);
    }

    const response = await getNotificationRecipientsService({ notificationsTypes });

    return res.status(200).json(response);
  } catch (error) {
    handleAndLogError(error);
    const message = error instanceof Error ? error.message : 'Неизвестная ошибка';
    return res.status(400).json({ message });
  }
}

/**
 * Контроллер создания предварительного письма-оповещения для контроля данных и вёрстки в письме.
 */
export async function createNotificationLetter(req: Request, res: Response) {
  try {
    const {
      text,
      notificationsTypes: notificationsTypesClient,
      subject,
      title,
    }: TQueryParamsNotifications = req.body;

    const notificationsTypes =
      typeof notificationsTypesClient === 'string' && JSON.parse(notificationsTypesClient);

    if (!isValidNotifications(notificationsTypes)) {
      throw new Error(`Некорректные данные notificationsTypes`);
    }

    if (!title) {
      throw new Error('Нет заголовка для письма!');
    }

    if (!subject) {
      throw new Error('Нет темы для письма!');
    }

    if (!text) {
      throw new Error('Нет текстового сообщения!');
    }

    const response = await createNotificationLetterService({
      text,
      notificationsTypes,
      subject,
      title,
    });

    return res.status(200).json(response);
  } catch (error) {
    handleAndLogError(error);
    const message = error instanceof Error ? error.message : 'Неизвестная ошибка';
    return res.status(400).json({ message });
  }
}

/**
 * Контроллер сохранения изображения для письма-оповещения в облачном хранилище.
 * Возвращает адрес сохраненного изображения для вставки его в текст письма.
 */
export async function postNotificationImage(req: Request, res: Response) {
  try {
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    const imageFile = files?.imageFile?.[0];

    if (!imageFile) {
      throw new Error('Не получен файл изображения!');
    }

    const response = await saveNotificationImageService(imageFile);

    return res.status(200).json(response);
  } catch (error) {
    handleAndLogError(error);
    const message = error instanceof Error ? error.message : 'Неизвестная ошибка';
    return res.status(400).json({ message });
  }
}

/**
 * Контроллер создания предварительного письма-оповещения для контроля данных и вёрстки в письме.
 */
export async function postEventsPreviewController(req: Request, res: Response) {
  try {
    const eventsEmailPreview = req.body.eventsEmailPreview as {
      events: TEventForMailingPreviewDto[];
      startDate: string;
      endDate: string;
      subject: string;
    };

    if (!eventsEmailPreview) {
      throw new Error('Не получены Эвенты!');
    }

    const response = await postEventsPreviewService(eventsEmailPreview);

    return res.status(200).json(response);
  } catch (error) {
    handleAndLogError(error);
    const message = error instanceof Error ? error.message : 'Неизвестная ошибка';
    return res.status(400).json({ message });
  }
}

/**
 * Получение настроек рассылок по токену из письма (без аутентификации).
 */
export async function getUnsubscribeNotificationsController(req: Request, res: Response) {
  try {
    const response = await getUnsubscribeInfo(req.params.token);

    return res.status(200).json(response);
  } catch (error) {
    if (error instanceof UnsubscribeTokenError) {
      return res.status(400).json({ message: error.message });
    }

    handleAndLogError(error);
    const message = error instanceof Error ? error.message : 'Неизвестная ошибка';
    return res.status(400).json({ message });
  }
}

/**
 * Сохранение выбранных рассылок по токену из письма (без аутентификации).
 */
export async function updateUnsubscribeNotificationsController(req: Request, res: Response) {
  try {
    const parsed = UnsubscribeNotificationsZSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({ message: 'Некорректные настройки рассылок.' });
    }

    const response = await updateUnsubscribeInfo({
      token: req.params.token,
      notifications: parsed.data.notifications,
    });

    return res.status(200).json(response);
  } catch (error) {
    if (error instanceof UnsubscribeTokenError) {
      return res.status(400).json({ message: error.message });
    }

    handleAndLogError(error);
    const message = error instanceof Error ? error.message : 'Неизвестная ошибка';
    return res.status(400).json({ message });
  }
}
