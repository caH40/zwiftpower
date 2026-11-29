import React from 'react';

import MyTooltip from '../../HOC/MyTooltip';

import styles from './icon.module.css';

/**
 * Иконка изображения (картинки).
 */
function IconImage({ squareSize = 24, tooltip }) {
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
          {/* Рамка изображения */}
          <rect x="1" y="4" width="22" height="16" rx="2" stroke="black" strokeWidth="2" />
          {/* Солнце */}
          <circle cx="8" cy="9" r="2" fill="black" />
          {/* Горы */}
          <path
            d="M2 18.5L8.5 12L13.5 17L17 13.5L22 18.5"
            stroke="black"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </MyTooltip>
  );
}

export default IconImage;
