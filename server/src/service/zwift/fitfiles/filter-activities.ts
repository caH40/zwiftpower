import { FitFile } from '../../../Model/FitFile.js';

// types
import { ActivityFeedShort } from '../../../types/types.interface.js';

// Сохранённые активности, нужные для исключения дублей.
type TFitFileActivitiesDB = {
  dateLastedActivity?: number | null;
  activities?: { date?: number | null; eventId?: number | null }[];
};

/**
 * Фильтрация активностей: старше 90 дней, уже сохранённые, а также дубли
 * (по eventId и по дате активности).
 * Дубли по eventId появляются, если заезд уже сохранён при обновлении результатов
 * (с весом из протокола), а ночной джоб пытается сохранить его повторно.
 *
 * @param {ActivityFeedShort[]} activities - Активности райдера из Zwift.
 * @param {number} zwiftId - Id райдера в Zwift.
 * @returns {Promise<ActivityFeedShort[]>} Активности для сохранения.
 */
export async function filterActivities(activities: ActivityFeedShort[], zwiftId: number) {
  const millisecondsIn90Days = 90 * 24 * 60 * 60 * 1000;

  const fitFileDB = await FitFile.findOne(
    { zwiftId },
    { 'activities.date': 1, 'activities.eventId': 1, dateLastedActivity: 1 }
  ).lean<TFitFileActivitiesDB>();

  const dateLastedActivity = fitFileDB?.dateLastedActivity ?? 0;
  const savedActivities = fitFileDB?.activities ?? [];
  const savedEventIds = new Set(
    savedActivities.map((activity) => activity.eventId).filter((id): id is number => id != null)
  );
  const savedDates = new Set(
    savedActivities.map((activity) => activity.date).filter((date): date is number => date != null)
  );

  const activitiesFiltered = activities.filter((activity: ActivityFeedShort) => {
    const dateActivity = new Date(activity.date).getTime();

    // Попадает ли активность в период актуальных активностей millisecondsIn90Days.
    const dateInPeriod90Days = Date.now() - millisecondsIn90Days < dateActivity;

    // Проверка новые активности или нет, то есть есть они в БД.
    // Проверка осуществляется сравнением дат активности и даты последней активности в БД.
    const isNewActivity = dateActivity > dateLastedActivity;

    // Активность уже сохранена: заезд мог быть записан при обновлении результатов
    // (по eventId), либо активность с такой датой уже есть в FitFile.
    const isSavedEvent = activity.eventId != null && savedEventIds.has(activity.eventId);
    const isSavedDate = savedDates.has(dateActivity);

    return dateInPeriod90Days && isNewActivity && !isSavedEvent && !isSavedDate;
  });

  return activitiesFiltered;
}
