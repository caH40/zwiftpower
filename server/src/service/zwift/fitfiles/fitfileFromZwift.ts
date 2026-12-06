import { getFullDataUrl } from '../activity.js';
import { getPowers } from '../power.js';

import { getActivityWeight } from './activity-weights.js';

// types
import { ActivityFeedShort, PowerFitFiles } from '../../../types/types.interface.js';

/**
 * Получение и сохранение в данных из fitFiles в БД для Райдера zwiftId.
 *
 * @param {ActivityFeedShort[]} activities - Новые активности райдера.
 * @param {number | null | undefined} profileWeightInGrams - Текущий вес профиля райдера.
 * @param {Map<number, number>} weightsByEventId - Вес из протоколов заездов по id Эвента.
 * @returns {Promise<PowerFitFiles[] | undefined>} Данные fitFiles для сохранения.
 */
export async function getFitFilesFromZwift(
  activities: ActivityFeedShort[],
  profileWeightInGrams: number | null | undefined,
  weightsByEventId: Map<number, number>
): Promise<PowerFitFiles[] | undefined> {
  if (!activities.length) {
    return;
  }

  const powers: PowerFitFiles[] = [];

  for (const activity of activities) {
    // Для активностей заездов вес берётся из протокола заезда (на момент заезда),
    // для остальных — текущий вес профиля. Без корректного веса активность не сохраняется.
    const weightInGrams = getActivityWeight({
      eventId: activity.eventId,
      weightsByEventId,
      profileWeightInGrams,
    });

    if (!weightInGrams) {
      continue;
    }

    // получение url fit-файла из активности (заезда) райдера
    const fullDataUrl = await getFullDataUrl(activity.id);

    if (!fullDataUrl) {
      return;
    }

    // получение данных мощности из fitFile
    const powerInWatts = await getPowers(fullDataUrl);
    const power = {
      name: activity.name,
      eventId: activity.eventId,
      date: activity.date,
      powerInWatts: JSON.stringify(powerInWatts),
      weightInGrams,
    };
    powers.push(power);
  }

  return powers;
}
