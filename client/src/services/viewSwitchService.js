/**
 * Сервис переключения вариантов отображения страниц (карточки/таблица).
 * Выбранный вариант сохраняется в localStorage и восстанавливается при следующем визите.
 */

// Вариант отображения по умолчанию.
export const DEFAULT_VIEW = 'cards';

// Варианты отображения страницы.
export const VIEW_OPTIONS = [
  { value: 'cards', label: 'Карточки' },
  { value: 'table', label: 'Таблица' },
];

/**
 * Проверяет, что значение является одним из вариантов отображения.
 * @param {string} view - Значение из localStorage.
 * @returns {boolean} true, если значение поддерживается.
 */
function isViewValue(view) {
  return VIEW_OPTIONS.some((option) => option.value === view);
}

/**
 * Чтение сохранённого варианта отображения.
 * @param {string} storageKey - Ключ хранения в localStorage.
 * @returns {'cards' | 'table'} Сохранённый вариант или вариант по умолчанию.
 */
export function getView(storageKey) {
  try {
    const view = window.localStorage.getItem(storageKey);

    return isViewValue(view) ? view : DEFAULT_VIEW;
  } catch {
    return DEFAULT_VIEW;
  }
}

/**
 * Сохранение выбранного варианта отображения.
 * @param {string} storageKey - Ключ хранения в localStorage.
 * @param {'cards' | 'table'} view - Выбранный вариант.
 */
export function saveView(storageKey, view) {
  try {
    window.localStorage.setItem(storageKey, view);
  } catch {
    // Хранилище недоступно (приватный режим браузера) — вариант остаётся только в состоянии страницы.
  }
}
