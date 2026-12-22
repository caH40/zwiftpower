import { useEffect } from 'react';

import Button from '../Button/Button';

import styles from './SeriesSaveConfirm.module.css';

/**
 * Подтверждение сохранения изменённой серии.
 * Показывает список изменённых полей и пересчёты, которые запустит сервер.
 */
export default function SeriesSaveConfirm({
  changes,
  recalculations,
  isLoading,
  onCancel,
  onConfirm,
}) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isLoading) {
        onCancel();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isLoading, onCancel]);

  return (
    <div className={styles.overlay} role="presentation" onClick={onCancel}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="series-save-confirm-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h3 className={styles.title} id="series-save-confirm-title">
          Перед сохранением
        </h3>
        <p className={styles.subtitle}>Будут применены следующие изменения:</p>

        <ul className={styles.changes}>
          {changes.map((change) => (
            <li className={styles.change} key={change.key}>
              <span className={styles.field}>{change.label}</span>
              <span className={styles.values}>
                <span className={styles.oldValue}>{change.oldValue}</span>
                <span className={styles.arrow}>→</span>
                <span className={styles.newValue}>{change.newValue}</span>
              </span>
            </li>
          ))}
        </ul>

        <div className={styles.recalcBlock}>
          <h4 className={styles.recalcTitle}>Пересчёт таблиц после сохранения</h4>
          {recalculations.length ? (
            <ul className={styles.recalcList}>
              {recalculations.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          ) : (
            <p className={styles.noRecalc}>Автоматический пересчёт таблиц не запускается.</p>
          )}
        </div>

        <div className={styles.actions}>
          <Button type="button" addCls="back" getClick={onCancel} disabled={isLoading}>
            Отмена
          </Button>
          <Button type="button" getClick={onConfirm} disabled={isLoading}>
            {isLoading ? 'Сохранение...' : 'Сохранить'}
          </Button>
        </div>
      </div>
    </div>
  );
}
