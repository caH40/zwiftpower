// Хранение названий переменных для LocalStorage

const prefixSite = '__zp_';

/**
 * Суффикс для localStorage для страницы /riders.
 */
export const lsPrefixRiders = `${prefixSite}riders-`;
/**
 * Суффикс для localStorage для страницы /riders.
 */
export const lsPrefixUserResults = `${prefixSite}userResults-`;
/**
 * Суффикс для localStorage для Трансляции /streams.
 */
export const lsPrefixStreams = `${prefixSite}streams-`;
/**
 * Суффикс для localStorage для deviceId. Уникальный Id для оборудования/браузера.
 */
export const lsPrefixDeviceId = `${prefixSite}deviceId`;

/**
 * Название переменной для токена доступа, сохраняемой в localStorage
 */
export const lsAccessToken = `${prefixSite}accessToken`;

/**
 * Суффикс для localStorage для ScheduleList.
 */
export const lsPrefixScheduleList = `${prefixSite}scheduleList-`;

/**
 * Суффикс для localStorage для ResultsListPage.
 */
export const lsPrefixResultList = `${prefixSite}resultsList-`;

/**
 * Суффикс для localStorage для страницы результатов заезда.
 */
export const lsPrefixRaceResults = `${prefixSite}raceResults-`;

/**
 * Суффикс для localStorage для страницы зарегистрированных участников.
 */
export const lsPrefixSignedRiders = `${prefixSite}signedRiders-`;

/**
 * Суффикс для localStorage для страницы сегмента (/race/statistics/segments/:segmentId).
 */
export const lsPrefixSegment = `${prefixSite}segment-`;

/**
 * Суффикс для localStorage для страниц результатов серии заездов.
 */
export const lsPrefixSeries = `${prefixSite}series-`;

/**
 * Суффикс для localStorage для громкости звуковых уведомлений.
 */
export const lsNotificationVolume = `${prefixSite}notificationVolume`;

export const lsTeamRiderResults = `${prefixSite}teamRiderResults`;

/**
 * _id организатора, выбранного админом для работы в кабинете организатора.
 */
export const lsAdminOrganizerId = `${prefixSite}adminOrganizerId`;
