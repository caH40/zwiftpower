import { getZwiftRiderService } from '../rider.js';
import { getActivities } from './activities.js';
import { filterActivities } from './filter-activities.js';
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

    // исключение активностей которые старше 90 дней и которые есть в БД
    const activitiesFiltered = await filterActivities(activities, zwiftId);

    // запрос данный райдера для получения веса
    const rider = await getZwiftRiderService(zwiftId);

    // Вес райдера нужен для расчета удельной мощности. Если вес не получен
    // (ошибка запроса к ZwiftAPI), то активности не сохраняются: иначе в FitFile
    // записывается вес 0, а удельная мощность становится Infinity (деление на 0).
    // Активности будут загружены при следующем обновлении, так как dateLastedActivity
    // при этом не меняется.
    const weightInGrams = rider?.weight;

    if (!weightInGrams || !Number.isFinite(weightInGrams) || weightInGrams <= 0) {
      console.warn(new Date().toLocaleString(), `Не получен вес райдера zwiftId:${zwiftId}, активности не сохранены`); // eslint-disable-line
      return;
    }

    // получение данных fitFiles из API Zwift
    const powers = await getFitFilesFromZwift(activitiesFiltered, weightInGrams);

    // при отсутствии данных с fitfiles
    if (!powers) {
      return;
    }

    // сохранение в данных из fitFiles в БД
    await saveFitFiles(powers, zwiftId);
  } catch (error) {
    handleAndLogError(error);
  }
}
