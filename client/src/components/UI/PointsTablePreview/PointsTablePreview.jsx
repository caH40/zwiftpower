import classnames from 'classnames/bind';

import ColumnName from '../../Tables/Th/ColumnName';
import tableStyles from '../../Tables/Table.module.css';

import styles from './PointsTablePreview.module.css';

const cx = classnames.bind(tableStyles);

/**
 * Просмотр таблицы начисления очков в попапе.
 */
export default function PointsTablePreview({ table }) {
  if (!table) {
    return null;
  }

  return (
    <div className={styles.wrapper}>
      <h3 className={styles.title}>{table.name}</h3>
      {table.description && <p className={styles.description}>{table.description}</p>}

      <table className={cx('table')}>
        <thead>
          <tr>
            <th>
              <ColumnName columnName="Место" />
            </th>
            <th>
              <ColumnName columnName="Личные очки" tooltip="Количество очков" />
            </th>
          </tr>
        </thead>
        <tbody>
          {table.rules.map((rule) => (
            <tr key={rule.place}>
              <td>{rule.place}</td>
              <td>{rule.points}</td>
            </tr>
          ))}
          {table.fallbackPoints !== null && table.fallbackPoints !== undefined && (
            <tr>
              <td>Остальные</td>
              <td>{table.fallbackPoints}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
