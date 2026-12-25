import cn from 'classnames';

import MyTooltip from '../../HOC/MyTooltip';

import styles from './IconComparisonRow.module.css';

/**
 * Переключатель участия райдера в сравнении.
 */
function IconComparisonRow({ isActive, getClick, squareSize = 22, ariaLabel }) {
  const tooltip = isActive ? 'Убрать райдера из сравнения' : 'Добавить райдера для сравнения';

  return (
    <MyTooltip tooltip={tooltip}>
      <button
        type="button"
        className={cn(styles.button, { [styles.active]: isActive })}
        onClick={getClick}
        aria-label={ariaLabel || tooltip}
        aria-pressed={isActive}
      >
        <svg
          width={squareSize}
          height={squareSize}
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M4 4V20H21"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M4 4L2.5 6.5M4 4L5.5 6.5M21 20L18.5 18.5M21 20L18.5 21.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M4 20C7.5 19 9 15 11.5 12.5C13.5 10.5 16.5 8 21 6"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M4 20C8 20 10 18 12.5 16.5C15.5 14.5 17.5 14 21 13"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <circle cx="4" cy="20" r="1.25" fill="currentColor" />
        </svg>
      </button>
    </MyTooltip>
  );
}

export default IconComparisonRow;
