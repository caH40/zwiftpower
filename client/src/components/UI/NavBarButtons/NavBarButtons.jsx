import { useEffect, useRef, useState } from 'react';
import cn from 'classnames';

import { getNavStyle } from '../../../hook/getNavStyle';
import IconOpenClose from '../../icons/IconOpenClose';

// Оформление кнопок и выпадающего списка то же, что у разделов статистики.
import styles from '../NavBarStatistics/NavBarProfile.module.css';

/**
 * Панель кнопок с выпадающим списком на узких экранах.
 * Оформление и поведение как у навигации по разделам статистики.
 *
 * @param {Object} props - Пропсы компонента.
 * @param {Array<{ id: string|number, name: string }>} props.items - Кнопки панели.
 * @param {string|number} [props.activeId] - Id активной кнопки.
 * @param {(id: string|number) => void} props.onSelect - Обработчик выбора кнопки.
 * @param {string} [props.ariaLabel] - Подпись выпадающего списка.
 * @param {string} [props.selectButtonClassName] - Дополнительный класс кнопки выпадающего списка.
 * @param {string} [props.selectBoxClassName] - Дополнительный класс обёртки выпадающего списка.
 * @param {boolean} [props.fitLongestItem] - Подгонять ширину списка под самую длинную подпись пункта.
 */
function NavBarButtons({
  items,
  activeId,
  onSelect,
  ariaLabel = 'Разделы',
  selectButtonClassName,
  selectBoxClassName,
  fitLongestItem = false,
}) {
  const [isSelectOpened, setIsSelectOpened] = useState(false);
  const selectRef = useRef(null);

  // Активная кнопка (для выпадающего списка на узких экранах).
  const activeItem = items.find((item) => item.id === activeId) ?? items[0];

  // Самая длинная подпись — задаёт минимальную ширину выпадающего списка.
  const longestItemName = items.reduce(
    (longest, { name }) => (String(name).length > longest.length ? String(name) : longest),
    ''
  );

  // Закрытие выпадающего списка при выборе другой кнопки.
  useEffect(() => {
    setIsSelectOpened(false);
  }, [activeId]);

  // Закрытие выпадающего списка по клику вне его и по нажатию Escape.
  useEffect(() => {
    if (!isSelectOpened) {
      return undefined;
    }

    const handleClickOutside = (event) => {
      if (selectRef.current && !selectRef.current.contains(event.target)) {
        setIsSelectOpened(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setIsSelectOpened(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isSelectOpened]);

  if (!items.length) {
    return null;
  }

  return (
    <nav className={styles.box}>
      {/* Кнопки (на широких экранах) */}
      <div className={styles.buttons}>
        {items.map((item, index) => (
          <button
            type="button"
            className={getNavStyle(item.id === activeItem?.id, index, styles, items.length)}
            onClick={() => onSelect(item.id)}
            key={item.id}
          >
            {item.name}
          </button>
        ))}
      </div>

      {/* Выпадающий список на узких экранах, когда кнопки не помещаются.
          Длинный список прокручивается по высоте. */}
      <div className={styles.selectWrapper} ref={selectRef}>
        <div className={cn(styles.selectBox, selectBoxClassName)}>
          <button
            type="button"
            className={cn(styles.select, styles.select__button, selectButtonClassName)}
            aria-label={ariaLabel}
            aria-expanded={isSelectOpened}
            onClick={() => setIsSelectOpened((prev) => !prev)}
          >
            {activeItem?.name}
            {fitLongestItem && (
              <span className={styles.selectSizer} aria-hidden="true">
                {longestItemName}
              </span>
            )}
          </button>

          {/* Стрелка подсказывает, что это выпадающий список */}
          <IconOpenClose isOpened={isSelectOpened} />

          {isSelectOpened && (
            <ul className={styles.selectList}>
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={cn(styles.selectList__item, styles.selectList__item_button, {
                      [styles.selectList__item_active]: item.id === activeItem?.id,
                    })}
                    onClick={() => {
                      onSelect(item.id);
                      setIsSelectOpened(false);
                    }}
                  >
                    {item.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </nav>
  );
}

export default NavBarButtons;
