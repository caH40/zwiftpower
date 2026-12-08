import React from 'react';

import MyTooltip from '../../HOC/MyTooltip';

import styles from './icon.module.css';

/**
 * Метка статуса участника: круг с буквой (З — зарегистрирован, У — участвовал).
 *
 * @param {Object} props - Пропсы компонента.
 * @param {string} props.letter - Буква метки.
 * @param {number} [props.squareSize] - Размер метки, px.
 * @param {string} [props.tooltip] - Подсказка при наведении.
 * @param {string} [props.bgColor] - Цвет заливки круга.
 */
function IconStatusLetter({ letter, squareSize = 24, tooltip, bgColor = '#43A047' }) {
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
          <circle cx="12" cy="12" r="11" fill={bgColor} />
          <text
            x="12"
            y="16.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="13"
            fontWeight="700"
            fontFamily="Roboto, Arial, sans-serif"
          >
            {letter}
          </text>
        </svg>
      </div>
    </MyTooltip>
  );
}

export default IconStatusLetter;
