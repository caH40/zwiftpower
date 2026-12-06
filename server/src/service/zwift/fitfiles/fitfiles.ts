import { getZwiftRiderService } from '../rider.js';
import { getActivities } from './activities.js';
import { filterActivities } from './filter-activities.js';
import { getEventWeights } from './activity-weights.js';
import { getFitFilesFromZwift } from './fitfileFromZwift.js';
import { saveFitFiles } from './fitfilestoDB.js';
import { handleAndLogError } from '../../../errors/error.js';

/**
 * Сохранение fitfiles райдера в БД за последние 90 дней
 */
export async function createFitFiles(zwiftId: number): Promise<void> {
  try {
    // последние 50 активностей райдера zwiftId
    const activities = await getActivities(zwiftId);

    // наличие ошибки при получении активностей райдера zwiftId
    if (!activities) {
      return;
    }

    // исключение активностей которые старше 90 дней, уже сохранены в БД
    // (в том числе сохранены как активности заезда при обновлении результатов)
    const activitiesFiltered = await filterActivities(activities, zwiftId);

    // текущий вес профиля нужен для активностей без заезда (тренировок)
    const rider = await getZwiftRiderService(zwiftId);
    const profileWeightInGrams = rider?.weight;

    // для активностей заездов вес берётся из протоколов заездов (на момент заезда)
    const eventIds = activitiesFiltered
      .map((activity) => activity.eventId)
      .filter((eventId): eventId is number => eventId != null);
    const weightsByEventId = await getEventWeights({ zwiftId, eventIds });

    // получение данных fitFiles из API Zwift
    const powers = await getFitFilesFromZwift(
      activitiesFiltered,
      profileWeightInGrams,
      weightsByEventId
    );

    // при отсутствии данных с fitfiles (или корректного веса активностей)
    if (!powers?.length) {
      return;
    }

    // сохранение в данных из fitFiles в БД
    await saveFitFiles(powers, zwiftId);
  } catch (error) {
    handleAndLogError(error);
  }
}
