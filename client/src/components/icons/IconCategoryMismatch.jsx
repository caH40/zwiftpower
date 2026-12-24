import MyTooltip from '../../HOC/MyTooltip';

import styles from './IconCategoryMismatch.module.css';

/**
 * Красный круг с категорией из имени райдера, не совпавшей с группой заезда.
 */
function IconCategoryMismatch({
  category,
  tooltip = 'Категория в имени не совпадает с группой заезда',
  squareSize = 26,
}) {
  return (
    <MyTooltip tooltip={tooltip}>
      <span
        className={styles.icon}
        style={{
          width: squareSize,
          height: squareSize,
          fontSize: Math.max(9, Math.round(squareSize * 0.46)),
        }}
      >
        {category}
      </span>
    </MyTooltip>
  );
}

export default IconCategoryMismatch;
