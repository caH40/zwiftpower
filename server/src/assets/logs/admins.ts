/**
 * Описание логируемого действия
 */
export const descriptionLogsAdmins: Description = {
  postZwiftEvent: 'Сохранение (добавление) Эвента в БД сайта',
  getZwiftEventData: 'Получение данных Эвента с сайта Звифт',
  putZwiftEventData: 'Изменение параметров Эвента на ZwiftAPI',
  putEventLocalParams: 'Изменение параметров Эвента для сайта Звифт',
  deleteEventDataFromDB: 'Удаление Эвента и результатов с БД сайта',
  updateEventInDB: 'Обновление данных Эвента и зарегистрированных райдеров в БД сайта',
  updateEventResultsInDB:
    'Обновление данных Эвента и результатов заезда (протокола) в БД сайта',
  postOrganizer: 'Создание Организатора',
  deleteOrganizer: 'Удаление Организатора',
  putOrganizerMain: 'Изменение данных Организатора',
  putOrganizerBot: 'Изменение бота-модератора Организатора',
  deleteOrganizerBot: 'Удаление бота-модератора Организатора',
  addOrganizerClub: 'Добавление клуба Организатору',
  deleteOrganizerClub: 'Удаление клуба у Организатора',
  addOrganizerClubModerator: 'Добавление модератора клуба Организатора',
  deleteOrganizerClubModerator: 'Удаление модератора клуба Организатора',
  postSeries: 'Создание Серии заездов',
  putSeries: 'Изменение Серии заездов',
  deleteSeries: 'Удаление Серии заездов',
  addSeriesStage: 'Добавление этапа в Серию заездов',
  deleteSeriesStage: 'Удаление этапа из Серии заездов',
  putSeriesStage: 'Изменение настроек этапа Серии заездов',
  modifySeriesResultCategory: 'Изменение категории райдера в результате этапа Серии',
  modifySeriesResultTimePenalty:
    'Изменение временного штрафа в результате этапа Серии',
  modifySeriesResultFinishTimeCorrection:
    'Корректировка финишного времени в результате этапа Серии',
  addSeriesResult: 'Добавление результата этапа Серии',
  deleteSeriesResult: 'Удаление результата этапа Серии',
  setSeriesDisqualification: 'Установка дисквалификации в результате этапа Серии',
  removeSeriesDisqualification: 'Снятие дисквалификации в результате этапа Серии',
  updateSeriesGC: 'Пересчёт генеральной классификации Серии заездов',
  updateSeriesStageResults: 'Обновление результатов этапа Серии заездов',
};

interface Description {
  [key: string]: string;
}
