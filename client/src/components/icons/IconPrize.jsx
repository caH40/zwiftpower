import React from 'react';

import MyTooltip from '../../HOC/MyTooltip';

import styles from './icon.module.css';

function IconPrize({ squareSize = 24, tooltip }) {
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
          {/* Крышка коробки */}
          <rect x="2.5" y="6" width="19" height="4.5" rx="1" fill="#222020" />
          {/* Коробка */}
          <rect x="4" y="10.5" width="16" height="11" rx="1" fill="#222020" />
          {/* Лента */}
          <rect x="11" y="6" width="2" height="15.5" fill="#f6f8fa" />
          {/* Бантик */}
          <path
            d="M12 6c-1.9 0-3.4-1.2-3.4-2.6 0-.9.8-1.4 1.7-1.4 1.2 0 1.7 1.2 1.7 2.4 0-1.2.5-2.4 1.7-2.4.9 0 1.7.5 1.7 1.4C15.4 4.8 13.9 6 12 6Z"
            fill="#222020"
          />
        </svg>
      </div>
    </MyTooltip>
  );
}

export default IconPrize;
