import { intervals } from './intervals-cp.js';
import { getInterval } from './powerintervals.js';
import { getFitFile, updatePowerCurveRider } from './power-curve-updateDB.js';
import { handleAndLogError } from '../../../errors/error.js';

// types
import { CriticalPower } from '../../../types/model.interface.js';
import { RiderBanned } from '../../../Model/RidersBanned.js';

/**
 * Обновление Кривой мощности для райдера с zwiftId. Удаляется старая кривая и сохраняется новая в БД.
 * @param zwiftId zwiftId профиля райдера
 */
export async function updatePowerCurve(zwiftId: number): Promise<void> {
  try {
    // получение актуальных фитфайлов райдера (zwiftId) из БД
    const fitFile = await getFitFile(zwiftId);

    // Если имеется хоть какой то бан, то CP не учитываются в рейтинговых таблицах.
    const riderBannedDB = await RiderBanned.findOne({ zwiftId }, { _id: true }).lean();
    const bannedForLeaderboard = riderBannedDB ? true : false;

    if (!fitFile) {
      return;
    }

    // инициализация массивов для хранения CP
    const cpWattsUpdated: CriticalPower[] = [];
    const cpWattsPerKgUpdated: CriticalPower[] = [];

    // для каждого временного интервала поиск максимального значения мощности и удельной мощности
    for (const interval of intervals) {
      let cpWattsCurrent = { value: 0 } as CriticalPower;
      let cpWattsPerKgCurrent = { value: 0 } as CriticalPower;

      // поиск данных для интервала в "сырых данных" заезда
      for (const activity of fitFile.activities) {
        const powerInWatts: number[] = JSON.parse(activity.powerInWatts);

        const weightInKilogram = activity.weightInGrams / 1000;
        const cpBestEfforts = getInterval({ powerInWatts, weightInKilogram, interval });

        if (cpBestEfforts.watts >= cpWattsCurrent!.value)
          cpWattsCurrent = {
            isVirtualPower: activity.isVirtualPower,
            duration: interval,
            value: cpBestEfforts.watts,
            date: activity.date,
            name: activity.name,
            bannedForLeaderboard,
          };

        // активность без корректного веса учитывается только в абсолютной мощности,
        // удельная мощность для нее не рассчитывается
        if (!Number.isFinite(activity.weightInGrams) || activity.weightInGrams <= 0) {
          continue;
        }

        if (cpBestEfforts.wattsKg >= cpWattsPerKgCurrent!.value)
          cpWattsPerKgCurrent = {
            isVirtualPower: activity.isVirtualPower,
            duration: interval,
            value: cpBestEfforts.wattsKg,
            date: activity.date,
            name: activity.name,
            bannedForLeaderboard,
            // Вес, по которому рассчитана удельная мощность этой активности.
            weightInGrams: activity.weightInGrams,
          };
      }
      cpWattsUpdated.push(cpWattsCurrent);
      cpWattsPerKgUpdated.push(cpWattsPerKgCurrent);
    }

    // обновление кривой мощности райдера (zwiftId) в БД
    await updatePowerCurveRider({
      zwiftId,
      cpWattsUpdated,
      cpWattsPerKgUpdated,
    });
  } catch (error) {
    handleAndLogError(error);
  }
}
