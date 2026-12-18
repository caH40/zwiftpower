import { Request } from 'express';

import { NSeriesModel } from '../Model/NSeries.js';
import { Organizer } from '../Model/Organizer.js';
import { handleAndLogError } from '../errors/error.js';
import { loggingAdmin } from './logger-admin.js';

export type TLogActor = {
  userId?: string;
  role?: string;
};

type TLogEntityAction = {
  actor?: TLogActor;
  description: string;
  details?: Record<string, unknown>;
};

/**
 * Определяет автора действия для записи в лог по данным запроса.
 */
export function getLogActor(req: Request): TLogActor {
  const user = req.user;
  const userId =
    typeof user?.id === 'string' && user.id
      ? user.id
      : typeof req.params?.userId === 'string' && req.params.userId
        ? req.params.userId
        : undefined;

  let role: string | undefined;

  if (user) {
    if (user.role === 'admin') {
      role = 'admin';
    } else if (user.organizer) {
      role = 'organizer';
    } else if (user.moderator?.clubs?.length) {
      role = 'moderator';
    } else {
      role = user.role || undefined;
    }
  }

  return { userId, role };
}

/**
 * Запись в лог действия с сущностью «Организатор».
 */
export async function loggingOrganizerAction({
  organizerId,
  organizerName,
  actor,
  description,
  details,
}: TLogEntityAction & { organizerId: string; organizerName?: string }): Promise<void> {
  if (!actor?.userId || !organizerId) {
    return;
  }

  try {
    let name = organizerName;

    if (!name) {
      const organizerDB = await Organizer.findById(organizerId, { name: true }).lean<{
        name: string;
      }>();
      name = organizerDB?.name ?? String(organizerId);
    }

    await loggingAdmin({
      userId: actor.userId,
      role: actor.role,
      description,
      entityType: 'organizer',
      entityId: String(organizerId),
      entityName: name,
      details,
    });
  } catch (error) {
    handleAndLogError(error);
  }
}

/**
 * Запись в лог действия с сущностью «Серия заездов».
 */
export async function loggingSeriesAction({
  seriesId,
  seriesName,
  actor,
  description,
  details,
}: TLogEntityAction & { seriesId: string; seriesName?: string }): Promise<void> {
  if (!actor?.userId || !seriesId) {
    return;
  }

  try {
    let name = seriesName;

    if (!name) {
      const seriesDB = await NSeriesModel.findById(seriesId, { name: true }).lean<{
        name: string;
      }>();
      name = seriesDB?.name ?? String(seriesId);
    }

    await loggingAdmin({
      userId: actor.userId,
      role: actor.role,
      description,
      entityType: 'series',
      entityId: String(seriesId),
      entityName: name,
      details,
    });
  } catch (error) {
    handleAndLogError(error);
  }
}
