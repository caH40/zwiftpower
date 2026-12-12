import cn from 'classnames';

import styles from './SeverityBadge.module.css';

/**
 * Подписи групп важности ошибок.
 */
const LABELS = {
  critical: 'Критикал',
  major: 'Мажор',
  minor: 'Минор',
};

/**
 * Признак важности ошибки: цветная плашка с подписью группы.
 */
function SeverityBadge({ severity, reason }) {
  const label = LABELS[severity] || severity;

  return (
    <span className={cn(styles.badge, styles[severity])} title={reason}>
      {label}
    </span>
  );
}

export default SeverityBadge;
