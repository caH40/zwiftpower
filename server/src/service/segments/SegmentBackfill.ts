import { SegmentResult } from '../../Model/SegmentResult.js';
import { Rider } from '../../Model/Rider.js';
import { ZwiftEvent } from '../../Model/ZwiftEvent.js';
import { handleAndLogError } from '../../errors/error.js';

/**
 * Заполнение старых прохождений сегментов датой заезда и полом атлета.
 * Нужно для TTL (90 дней с даты заезда) и для зачётов по полу: без этих полей
 * документы не удаляются по TTL и не попадают в мужской/женский зачёт.
 * Выполняется в ночном пересчёте наград, пока остаются незаполненные документы.
 */
export async function backfillSegmentResults(): Promise<void> {
  try {
    // Дата старта заезда по eventId.
    const missingEventIds = await SegmentResult.distinct('eventId', { eventStart: null });

    if (missingEventIds.length) {
      const eventsDB = await ZwiftEvent.find(
        { id: { $in: missingEventIds } },
        { _id: false, id: true, eventStart: true }
      ).lean<Array<{ id: number; eventStart?: string | null }>>();

      for (const event of eventsDB) {
        if (!event.eventStart) {
          continue;
        }

        await SegmentResult.updateMany(
          { eventId: event.id, eventStart: null },
          { $set: { eventStart: new Date(event.eventStart) } }
        );
      }
    }

    // Пол атлета по profileId.
    const missingProfileIds = await SegmentResult.distinct('profileId', { male: null });

    if (missingProfileIds.length) {
      const ridersDB = await Rider.find(
        { zwiftId: { $in: missingProfileIds }, male: { $ne: null } },
        { _id: false, zwiftId: true, male: true }
      ).lean<Array<{ zwiftId: number; male: boolean }>>();

      const maleIds = ridersDB.filter((rider) => rider.male).map((rider) => rider.zwiftId);
      const femaleIds = ridersDB.filter((rider) => !rider.male).map((rider) => rider.zwiftId);

      if (maleIds.length) {
        await SegmentResult.updateMany(
          { profileId: { $in: maleIds }, male: null },
          { $set: { male: true } }
        );
      }

      if (femaleIds.length) {
        await SegmentResult.updateMany(
          { profileId: { $in: femaleIds }, male: null },
          { $set: { male: false } }
        );
      }
    }
  } catch (error) {
    handleAndLogError(error);
  }
}
