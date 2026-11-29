import { optionsEventType } from '../../../assets/select/event-edit';
import { accessExpressionsDefault } from '../../../assets/zwift/accessExpression';
import { getCommonRulesSet } from '../../../hook/useRulesSet';

/**
 * Параметры Эвента, которые относятся к заезду-шаблону (идентификация, статистика, вложенные данные)
 * и не передаются при создании нового Эвента.
 */
const eventFieldsToRemove = [
  'eventSubgroups',
  'eventTemplateId',
  'eventSecret',
  'eventSeries',
  'imageS3Name',
  'imageS3Bucket',
  'clubName',
  'organizer',
  'organizerId',
  'organizerLabel',
  'seriesId',
  'typeRaceCustom',
  'importanceLevel',
  'modifiedResults',
  'creator',
  'updated',
  'visible',
  'started',
  'hasResults',
  'needCount',
  'totalFinishedCount',
  'followeeEntrantCount',
  'totalEntrantCount',
  'followeeSignedUpCount',
  'totalSignedUpCount',
  'followeeJoinedCount',
  'totalJoinedCount',
  'recurring',
  'recurringOffset',
  'publishRecurring',
  'parentId',
  'workoutHash',
  'worldId',
  'mapId',
  'routeId',
  'jerseyHash',
  'bikeHash',
  'startLocation',
];

/**
 * Параметры подгрупп, которые относятся к заезду-шаблону (id, правила, времена регистрации и
 * статистика исходного заезда) и не передаются при создании нового Эвента.
 */
const subgroupFieldsToRemove = [
  'id',
  'rulesId',
  'routeUrl',
  'registrationStart',
  'registrationEnd',
  'lineUpStart',
  'lineUpEnd',
  'signedUp',
  'signupStatus',
  'registered',
  'registrationStatus',
  'accessValidationResult',
  'accessRules',
  'workoutHash',
  'followeeEntrantCount',
  'totalEntrantCount',
  'followeeSignedUpCount',
  'totalSignedUpCount',
  'followeeJoinedCount',
  'totalJoinedCount',
];

/**
 * Удаление параметров заезда-шаблона, которые не передаются при создании нового Эвента.
 *
 * @param {Object} event - Параметры создаваемого Эвента.
 * @param {Array<Object>} eventSubgroups - Параметры групп создаваемого Эвента.
 */
function removeTemplateFields(event, eventSubgroups) {
  eventFieldsToRemove.forEach((property) => delete event[property]);

  eventSubgroups.forEach((subgroup) => {
    subgroupFieldsToRemove.forEach((property) => delete subgroup[property]);
  });
}

/**
 * Дополнительные правила для Эвента и подгрупп
 */
export function prepareData({
  eventMainParams,
  eventSubgroup_1,
  eventSubgroup_2,
  eventSubgroup_3,
  eventSubgroup_4,
  eventSubgroup_5,
  checkboxTags,
}) {
  const event = { ...eventMainParams };
  // фильтрация от несуществующих групп
  const eventSubgroups = [
    { ...eventSubgroup_1 },
    { ...eventSubgroup_2 },
    { ...eventSubgroup_3 },
    { ...eventSubgroup_4 },
    { ...eventSubgroup_5 },
  ].filter((elm) => elm.label);

  // Установка в общие настройки эванта правил, которые установлены и являются общими для всех групп.
  event.rulesSet = getCommonRulesSet(eventSubgroups);

  // Установка значений в tags.
  const tagsRules = [...checkboxTags].filter((tag) => tag.checked).flatMap((tag) => tag.value);
  // "starting_powerup=10",
  //         "powerup_percent=\"10,100\"",
  const timestamp = `timestamp=${Date.now()}`;

  // Стандартные по умолчанию настройки, изменяются в  ручную.
  const tagsDefault = ['ranked', 'showplacements'];
  const tags = [...tagsRules, timestamp, ...tagsDefault];

  // Установка тэгов для общих настроек Эвента.
  event.tags = [...tags];

  // параметры для TIME TRIAL
  if (event.eventType === 'TIME_TRIAL') {
    eventSubgroups.forEach((subgroup) => {
      subgroup.timeTrialOptions = event.timeTrialOptions;
      subgroup.tags = [...tags];
    });
  } else {
    delete event.timeTrialOptions;
    eventSubgroups.forEach((subgroup) => {
      subgroup.tags = [...tags];
    });
  }

  // type тип заезда, значение которого идет в связке с eventType
  // для создания Эвента требуется указывать type, для редактирования eventType
  event.type = optionsEventType.find((type) => type.name === event.eventType)?.nameSecond;

  // Участники заезда не видны во внешнем мире.
  event.invisibleToNonParticipants = true;

  // Удаление данных скопированного заезда-шаблона, которые не относятся к создаваемому Эвенту.
  removeTemplateFields(event, eventSubgroups);

  return {
    eventData: {
      ...event,
      eventSubgroups,
    },
    eventTemplateId: 100,
  };
}
