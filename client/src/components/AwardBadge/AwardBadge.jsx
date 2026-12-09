import { Link } from 'react-router-dom';
import cn from 'classnames/bind';

import styles from './AwardBadge.module.css';

const cx = cn.bind(styles);

/**
 * Награда: изображение бейджа (SVG) с подписями под ним либо временная фигура
 * с надписью внутри, пока для награды нет изображения.
 *
 * @param {Object} props - Пропсы компонента.
 * @param {string} [props.to] - Ссылка на источник награды.
 * @param {string} [props.image] - Путь к изображению бейджа.
 * @param {string} [props.caption] - Верхняя подпись (место, зачёт).
 * @param {string} [props.title] - Название награды (интервал, сегмент, серия).
 * @param {string} [props.value] - Значение награды (мощность, время, победы).
 * @param {number} [props.place] - Место 1–3 (цвет фигуры).
 * @param {string} [props.tooltip] - Подсказка при наведении.
 */
export default function AwardBadge({ to, image, caption, title, value, place = 3, tooltip }) {
  // Готовое изображение бейджа: подписи размещаются под ним, чтобы не перекрывать рисунок.
  if (image) {
    const content = (
      <>
        <img className={styles.badge__image} src={image} alt="" />
        {!!caption && <span className={styles.badge__caption}>{caption}</span>}
        {!!title && <span className={styles.badge__title}>{title}</span>}
        {!!value && <span className={styles.badge__value}>{value}</span>}
      </>
    );

    return to ? (
      <Link className={styles.badge} to={to} title={tooltip} aria-label={tooltip}>
        {content}
      </Link>
    ) : (
      <div className={styles.badge} title={tooltip}>
        {content}
      </div>
    );
  }

  // Временная фигура с надписью внутри, пока для награды нет изображения.
  const content = (
    <>
      {!!caption && <span className={styles.shape__caption}>{caption}</span>}
      {!!title && <span className={styles.shape__title}>{title}</span>}
      {!!value && <span className={styles.shape__value}>{value}</span>}
    </>
  );

  const className = cx('shape', {
    shape_place1: place === 1,
    shape_place2: place === 2,
    shape_place3: place === 3,
  });

  return to ? (
    <Link className={className} to={to} title={tooltip} aria-label={tooltip}>
      {content}
    </Link>
  ) : (
    <div className={className} title={tooltip}>
      {content}
    </div>
  );
}
