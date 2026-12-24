/**
 * Маркер категории в имени райдера.
 * Учитывает кириллические двойники и варианты написания W/B, W-B, W\B.
 */
const CATEGORY_MARKER_PATTERN = [
  String.raw`(?<![\p{L}\p{N}.])`,
  String.raw`(?:(?:W(?:[ABCD\u0410\u0412\u0421]|[/\\-][ABCD\u0410\u0412\u0421])`,
  String.raw`|[ABC\u0410\u0412\u0421]\+)`,
  String.raw`|(?!^)[ABCDE\u0410\u0412\u0421\u0415])`,
  String.raw`(?![\p{L}\p{N}.])`,
].join('');

const CATEGORY_MARKER_REGEX = new RegExp(CATEGORY_MARKER_PATTERN, 'giu');

const CYRILLIC_TO_LATIN = {
  '\u0410': 'A',
  '\u0412': 'B',
  '\u0421': 'C',
  '\u0415': 'E',
};

/**
 * Нормализация маркера категории.
 */
const normalizeCategoryMarker = (marker) =>
  marker
    .replace(/[/\\-]/g, '')
    .replace(/[\u0410\u0412\u0421\u0415]/g, (letter) => CYRILLIC_TO_LATIN[letter])
    .toUpperCase();

/**
 * Получение категории из имени райдера.
 */
export const getCategoryMarker = (firstName, lastName) => {
  const name = `${firstName ?? ''} ${lastName ?? ''}`.replace(/\s+/g, ' ').trim();
  const marker = name.match(CATEGORY_MARKER_REGEX)?.[0];

  return marker ? normalizeCategoryMarker(marker) : null;
};

/**
 * Приведение категории результата к отображаемому виду (APlus → A+).
 */
const normalizeCategory = (category) =>
  String(category ?? '')
    .trim()
    .toUpperCase()
    .replace(/PLUS$/, '+') || null;

/**
 * Проверка категории из имени относительно категории результата и категории заезда.
 * @returns
 * {{
 *   kind: 'missing' | 'mismatch' | 'movedAfterRace';
 *   marker: string | null;
 *   group: string;
 *   newGroup?: string;
 * } | null}
 */
export const getCategoryMismatch = ({ firstName, lastName, category, categoryInRace }) => {
  const marker = getCategoryMarker(firstName, lastName);
  const currentCategory = normalizeCategory(category);
  const raceCategory = normalizeCategory(categoryInRace) ?? currentCategory;

  if (!currentCategory && !raceCategory) {
    return null;
  }

  const group = currentCategory ?? raceCategory;

  if (!marker) {
    return { kind: 'missing', marker: null, group };
  }

  if (marker === currentCategory) {
    return null;
  }

  if (marker === raceCategory) {
    return currentCategory && raceCategory !== currentCategory
      ? { kind: 'movedAfterRace', marker, group: raceCategory, newGroup: currentCategory }
      : null;
  }

  return { kind: 'mismatch', marker, group };
};
