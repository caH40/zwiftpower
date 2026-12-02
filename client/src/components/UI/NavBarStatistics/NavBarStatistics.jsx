import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import cn from 'classnames';

import { getNavStyle } from '../../../hook/getNavStyle';
import { getActivePage } from '../../../hook/getActivePage';
import { addClasses as cns } from '../../../utils/additional-classes';
import { statisticsButtons as buttons } from '../../../assets/statistics-buttons';
import IconOpenClose from '../../icons/IconOpenClose';

import styles from './NavBarProfile.module.css';

function NavBarStatistics({ addCls }) {
  const { pathname } = useLocation();
  const [isSelectOpened, setIsSelectOpened] = useState(false);
  const selectRef = useRef(null);

  // Текущий раздел статистики (для выпадающего списка на узких экранах).
  const activeButton =
    buttons.find((buttonLink) => getActivePage(pathname, buttonLink.page, 'main', 'leaders')) ??
    buttons[0];

  // Закрытие выпадающего списка при переходе в другой раздел.
  useEffect(() => {
    setIsSelectOpened(false);
  }, [pathname]);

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

  return (
    <nav className={cn(styles.box, cns(styles, addCls))}>
      {/* Кнопки разделов (на широких экранах) */}
      <div className={styles.buttons}>
        {buttons.map((buttonLink, index) => (
          <NavLink
            className={() =>
              getNavStyle(
                getActivePage(pathname, buttonLink.page, 'main', 'leaders'),
                index,
                styles,
                buttons.length
              )
            }
            to={`/race/statistics/${buttonLink.page}`}
            key={buttonLink.id}
          >
            {buttonLink.name}
          </NavLink>
        ))}
      </div>

      {/* Выпадающий список разделов на узких экранах, когда кнопки не помещаются.
          Показывается весь список целиком, без внутренней прокрутки. */}
      <div className={styles.selectWrapper} ref={selectRef}>
        <div className={styles.selectBox}>
          <button
            type="button"
            className={cn(styles.select, styles.select__button)}
            aria-label="Раздел статистики"
            aria-expanded={isSelectOpened}
            onClick={() => setIsSelectOpened((prev) => !prev)}
          >
            {activeButton.name}
          </button>

          {/* Стрелка подсказывает, что это выпадающий список */}
          <IconOpenClose isOpened={isSelectOpened} />

          {isSelectOpened && (
            <ul className={styles.selectList}>
              {buttons.map((buttonLink) => (
                <li key={buttonLink.id}>
                  <NavLink
                    className={cn(styles.selectList__item, {
                      [styles.selectList__item_active]: buttonLink.page === activeButton.page,
                    })}
                    to={`/race/statistics/${buttonLink.page}`}
                  >
                    {buttonLink.name}
                  </NavLink>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </nav>
  );
}

export default NavBarStatistics;
