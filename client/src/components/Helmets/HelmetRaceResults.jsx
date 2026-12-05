import { Helmet } from 'react-helmet-async';

import { serverFront } from '../../config/environment';
import { getTimerLocal } from '../../utils/date-local';
import { millisecondsInWeekDays } from '../../assets/dates';

/**
 * Формирование Мета тегов для страницы "Результаты заезда"
 */
export const HelmetRaceResults = ({
  eventId,
  page = 'results',
  image,
  name,
  eventStart,
  organizer,
  typeRaceCustom,
}) => {
  // подготовка данных
  const eventStartLocal = getTimerLocal(eventStart, 'DDMMYY');

  const titleRaw = `Результаты заезда '${name}'`;
  // запрещены двойные кавычки в мета тегах
  const title = titleRaw.replace(/"/g, '');
  const canonical = `${serverFront}/race/${page}/${eventId}`;
  const descriptionRaw = `Результаты заезда '${name}' от ${eventStartLocal}, организованного командой '${organizer}' в виртуальном мире Zwift (Звифт).`;
  // запрещены двойные кавычки в мета тегах
  const description = descriptionRaw.replace(/"/g, '');
  // показывать результаты, которые не старше недели
  const today = Date.now();
  const actualPage = new Date(eventStart).getTime() > today - millisecondsInWeekDays;

  const recommendationsTag = actualPage ? 'need_show' : 'ban';
  return (
    <Helmet>
      <link rel="canonical" href={canonical} />
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta property="og:title" content={title} />
      <meta property="og:url" content={canonical} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />
      <meta property="yandex_recommendations_tag" content={recommendationsTag} />
    </Helmet>
  );
};
