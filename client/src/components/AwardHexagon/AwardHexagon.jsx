import { Link } from 'react-router-dom';
import cn from 'classnames/bind';

import styles from './AwardHexagon.module.css';

const cx = cn.bind(styles);

/**
 * Награда в виде шестиугольника с надписью внутри.
 *
 * @param {Object} props - Пропсы компонента.
 * @param {string} [props.to] - Ссылка на источник награды.
 * @param {string} [props.caption] - Верхняя подпись (место, зачёт).
 * @param {string} [props.title] - Название награды (интервал, сегмент, серия).
 * @param {string} [props.value] - Значение награды (мощность, время, победы).
 * @param {number} [props.place] - Место 1–3 (цвет шестиугольника).
 * @param {string} [props.tooltip] - Подсказка при наведении.
 */
export default function AwardHexagon({ to, caption, title, value, place = 3, tooltip }) {
  const content = (
    <>
      {!!caption && <span className={styles.hex__caption}>{caption}</span>}
      {!!title && <span className={styles.hex__title}>{title}</span>}
      {!!value && <span className={styles.hex__value}>{value}</span>}
    </>
  );

  const className = cx('hex', {
    hex_place1: place === 1,
    hex_place2: place === 2,
    hex_place3: place === 3,
  });

  return to ? (
    <Link className={className} to={to} title={tooltip}>
      {content}
    </Link>
  ) : (
    <div className={className} title={tooltip}>
      {content}
    </div>
  );
}
