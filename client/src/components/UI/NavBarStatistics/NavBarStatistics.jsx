import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import cn from 'classnames';

import { getNavStyle } from '../../../hook/getNavStyle';
import { getActivePage } from '../../../hook/getActivePage';
import { addClasses as cns } from '../../../utils/additional-classes';
import { statisticsButtons as buttons } from '../../../assets/statistics-buttons';
import IconOpenClose from '../../icons/IconOpenClose';

import styles from './NavBarProfile.module.css';

function NavBarStatistics({ addCls }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // Текущий раздел статистики (для выпадающего списка на узких экранах).
  const activeButton =
    buttons.find((buttonLink) => getActivePage(pathname, buttonLink.page, 'main', 'leaders')) ??
    buttons[0];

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

      {/* Выпадающий список разделов (на узких экранах, когда кнопки не помещаются) */}
      <div className={styles.selectWrapper}>
        <div className={styles.selectBox}>
          <select
            className={styles.select}
            aria-label="Раздел статистики"
            value={activeButton.page}
            onChange={(event) => navigate(`/race/statistics/${event.target.value}`)}
          >
            {buttons.map((buttonLink) => (
              <option key={buttonLink.id} value={buttonLink.page}>
                {buttonLink.name}
              </option>
            ))}
          </select>

          {/* Стрелка как на кнопке «Данные CP» — подсказывает, что это выпадающий список */}
          <IconOpenClose isOpened={false} />
        </div>
      </div>
    </nav>
  );
}

export default NavBarStatistics;
