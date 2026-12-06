/**
 * Форматирование параметров сегмента для страницы сегмента.
 * Если значения нет (null/undefined), возвращается null — такой параметр не показывается.
 */

/**
 * Дистанция сегмента: меньше километра — в метрах, иначе в километрах.
 *
 * @param {number|null} distanceInKilometers - Дистанция, км.
 * @returns {string|null} Форматированная дистанция.
 */
export function formatDistance(distanceInKilometers) {
  if (distanceInKilometers == null) {
    return null;
  }

  if (distanceInKilometers < 1) {
    return `${Math.round(distanceInKilometers * 1000)} м`;
  }

  return `${distanceInKilometers.toFixed(2)} км`;
}

/**
 * Набор высоты на сегменте.
 *
 * @param {number|null} elevationInMeters - Набор высоты, м.
 * @returns {string|null} Форматированный набор высоты.
 */
export function formatElevation(elevationInMeters) {
  return elevationInMeters != null ? `${Math.round(elevationInMeters)} м` : null;
}

/**
 * Средний уклон сегмента.
 *
 * @param {number|null} inclineInPercent - Уклон, %.
 * @returns {string|null} Форматированный уклон.
 */
export function formatIncline(inclineInPercent) {
  return inclineInPercent != null ? `${inclineInPercent.toFixed(1)} %` : null;
}
