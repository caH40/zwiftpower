import { LogsAdmin } from '../Model/LogsAdmin.js';
import { descriptionLogsAdmins } from '../assets/logs/admins.js';
import { handleAndLogError } from '../errors/error.js';

// types
import { LoggingAdminArg } from '../types/types.interface.js';

export async function loggingAdmin({
  userId,
  description,
  role,
  entityType,
  entityId,
  entityName,
  details,
  eventId,
  eventName,
  eventStart,
}: LoggingAdminArg) {
  try {
    const hasEvent = eventId !== undefined;
    const resolvedEntityType = entityType ?? (hasEvent ? 'event' : undefined);
    const resolvedEntityId = entityId ?? (eventId !== undefined ? String(eventId) : undefined);
    const resolvedEntityName = entityName ?? eventName;
    const entity =
      resolvedEntityId !== undefined || resolvedEntityName !== undefined
        ? { id: resolvedEntityId ?? '', name: resolvedEntityName ?? '' }
        : undefined;

    await LogsAdmin.create({
      userId,
      date: Date.now(),
      description: descriptionLogsAdmins[description] || 'Нет описания',
      ...(role && { role }),
      ...(resolvedEntityType && { entityType: resolvedEntityType }),
      ...(entity && { entity }),
      ...(details && { details }),
      ...(hasEvent && {
        event: {
          id: eventId,
          name: eventName ?? '',
          start: eventStart !== undefined ? new Date(eventStart).getTime() : 0,
        },
      }),
    });
    return { message: 'Успешное сохранение информации о действии админа (модератора)' };
  } catch (error) {
    handleAndLogError(error);
  }
}
