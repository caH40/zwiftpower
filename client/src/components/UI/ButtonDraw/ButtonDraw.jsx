import { Link } from 'react-router-dom';

import styles from './ButtonDraw.module.css';

/**
 * "Кнопка" ссылка на страницу розыгрыша призов.
 *
 * @param {Object} props - Пропсы компонента.
 * @param {string} props.href - Ссылка.
 * @param {React.ReactNode} props.children - Текст кнопки.
 */
export default function ButtonDraw({ href, children }) {
  return (
    <Link to={href} className={styles.btn}>
      {children}
    </Link>
  );
}
