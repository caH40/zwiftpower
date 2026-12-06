import { ZwiftResult } from '../../../Model/ZwiftResult.js';

/**
 * Проверка корректности веса райдера (в граммах).
 *
 * @param {number | null | undefined} weightInGrams - Вес, г.
 * @returns {boolean} true, если вес задан и положителен.
 */
const isValidWeight = (weightInGrams: number | null | undefined): weightInGrams is number =>
  typeof weightInGrams === 'number' && Number.isFinite(weightInGrams) && weightInGrams > 0;

// Результат заезда, из которого берётся вес райдера на момент заезда.
type TResultWeightDB = {
  eventId?: number | null;
  profileData?: { weightInGrams?: number | null };
};

/**
 * Вес райдера из протоколов заездов по id Эвента.
 * В результатах заезда хранится вес на момент заезда, а не текущий вес профиля.
 *
 * @param {Object} params - Параметры запроса.
 * @param {number} params.zwiftId - Id райдера в Zwift.
 * @param {number[]} params.eventIds - Id заездов, в которых участвовал райдер.
 * @returns {Promise<Map<number, number>>} Вес (г) по id Эвента.
 */
export async function getEventWeights({
  zwiftId,
  eventIds,
}: {
  zwiftId: number;
  eventIds: number[];
}): Promise<Map<number, number>> {
  const ids = [...new Set(eventIds)];

  if (!ids.length) {
    return new Map();
  }

  const resultsDB = await ZwiftResult.find(
    { profileId: zwiftId, eventId: { $in: ids } },
    { eventId: true, 'profileData.weightInGrams': true, _id: false }
  ).lean<TResultWeightDB[]>();

  const weights = new Map<number, number>();

  for (const result of resultsDB) {
    const weightInGrams = result.profileData?.weightInGrams;

    if (result.eventId != null && isValidWeight(weightInGrams)) {
      weights.set(result.eventId, weightInGrams);
    }
  }

  return weights;
}

/**
 * Вес активности: для заезда — из протокола заезда, иначе текущий вес профиля.
 *
 * @param {Object} params - Параметры активности.
 * @param {number | null} params.eventId - Id Эвента, если активность была в заезде.
 * @param {Map<number, number>} params.weightsByEventId - Вес из протоколов заездов.
 * @param {number | null | undefined} params.profileWeightInGrams - Текущий вес профиля райдера.
 * @returns {number | null} Вес активности или null, если корректного веса нет.
 */
export function getActivityWeight({
  eventId,
  weightsByEventId,
  profileWeightInGrams,
}: {
  eventId: number | null;
  weightsByEventId: Map<number, number>;
  profileWeightInGrams: number | null | undefined;
}): number | null {
  const eventWeight = eventId != null ? weightsByEventId.get(eventId) : undefined;

  if (isValidWeight(eventWeight)) {
    return eventWeight;
  }

  return isValidWeight(profileWeightInGrams) ? profileWeightInGrams : null;
}
