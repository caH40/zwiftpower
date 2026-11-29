import React from 'react';

import MyTooltip from '../../HOC/MyTooltip';

import styles from './icon.module.css';

/**
 * Иконка розыгрыша (игральная кость).
 */
function IconDraw({ squareSize = 24, tooltip }) {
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
          {/* Кость */}
          <rect x="3.5" y="3.5" width="17" height="17" rx="4" stroke="black" strokeWidth="2" />
          {/* Точки */}
          <circle cx="8.5" cy="8.5" r="1.6" fill="black" />
          <circle cx="12" cy="12" r="1.6" fill="black" />
          <circle cx="15.5" cy="15.5" r="1.6" fill="black" />
        </svg>
      </div>
    </MyTooltip>
  );
}

export default IconDraw;
