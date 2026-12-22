import MyTooltip from '../../HOC/MyTooltip';

import styles from './CategoryChangeBox.module.css';

/**
 * Отображает перевод категории райдера: с прошлого этапа на новую категорию.
 */
export default function CategoryChangeBox({
  PreviousStageCategory,
  Category,
  modifiedCategory,
}) {
  return (
    <div className={styles.wrapper}>
      <div className={styles.prev}>{PreviousStageCategory}</div>

      <MyTooltip tooltip={modifiedCategory?.reason}>
        <div className={styles.circlesContainer}>
          <div className={styles.arrow}></div>
        </div>
      </MyTooltip>

      <div className={styles.current}>{Category}</div>
    </div>
  );
}
