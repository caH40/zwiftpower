import { Helmet } from 'react-helmet-async';

import { serverFront } from '../../config/environment';

/**
 * Формирование Мета тегов для страницы "Профиль пользователя"
 */
export const HelmetProfile = ({ profileId, firstName, lastName, image, page }) => {
  const rider = `${firstName} ${lastName}`;

  const canonical = `${serverFront}/profile/${profileId}/${page}`;

  // Формирование описания. По умолчанию описание главной страницы профиля с результатами заездов.
  let descriptionRaw = `Профиль райдера ${rider}. Результаты заездов в Zwift (Звифт).`;

  let titleRaw = `Результаты заездов ${rider}`;

  switch (page) {
    case 'power':
      descriptionRaw = `Кривая мощности за 90 дней ${rider} в Zwift (Звифт). Сравнение кривых мощности за разные заезды.`;

      titleRaw = `Диаграмма мощности ${rider}`;
      break;

    case 'racing-score':
      descriptionRaw = `Диаграмма изменения гоночного рейтинга (Racing Score) райдера ${rider} в Zwift (Звифт).`;

      titleRaw = `Диаграмма изменения Racing Score для райдера ${rider}`;
      break;

    case 'weight-and-height':
      descriptionRaw = `График изменения веса райдера ${rider} в Zwift (Звифт). График контроля изменения роста.`;

      titleRaw = `Диаграмма изменения веса райдера ${rider}`;
      break;

    case 'segments':
      descriptionRaw = `Лучшие результаты райдера ${rider} на сегментах Zwift (Звифт): время, мощность и удельная мощность.`;

      titleRaw = `Лучшие результаты на сегментах ${rider}`;
      break;

    case 'awards':
      descriptionRaw = `Награды райдера ${rider} в Zwift (Звифт): места в топ-3 по мощности и сегментам, победы в серии Catchup.`;

      titleRaw = `Награды райдера ${rider}`;
      break;
  }

  // Запрещены двойные кавычки в мета тегах.
  const description = descriptionRaw.replace(/"/g, '');
  const title = titleRaw.replace(/"/g, '');

  const recommendationsTag = 'profile';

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
