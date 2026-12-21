import { NavLink, useParams } from 'react-router-dom';

import { getButtonClasses } from '../../../../utils/buttonClasses';
import buttonStyles from '../ButtonForFilter/ButtonForFilter.module.css';

import styles from './MenuOrganizerSeries.module.css';

const menuItems = [
  { name: 'Главная', path: '', end: true },
  { name: 'Этапы', path: '/stages' },
  { name: 'Сегментные зачёты', path: '/segment-scoring' },
];

/**
 * Навигация между страницами редактирования серии заездов.
 */
function MenuOrganizerSeries() {
  const { seriesId } = useParams();
  const basePath = `/organizer/series/edit/${seriesId}`;

  return (
    <nav className={styles.box}>
      {menuItems.map((menuItem, index) => (
        <NavLink
          key={menuItem.name}
          className={({ isActive }) =>
            getButtonClasses({
              isActive,
              index,
              styles: buttonStyles,
              quantityBtn: menuItems.length,
            })
          }
          to={`${basePath}${menuItem.path}`}
          end={menuItem.end}
        >
          {menuItem.name}
        </NavLink>
      ))}
    </nav>
  );
}

export default MenuOrganizerSeries;
