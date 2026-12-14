import React from 'react';

import MyTooltip from '../../HOC/MyTooltip';

import styles from './icon.module.css';

/**
 * Иконка «Личные очки» для заголовка столбца таблицы.
 */
function IconPersonalPoints({ squareSize = 24, tooltip = 'Личные очки' }) {
  return (
    <MyTooltip tooltip={tooltip}>
      <div className={styles.box__rules} style={{ width: squareSize, height: squareSize }}>
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="12" cy="12" r="9.5" stroke="black" strokeWidth="2" />
          <path
            d="M12 6.4L13.75 9.9L17.6 10.45L14.8 13.1L15.45 16.85L12 15.05L8.55 16.85L9.2 13.1L6.4 10.45L10.25 9.9L12 6.4Z"
            fill="black"
          />
        </svg>
      </div>
    </MyTooltip>
  );
}

export default IconPersonalPoints;
