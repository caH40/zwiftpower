import MyTooltip from '../../HOC/MyTooltip';

import styles from './icon.module.css';

/**
 * Иконка корректировки финишного времени: часы с плюсом и минусом.
 */
function IconFinishTimeCorrection({
  squareSize = 24,
  tooltip = 'Корректировка финишного времени',
}) {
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
          <circle cx="12" cy="14" r="6.5" stroke="#FF7C00" strokeWidth="2" />
          <path
            d="M12 10V14L14.7 15.5"
            stroke="#FF7C00"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M20 2V6M18 4H22M2 4H6"
            stroke="#FF7C00"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </MyTooltip>
  );
}

export default IconFinishTimeCorrection;
