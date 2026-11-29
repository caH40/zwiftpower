import { Types } from 'mongoose';

import { TUpdateJob } from '../../types/model.interface.js';
import { putEventService } from '../race/events-put.js';
import { putResultsService, recalculateTeamRatingService } from '../race/results-put.js';
import { enqueueUpdate } from './queue.js';

type TJob = TUpdateJob & { _id: Types.ObjectId };

/**
 * Выполнение тяжёлой задачи обновления данных.
 */
export async function runJob(job: TJob): Promise<{ message: string }> {
  switch (job.type) {
    case 'signed':
      return putEventService(job.eventId, job.requestedBy);

    case 'results': {
      const response = await putResultsService(job.eventId, job.requestedBy);

      // Пересчёт рейтинга команд — отдельной задачей с низким приоритетом,
      // чтобы результаты заезда были доступны сразу после обновления.
      await enqueueUpdate({
        type: 'rating',
        eventId: job.eventId,
        requestedBy: job.requestedBy,
      });

      return response;
    }

    case 'rating':
      return recalculateTeamRatingService(job.eventId);
  }
}
