import cn from 'classnames';

import styles from './FilterSeverity.module.css';

/**
 * Группы важности ошибок для переключателя в таблице логов.
 */
const OPTIONS = [
  { value: 'all', label: 'Все' },
  { value: 'critical', label: 'Критикал' },
  { value: 'major', label: 'Мажор' },
  { value: 'minor', label: 'Минор' },
];

/**
 * Переключатель групп важности ошибок (все, критикал, мажор, минор)
 * с количеством ошибок в каждой группе.
 */
function FilterSeverity({ severity, setSeverity, severityCounts, setPage }) {
  const counts = severityCounts || { critical: 0, major: 0, minor: 0, total: 0 };

  const getCount = (value) => (value === 'all' ? counts.total : counts[value]);

  const getClick = (value) => {
    setSeverity(value);
    setPage(1);
  };

  return (
    <div className={styles.block}>
      <span className={styles.label}>Важность:</span>
      {OPTIONS.map(({ value, label }) => (
        <button
          type="button"
          key={value}
          onClick={() => getClick(value)}
          className={cn(styles.button, styles[value], {
            [styles.active]: severity === value,
          })}
        >
          {label}
          <span className={styles.count}>{getCount(value)}</span>
        </button>
      ))}
    </div>
  );
}

export default FilterSeverity;
