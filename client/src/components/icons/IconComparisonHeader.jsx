import MyTooltip from '../../HOC/MyTooltip';

import styles from './icon.module.css';

/**
 * Иконка столбца сравнения: оси XY и две кривые из начала координат.
 */
function IconComparisonHeader({ squareSize = 24, tooltip = 'Сравнение' }) {
  return (
    <MyTooltip tooltip={tooltip}>
      <div className={styles.box__rules} style={{ width: squareSize, height: squareSize }}>
        <svg
          width="24"
          height="24"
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
      </div>
    </MyTooltip>
  );
}

export default IconComparisonHeader;
