const SEGMENT_TYPE_WORDS = new Set(['sprint', 'спринт', 'climb', 'подъем', 'kom', 'qom']);

/**
 * Короткое название сегмента для заголовка столбца таблицы зачётов.
 */
export const getShortSegmentColumnName = (name) => {
  const words = String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  while (
    words.length > 1 &&
    SEGMENT_TYPE_WORDS.has(words[words.length - 1].toLowerCase().replace('ё', 'е'))
  ) {
    words.pop();
  }

  return words[0] ?? name ?? '';
};
