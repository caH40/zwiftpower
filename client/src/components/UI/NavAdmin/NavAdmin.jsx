import { NavLink, useLocation } from 'react-router-dom';
import classNames from 'classnames/bind';

import styles from './NavAdmin.module.css';

const cx = classNames.bind(styles);

/**
 * Панель админа/модератора/организатора.
 *
 * @param {{ items : {to:string,title:string,icon:React.JSX.Element,activeOn?:string}[] }} props -
 * items: to — путь страницы, title — название блока в меню, icon — иконка,
 * activeOn — префикс пути для подсветки пункта на вложенных страницах.
 */
function NavAdmin({ items }) {
  const { pathname } = useLocation();

  return (
    <nav className={cx('wrapper')}>
      <ul className={cx('list')}>
        {items.map((item) => {
          const Icon = item.icon;

          // activeOn позволяет подсвечивать родительский пункт на всех вложенных страницах раздела.
          const activePrefix = item.activeOn || item.to;
          const isActive =
            pathname === activePrefix || pathname.startsWith(`${activePrefix}/`);

          return (
            <li key={item.to}>
              <NavLink to={item.to} className={cx('link')}>
                <div className={cx('link__box')}>
                  <Icon isActive={isActive} color={'#444444'} />
                  <span className={cx({ active: isActive })}>{item.title}</span>
                </div>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default NavAdmin;
