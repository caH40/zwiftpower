import React from 'react';

import MyTooltip from '../../../HOC/MyTooltip';

import styles from '../icon.module.css';

function IconParamsIncline({ squareSize = 24, tooltip, bgColor }) {
  return (
    <MyTooltip tooltip={tooltip}>
      <div className={styles.box__rules} style={{ width: squareSize, height: squareSize }}>
        <svg
          width="30"
          height="30"
          viewBox="0 0 30 30"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M13.7 8.9A4.8 4.8 0 1 1 4.1 8.9A4.8 4.8 0 1 1 13.7 8.9ZM11.3 8.9A2.4 2.4 0 1 1 6.5 8.9A2.4 2.4 0 1 1 11.3 8.9ZM25.9 21.1A4.8 4.8 0 1 1 16.3 21.1A4.8 4.8 0 1 1 25.9 21.1ZM23.5 21.1A2.4 2.4 0 1 1 18.7 21.1A2.4 2.4 0 1 1 23.5 21.1Z"
            fill={bgColor ? bgColor : 'black'}
          />
          <path
            d="M6.26 25.86L25.86 6.26L23.74 4.14L4.14 23.74Z"
            fill={bgColor ? bgColor : 'black'}
          />
        </svg>
      </div>
    </MyTooltip>
  );
}

export default IconParamsIncline;
