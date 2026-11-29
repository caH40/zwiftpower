import { ZwiftEvent } from '../../Model/ZwiftEvent.js';
import { loggingAdmin } from '../../logger/logger-admin.js';
import { updateResultsEvent } from '../updates/results_event/result-event.js';

// types
import { EventWithSubgroup } from '../../types/types.interface.js';
import { getTokenForEvent } from '../zwift/token.js';
import { TeamScoreAggregator } from '../TeamScoreAggregator/TeamScoreAggregator.js';
import { getSeasonPeriod } from '../../utils/season.js';

/**
 * Медленное (полное) обновление результатов Эвента по запросу модератора.
 * Пересчёт рейтинга команд выполняется отдельной задачей с низким приоритетом.
 */
export async function putResultsService(eventId: number, userId?: string) {
  const eventDB = await ZwiftEvent.findOne({ id: eventId })
    .populate('eventSubgroups')
    .lean<EventWithSubgroup>();

  if (!eventDB) {
    throw new Error(`Не найден Эвент ${eventId} для обновления результатов`);
  }

  const token = await getTokenForEvent({
    organizerLabel: eventDB.organizer,
    organizerId: eventDB.organizerId,
  });

  await updateResultsEvent(eventDB, token, false);

  // логирование действия
  if (userId) {
    const description = 'updateEventResultsInDB';
    const { id, name, eventStart } = eventDB;
    await loggingAdmin({ eventId: id, eventName: name, eventStart, userId, description });
  }

  return { message: `Обновлены результаты заезда "${eventDB.name}"` };
}

/**
 * Пересчёт рейтинга команд сезона, в котором проводился заезд.
 */
export async function recalculateTeamRatingService(eventId: number) {
  const eventDB = await ZwiftEvent.findOne(
    { id: eventId },
    { _id: false, eventStart: true }
  ).lean<{ eventStart: Date }>();

  if (!eventDB) {
    throw new Error(`Не найден Эвент ${eventId} для пересчёта рейтинга команд`);
  }

  const season = getSeasonPeriod(new Date(eventDB.eventStart));

  if (!season) {
    return { message: `Не определён сезон для пересчёта рейтинга команд (заезд ${eventId})` };
  }

  const service = new TeamScoreAggregator();
  await service.recalculateTeamSeasonRating(season.label);

  return { message: `Обновлён рейтинг команд сезона ${season.label}` };
}
