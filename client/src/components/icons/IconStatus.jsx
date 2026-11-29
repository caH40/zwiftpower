import React from 'react';

import MyTooltip from '../../HOC/MyTooltip';

import styles from './icon.module.css';

/**
 * Иконка статуса (состояния).
 */
function IconStatus({ squareSize = 24, tooltip }) {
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
          {/* Плашка статуса */}
          <rect x="3.5" y="3.5" width="17" height="17" rx="3.5" stroke="black" strokeWidth="2" />
          {/* Отметка */}
          <path
            d="M8 12.3L10.7 15L15.8 9.3"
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

export default IconStatus;
