import cn from 'classnames';

import styles from './Pagination.module.css';

/** Кнопка-стрелка пагинации. Используется также для перелистывания карт маршрутов. */
function PaginationArrow({
  direction = 'prev',
  onClick,
  disabled = false,
  className,
  ariaLabel,
}) {
  const isPrevious = direction === 'prev';
  const label = ariaLabel ?? (isPrevious ? 'Предыдущая страница' : 'Следующая страница');

  return (
    <button
      type="button"
      className={cn(styles.item, styles.arrow, className)}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
    >
      {isPrevious ? '<<' : '>>'}
    </button>
  );
}

export default PaginationArrow;
