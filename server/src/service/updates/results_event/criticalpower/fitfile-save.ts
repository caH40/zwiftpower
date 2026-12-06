import { Types } from 'mongoose';

import { FitFile } from '../../../../Model/FitFile.js';

// types
import { FitFileToDBParams } from '../../../../types/types.interface.js';

// Сохранённая активность, нужная для обновления веса.
type TActivityDB = {
  _id: Types.ObjectId;
  eventId?: number | null;
  weightInGrams?: number | null;
};

/**
 * Сохранение фитфайла активности заезда в БД.
 * Вес берётся из протокола заезда (profileData.weightInGrams) — на момент заезда.
 *
 * @param {FitFileToDBParams} params - Данные активности и результата заезда.
 */
export async function saveFitFile({ powerInWatts, result, nameAndDate }: FitFileToDBParams) {
  const power = {
    name: nameAndDate.name,
    date: nameAndDate.eventStart,
    eventId: nameAndDate.eventId,
    powerInWatts: JSON.stringify(powerInWatts),
    weightInGrams: result.profileData.weightInGrams,
  };
  const zwiftId = result.profileId;

  const fitFileDB = await FitFile.findOne(
    { zwiftId },
    { 'activities._id': 1, 'activities.eventId': 1, 'activities.weightInGrams': 1 }
  ).lean<{ activities: TActivityDB[] }>();

  if (!fitFileDB) {
    await FitFile.create({ zwiftId });
  }

  const savedActivity = fitFileDB?.activities?.find(
    (activity) => activity.eventId === nameAndDate.eventId
  );

  if (savedActivity) {
    // Активность уже сохранена (например, ночным обновлением) — заменяем вес на вес из протокола заезда.
    await FitFile.updateOne(
      { zwiftId, 'activities._id': savedActivity._id },
      {
        $set: { 'activities.$.weightInGrams': power.weightInGrams },
        $max: { dateLastedActivity: power.date },
      }
    );
    return;
  }

  // Дата последней активности обновляется, чтобы ночной джоб не сохранил эту активность повторно.
  await FitFile.findOneAndUpdate(
    { zwiftId },
    { $addToSet: { activities: power }, $max: { dateLastedActivity: power.date } },
    { upsert: true }
  );
}
