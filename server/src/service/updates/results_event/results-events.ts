import { ZwiftEvent } from '../../../Model/ZwiftEvent.js';
import { handleAndLogError } from '../../../errors/error.js';
import { checkDurationUpdating } from '../results-check.js';
import { updateResultsEvent } from './result-event.js';
import { millisecondsIn2Hours, millisecondsIn30Minutes } from '../../../assets/date.js';
import { getTokenForEvent } from '../../zwift/token.js';
import { acquireLock, getLockKey, releaseLock } from '../../jobs/lock.js';
import { EventSegmentsService } from '../../segments/EventSegments.js';

// types
import { EventWithSubgroup } from '../../../types/types.interface.js';
import { TeamScoreAggregator } from '../../TeamScoreAggregator/TeamScoreAggregator.js';
import { getSeasonPeriod } from '../../../utils/season.js';

const jobId = 'zp-update';

/**
 * Обновление всех результатов Эвентов которые не имеют результатов ( hasResults: false )
 * по расписанию.
 */
export async function scheduleResultsUpdate() {
  try {
    // hasResults:true - прекращение обновлять результаты
    const eventsDB = await ZwiftEvent.find({
      $and: [{ started: true }, { hasResults: false }],
    })
      .populate('eventSubgroups')
      .lean<EventWithSubgroup[]>();

    const timeForUpdateResults = millisecondsIn2Hours;
    const delayBeforeUpdating = millisecondsIn30Minutes;

    for (const event of eventsDB) {
      // обновление результатов заезда заканчивается после timeForUpdateResults миллисекунд после старта
      // isLastUpdate:false в течении timeForUpdateResults после старта происходит быстрое обновление результатов
      const { isLastUpdate, needUpdate } = await checkDurationUpdating(
        event,
        timeForUpdateResults,
        delayBeforeUpdating
      );

      // обновляются результаты после 30 минут после старта и пока  hasResults: false
      // isLastUpdate: true происходит быстрое обновление результатов
      if (needUpdate) {
        const key = getLockKey('results', event.id);
        const isLocked = await acquireLock({ key, jobId, type: 'results' });

        // Заезд обновляется вручную в zp-worker — пропускаем обновление по расписанию.
        if (isLocked) {
          try {
            // быстро обновлять результаты, если не последнее обновление
            const token = await getTokenForEvent({
              organizerLabel: event.organizer,
              organizerId: event.organizerId,
            });
            const isFast = !isLastUpdate;
            await updateResultsEvent(event, token, isFast);

            // Данные по сегментам заезда сохраняются в БД после каждого обновления результатов,
            // в том числе при быстром обновлении, чтобы клиент читал их из БД.
            try {
              const eventSegmentsService = new EventSegmentsService();
              await eventSegmentsService.saveEventSegments({ eventId: event.id });
            } catch (error) {
              // Ошибка сегментов не должна отменять уже сохранённые результаты заезда.
              handleAndLogError(error);
            }
          } finally {
            await releaseLock({ key, jobId });
          }
        }
      }

      const season = getSeasonPeriod(new Date(event.eventStart));
      if (!season) {
        continue;
      }

      // Обновление таблицы рейтинга команд.
      const service = new TeamScoreAggregator();
      await service.recalculateTeamSeasonRating(season.label);
    }
  } catch (error) {
    handleAndLogError(error);
  }
}
