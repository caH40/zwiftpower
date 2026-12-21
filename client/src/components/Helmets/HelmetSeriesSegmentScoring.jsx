import { Helmet } from 'react-helmet-async';

import { serverFront } from '../../config/environment';

/**
 * Формирование метатегов для страницы сегментных зачётов серии заездов.
 */
export const HelmetSeriesSegmentScoring = ({
  urlSlug,
  name,
  dateStart,
  dateEnd,
  organizer,
  description,
  imageSrc,
  scope,
  mode,
  gender,
}) => {
  const scopePath = scope === 0 ? 'general' : String(scope);
  const scopeLabel = scope === 0 ? 'Общий зачёт' : `Этап ${scope}`;
  const modeLabel = mode === 'climb' ? 'Гора' : 'Спринт';
  const genderLabel = gender === 'female' ? 'Женщины' : 'Мужчины';

  const title = `Сегментные зачёты: ${name} — ${scopeLabel}, ${modeLabel}, ${genderLabel} с ${dateStart} по ${dateEnd}, Звифт. Организатор: ${organizer}`;
  const descriptionCurrent = description
    ? `${description} Сегментные зачёты: ${scopeLabel}, ${modeLabel}, ${genderLabel}.`
    : `Сегментные зачёты серии "${name}" (${dateStart}-${dateEnd}): ${scopeLabel}, ${modeLabel}, ${genderLabel}. Организатор: ${organizer}.`;
  const canonical = `${serverFront}/series/${urlSlug}/results/segment-scoring/${scopePath}/${mode}/${gender}`;
  const image = imageSrc || 'https://zwiftpower.ru/images/open_graph/series.webp';

  return (
    <Helmet>
      <link rel="canonical" href={canonical} />
      <title>{title}</title>
      <meta name="description" content={descriptionCurrent} />
      <meta property="og:title" content={title} />
      <meta property="og:url" content={canonical} />
      <meta property="og:description" content={descriptionCurrent} />
      <meta property="og:image" content={image} />
      <meta property="yandex_recommendations_tag" content="series" />
    </Helmet>
  );
};
