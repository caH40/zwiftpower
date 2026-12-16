import { useState } from 'react';

import { VIEW_OPTIONS, getView, saveView } from '../services/viewSwitchService';

/**
 * Переключение варианта отображения страницы (карточки/таблица).
 * Выбор сохраняется в localStorage под переданным ключом.
 * @param {string} storageKey - Ключ хранения выбранного варианта в localStorage.
 * @returns {{ view: string, changeView: (view: string) => void, viewOptions: Array<Object> }} Текущий вариант,
 *   обработчик переключения и список вариантов для кнопок.
 */
export function useViewSwitch(storageKey) {
  const [view, setView] = useState(() => getView(storageKey));

  const changeView = (nextView) => {
    setView(nextView);
    saveView(storageKey, nextView);
  };

  return { view, changeView, viewOptions: VIEW_OPTIONS };
}
