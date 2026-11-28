import { serverWoWWW } from '../config/environment.js';
import { MetaTags } from '../types/types.interface.js';

/**
 * Формирование Мета тегов для страницы "Домашняя"
 */
export const getHomeMeta = (): MetaTags => {
  const title = 'Анонсы ближайших заездов в Zwift (Звифт) российского сообщества';
  const canonical = serverWoWWW;
  const description =
    'Анонсы ближайших заездов в виртуальном мире Zwift (Звифт) на велотренажерах.';
  const image = 'https://zwiftpower.ru/images/open_graph/main.png';
  const recommendationsTag = 'main';

  return { title, canonical, description, image, recommendationsTag };
};

/**
 * Формирование Мета тегов для страницы "Расписание заездов"
 */
export const getScheduleListMeta = (url: string): MetaTags => {
  const title = 'Расписание заездов в Zwift (Звифт) российского сообщества';
  const canonical = serverWoWWW + url;
  const description =
    'Расписание групповых заездов, соревнований в виртуальном мире Zwift (Звифт) на велотренажерах.';
  const image = 'https://zwiftpower.ru/images/open_graph/schedule.png';
  const recommendationsTag = 'schedule_list';

  return { title, canonical, description, image, recommendationsTag };
};

/**
 * Формирование Мета тегов для страницы "Результаты заездов"
 */
export const getResultListMeta = (url: string): MetaTags => {
  const title = 'Результаты заездов российского сообщества в Zwift (Звифт)';
  const canonical = serverWoWWW + url;
  const description =
    'Результаты групповых заездов, соревнований в виртуальном мире Zwift (Звифт) на велотренажерах.';
  const image = 'https://zwiftpower.ru/images/open_graph/results-list.png';
  const recommendationsTag = 'results_list';

  return { title, canonical, description, image, recommendationsTag };
};

/**
 * Формирование Мета тегов для страницы "Серии и Туры заездов"
 */
export const getSeriesMeta = (url: string): MetaTags => {
  const title = 'Серии заездов и Туры заездов российского сообществом в Zwift (Звифт)';
  const canonical = serverWoWWW + url;
  const description =
    'Серии и Туры заездов в виртуальном мире Zwift (Звифт) на велотренажерах.';
  const image = 'https://zwiftpower.ru/images/open_graph/series.webp';
  const recommendationsTag = 'series';

  return { title, canonical, description, image, recommendationsTag };
};

/**
 * Формирование Мета тегов для страницы "Статистика"
 */
export const getStatisticsMeta = (url: string): MetaTags => {
  const title = 'Статистика по райдерам и Эвентам в Zwift (Звифт)';
  const canonical = serverWoWWW + url;
  const description =
    'Общая статистика российского сообщества в Zwift (Звифт). Диаграммы по количеству участников в гонках, по возрастным категориям, по типам заездов.';
  const image = 'https://zwiftpower.ru/images/open_graph/statistics.png';
  const recommendationsTag = 'statistics';

  return { title, canonical, description, image, recommendationsTag };
};

/**
 * Формирование Мета тегов для страницы "Рейтинг райдеров по мощности"
 */
export const getLeadersMeta = (url: string): MetaTags => {
  const gender = url.replace('/race/statistics/leaders/', '');
  const genderStr = gender === 'female' ? 'женщин' : 'мужчин';

  const title = `Рейтинг райдеров ${genderStr} по мощности в Zwift (Звифт)`;
  const canonical = serverWoWWW + url;
  const description = `Лидеры по абсолютным и удельным ваттам среди ${genderStr} за последние 90 дней. Интервалы 15 секунд, минута, 5 минут и 20 минут.`;
  const image = `https://zwiftpower.ru/images/open_graph/statistics.png`;
  const recommendationsTag = 'leaders';

  return { title, canonical, description, image, recommendationsTag };
};

/**
 * Формирование Мета тегов для страницы "Статистика райдеров по FTP"
 */
export const getFTPMeta = (url: string): MetaTags => {
  const title = 'Статистика райдеров по FTP в Zwift (Звифт)';
  const canonical = serverWoWWW + url;
  const description =
    'Диаграммы распределения райдеров по FTP (Functional Threshold Power). Диаграммы распределения райдеров по категориям (группам).';
  const image = 'https://zwiftpower.ru/images/open_graph/statistics3.png';
  const recommendationsTag = 'ftp';

  return { title, canonical, description, image, recommendationsTag };
};

/**
 * Формирование Мета тегов для страницы "Статистика райдеров по Racing Score"
 */
export const getRacingScoreMeta = (url: string): MetaTags => {
  const title = 'Статистика райдеров по Racing Score в Zwift (Звифт)';
  const canonical = serverWoWWW + url;
  const description =
    'Диаграммы распределения райдеров по Racing Score (Рейтинговые очки). Диаграммы распределения райдеров по категориям (базовые настройки Звифта).';
  const image = 'https://zwiftpower.ru/images/open_graph/statistics2.png';
  const recommendationsTag = 'ftp';

  return { title, canonical, description, image, recommendationsTag };
};

/**
 * Формирование Мета тегов для страницы "Статистика райдеров по Racing Score"
 */
export const getTeamRankingMeta = (url: string): MetaTags => {
  const title = 'Рейтинг и статистика команд Zwift | Топ команд по результатам заездов';
  const canonical = serverWoWWW + url;
  const description =
    'Полная статистика и рейтинг велокоманд в Zwift. Сравнение команд по результатам выступлений, активности участников и достижениям в заездах. Анализируйте лидеров и прогресс команд.';
  const image = 'https://zwiftpower.ru/images/open_graph/team-ranking.png';
  const recommendationsTag = 'teamRanking';

  return { title, canonical, description, image, recommendationsTag };
};

/**
 * Формирование Мета тегов для страниц, не учтенных в данном обработчике"
 */
export const getMetaOtherPages = (url: string): MetaTags => {
  const title = 'Ride On';
  const canonical = serverWoWWW + url;
  const description =
    'Анонсы, расписание, результаты заездов российского сообщества в Zwift (Звифт).';
  const image = 'https://zwiftpower.ru/images/open_graph/other.png';
  const recommendationsTag = 'ban';

  return { title, canonical, description, image, recommendationsTag };
};

/**
 * Формирование Мета тегов для страницы "Часто задаваемые вопрос"
 */
export const getFaqMeta = (url: string): MetaTags => {
  const title = 'Frequently Asked Questions';
  const canonical = serverWoWWW + url;
  const description =
    'Часто задаваемые вопросы (FAQ). Описание иконок, категорий, поиск джерси из Звифта по названию.';
  const image = 'https://zwiftpower.ru/images/open_graph/4.jpg';
  const recommendationsTag = 'faq';

  return { title, canonical, description, image, recommendationsTag };
};

/**
 * Формирование Мета тегов для страницы "Участники заездов (поиск райдеров)"
 */
export const getRidersMeta = (url: string): MetaTags => {
  const title = 'Участники заездов Zwift | Поиск по списку гонщиков на ZwiftPower.ru';
  const canonical = serverWoWWW + url;
  const description =
    '🔍 Полный список всех райдеров и участников заездов в Zwift. Найдите гонщика, посмотрите его результаты, статистику и рейтинг на ZwiftPower.ru. Анализируйте своих соперников!';
  const image = 'https://zwiftpower.ru/images/open_graph/riders.png';
  const recommendationsTag = 'riders';

  return { title, canonical, description, image, recommendationsTag };
};

/**
 * Формирование Мета тегов для страницы "Трансляции"
 */
export const getStreamsMeta = (url: string): MetaTags => {
  const title = 'Трансляции участников Zwift - Смотрите гонки в реальном времени';
  const canonical = serverWoWWW + url;
  const description =
    'Смотрите трансляции (стримы) участников Zwift в реальном времени. Следите за гонками, обсуждайте стратегии и будьте в курсе всех событий виртуальных велогонок!';
  const image = 'http://zwiftpower.ru/images/open_graph/stream.webp';
  const recommendationsTag = 'streams';

  return { title, canonical, description, image, recommendationsTag };
};

/**
 * Формирование Мета тегов для страницы "Организаторы заездов"
 */
export const getOrganizersPublicMeta = (url: string): MetaTags => {
  const title = 'Организаторы гонок Zwift – Серии заездов, Туры, Коферайды';
  const canonical = serverWoWWW + url;
  const description =
    'Найдите организаторов гонок Zwift! Индивидуальные и командные заезды, серии, туры, TT и коферайды. Выбирайте события и участвуйте в виртуальных заездах! 🚴‍♂️🔥';
  const image = 'http://zwiftpower.ru/images/open_graph/organizers.webp';
  const recommendationsTag = 'organizers';

  return { title, canonical, description, image, recommendationsTag };
};

/**
 * Формирование Мета тегов для страницы "Команды"
 */
export const getTeamsMeta = (url: string): MetaTags => {
  const title = 'Велосипедные команды Zwift – Составы, Участники, Результаты';
  const canonical = serverWoWWW + url;
  const description =
    'Откройте для себя велосипедные команды в Zwift! Составы участников, результаты гонок и рейтинги. Присоединяйтесь к командам и участвуйте в виртуальных заездах вместе! 🚴‍♀️🚴‍♂️🔥';
  const image = 'http://zwiftpower.ru/images/open_graph/teams.png';
  const recommendationsTag = 'teams';

  return { title, canonical, description, image, recommendationsTag };
};

/**
 * Формирование Мета тегов для страницы "Создание команды"
 */
export const getCreateTeamsMeta = (url: string): MetaTags => {
  const title = 'Создать команду на сайте Zwiftpower.ru – Организация и управление';
  const canonical = serverWoWWW + url;
  const description =
    'Создайте собственную велосипедную команду на сайте Zwiftpower.ru! Добавляйте участников, настраивайте профиль команды и участвуйте в гонках, турах и сериях под своим флагом. 🚴‍♂️🚴‍♀️💨';
  const image = 'http://zwiftpower.ru/images/open_graph/teams.png';
  const recommendationsTag = 'createTeams';

  return { title, canonical, description, image, recommendationsTag };
};

/**
 * Формирование Мета тегов для страницы "Документация и справочные материалы"
 */
export const getDocumentationMeta = (url: string): MetaTags => {
  const title = 'Документация и руководства | Zwiftpower.ru – Вся официальная информация';
  const canonical = serverWoWWW + url;
  const description =
    'Полная документация по Zwiftpower.ru: руководство для пользователей, FAQ, гайды для организаторов событий и материалы для разработчиков. Найдите ответы на все ваши вопросы!';
  const image = 'http://zwiftpower.ru/images/open_graph/documentation.jpg';
  const recommendationsTag = 'documentation';

  return { title, canonical, description, image, recommendationsTag };
};

/**
 * Формирование Мета тегов для страницы "Пользовательская документация"
 */
export const getPublicDocumentationMeta = (url: string): MetaTags => {
  const title = 'Руководство пользователя Zwiftpower.ru | Полная инструкция по сайту';
  const canonical = serverWoWWW + url;
  const description =
    'Подробное руководство пользователя по Zwiftpower.ru. Как связать аккаунты, анализировать гонки, понять рейтинг ZP и использовать все возможности платформы для улучшения своих результатов. 🚴‍♂️📊';
  const image = 'http://zwiftpower.ru/images/open_graph/documentation.jpg';
  const recommendationsTag = 'documentation';

  return { title, canonical, description, image, recommendationsTag };
};

/**
 * Формирование Мета тегов для страницы "Документация организатора"
 */
export const getOrganizerDocumentationMeta = (url: string): MetaTags => {
  const title = 'Руководство организатора Zwiftpower | Создание заездов, серий и туров';
  const canonical = serverWoWWW + url;
  const description =
    'Полное руководство по организации мероприятий в Zwift. Как создать одиночный заезд, многодневный тур или серию гонок: настройка этапов, общих правил, категорий и автоматического подсчета очков. 🏁🗓️';
  const image = 'http://zwiftpower.ru/images/open_graph/documentation.jpg';
  const recommendationsTag = 'documentation';

  return { title, canonical, description, image, recommendationsTag };
};

/**
 * Формирование Мета тегов для страницы "Документация разработчика"
 */
export const getDevelopmentDocumentationMeta = (url: string): MetaTags => {
  const title = 'API и документация для разработчиков | Zwiftpower Developer Portal';
  const canonical = serverWoWWW + url;
  const description =
    'Техническая документация и API для интеграции с Zwiftpower. Получите доступ к данным гонок, профилей гонщиков и результатов. Руководство по аутентификации, примерам запросов и форматам данных (JSON). 🚴‍♂️💻';
  const image = 'http://zwiftpower.ru/images/open_graph/documentation.jpg';
  const recommendationsTag = 'documentation';

  return { title, canonical, description, image, recommendationsTag };
};

/**
 * Формирование Мета тегов для страницы "Сервисы на сайте"
 */
export const getSiteServicesMeta = (url: string): MetaTags => {
  const title = 'Платные услуги и подписки | Организатор заездов ZwiftPower.ru';
  const canonical = serverWoWWW + url;
  const description =
    'Тарифы на услуги организатора заездов в Zwift. Создание серий, туров с полной интеграцией. Расширенные настройки: категории, маршруты, лимиты мощности.';
  const image = 'http://zwiftpower.ru/images/open_graph/price.png';
  const recommendationsTag = 'price';

  return { title, canonical, description, image, recommendationsTag };
};

/**
 * Формирование Мета тегов для страницы "Розыгрыши призов"
 */
export const getPrizesAllMeta = (url: string): MetaTags => {
  const title = 'Розыгрыши призов заездов Zwift – Победители и призы | ZwiftPower.ru';
  const canonical = serverWoWWW + url;
  const description =
    'Все розыгрыши призов от организаторов заездов Zwift: призы, количество, правила и победители. Смотрите результаты розыгрышей и узнавайте, к кому обращаться за призом.';
  const image = 'http://zwiftpower.ru/images/open_graph/other.png';
  const recommendationsTag = 'prizes';

  return { title, canonical, description, image, recommendationsTag };
};
