import { PowerCurve } from '../../Model/PowerCurve.js';
import { FitFile } from '../../Model/FitFile.js';
import { Rider } from '../../Model/Rider.js';
import { createFitFiles } from '../zwift/fitfiles/fitfiles.js';
import { updatePowerCurve } from '../zwift/power_curve/power-curve-update.js';
import { handleAndLogError } from '../../errors/error.js';
import { updateRidersProfiles } from './riders-profile.js';

/**
 * Создание/обновления (FitFiles) фитфалов активностей райдера и
 * обновление кривой мощности за последние 90 дней
 */
export async function updateAllPowerCurve() {
  try {
    const powerCurvesDB = await PowerCurve.find({}, { zwiftId: true, _id: false }).lean<
      { zwiftId: number }[]
    >();

    for (const { zwiftId } of powerCurvesDB) {
      await createFitFiles(zwiftId);
    }
    for (const { zwiftId } of powerCurvesDB) {
      await updatePowerCurve(zwiftId);
    }

    // Исправление кривых мощности, в которых удельная мощность сохранена как Infinity.
    await repairPowerCurves();

    console.log(new Date().toLocaleString(), 'Обновление fitFiles and powerCurve'); // eslint-disable-line
  } catch (error) {
    handleAndLogError(error);
  }
}

/**
 * Добавление фитфайлов и данных из новых активностей райдера и обновление кривой мощности.
 */
export async function updateFitFileAndPowerCurve({
  zwiftId,
}: {
  zwiftId: number;
}): Promise<void> {
  try {
    // Добавление фитфайлов и данных из новых активностей.
    await createFitFiles(zwiftId);

    // Создание новой кривой мощности для обновленных активностей.
    await updatePowerCurve(zwiftId);

    await updateRidersProfiles([zwiftId]);
  } catch (error) {
    handleAndLogError(error);
  }
}

/**
 * Исправление кривых мощности с некорректной удельной мощностью (Infinity).
 * Такие значения появлялись, когда в FitFile попадал вес райдера 0 (вес не был получен
 * при обновлении активностей) и удельная мощность считалась как деление на 0.
 * Вес активностей восстанавливается по профилю райдера, кривая мощности пересчитывается.
 * Если FitFile отсутствует, то пересчитать кривую невозможно и некорректные значения
 * удаляются (они будут рассчитаны заново при следующем обновлении активностей).
 */
export async function repairPowerCurves(): Promise<void> {
  try {
    const powerCurvesDB = await PowerCurve.find(
      {},
      { zwiftId: true, pointsWattsPerKg: true, _id: false }
    ).lean<{ zwiftId: number; pointsWattsPerKg: { value: number }[] }[]>();

    const zwiftIdsBroken = powerCurvesDB
      .filter((powerCurve) =>
        powerCurve.pointsWattsPerKg?.some((cp) => !Number.isFinite(cp.value))
      )
      .map((powerCurve) => powerCurve.zwiftId);

    if (!zwiftIdsBroken.length) {
      return;
    }

    for (const zwiftId of zwiftIdsBroken) {
      await restoreWeightInFitFile(zwiftId);
      await updatePowerCurve(zwiftId);
      await removeInvalidPointsWattsPerKg(zwiftId);
    }

    // eslint-disable-next-line no-console
    console.log(
      new Date().toLocaleString(),
      `Исправлены кривые мощности с некорректной удельной мощностью: ${zwiftIdsBroken.length}`
    );
  } catch (error) {
    handleAndLogError(error);
  }
}

/**
 * Удаление из кривой мощности значений удельной мощности, которые не удалось пересчитать
 * (FitFile отсутствует). Иначе некорректные значения остаются в статистике навсегда.
 */
async function removeInvalidPointsWattsPerKg(zwiftId: number): Promise<void> {
  try {
    const powerCurveDB = await PowerCurve.findOne({ zwiftId }, { pointsWattsPerKg: true }).lean<{
      pointsWattsPerKg: { value: number }[];
    } | null>();

    if (!powerCurveDB?.pointsWattsPerKg) {
      return;
    }

    const pointsWattsPerKgValid = powerCurveDB.pointsWattsPerKg.filter((cp) =>
      Number.isFinite(cp.value)
    );

    if (pointsWattsPerKgValid.length === powerCurveDB.pointsWattsPerKg.length) {
      return;
    }

    await PowerCurve.updateOne(
      { zwiftId },
      { $set: { pointsWattsPerKg: pointsWattsPerKgValid } }
    );
  } catch (error) {
    handleAndLogError(error);
  }
}

/**
 * Восстановление веса райдера в активностях FitFile, сохраненных с весом 0.
 * Вес берется из профиля райдера (Rider).
 */
async function restoreWeightInFitFile(zwiftId: number): Promise<void> {
  try {
    const riderDB = await Rider.findOne({ zwiftId }, { weight: true, _id: false }).lean<{
      weight: number;
    }>();

    const weightInGrams = riderDB?.weight;

    if (!weightInGrams || !Number.isFinite(weightInGrams) || weightInGrams <= 0) {
      return;
    }

    const fitFileDB = await FitFile.findOne({ zwiftId });

    if (!fitFileDB) {
      return;
    }

    let isChanged = false;

    for (const activity of fitFileDB.activities) {
      if (
        !activity.weightInGrams ||
        !Number.isFinite(activity.weightInGrams) ||
        activity.weightInGrams <= 0
      ) {
        activity.weightInGrams = weightInGrams;
        isChanged = true;
      }
    }

    if (isChanged) {
      await fitFileDB.save();
    }
  } catch (error) {
    handleAndLogError(error);
  }
}
