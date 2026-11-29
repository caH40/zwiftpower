import { ZwiftEvent } from '../../../Model/ZwiftEvent.js';
import { handleAndLogError } from '../../../errors/error.js';
import { putEventService } from '../../race/events-put.js';
import { acquireLock, getLockKey, releaseLock } from '../../jobs/lock.js';

// types
import { ZwiftEventSchema } from '../../../types/model.interface.js';

const jobId = 'zp-update';

/**
 * Обновление параметров заездов в расписании (еще не стартовавших).
 * Заезды, которые обновляются вручную (zp-worker), пропускаются.
 */
export async function updateScheduleEvents() {
  try {
    const eventsDB: ZwiftEventSchema[] = await ZwiftEvent.find({ started: false });

    for (const event of eventsDB) {
      const key = getLockKey('signed', event.id);
      const isLocked = await acquireLock({ key, jobId, type: 'signed' });

      if (!isLocked) {
        continue;
      }

      try {
        await putEventService(event.id);
      } finally {
        await releaseLock({ key, jobId });
      }
    }
  } catch (error) {
    handleAndLogError(error);
  }
}
