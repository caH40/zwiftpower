import { useNavigate } from 'react-router-dom';

import styles from '../Table.module.css';

import { useResize } from '../../../hook/use-resize';
import { getTimerLocal } from '../../../utils/date-local';
import { CheckBoxForArray } from '../../UI/CheckBoxForArray/CheckBoxForArray';

import Thead from './Thead';

const TYPE_LABELS = {
  event: 'Событие',
  organizer: 'Организатор',
  series: 'Серия заездов',
};

const ROLE_LABELS = {
  admin: 'Админ',
  moderator: 'Модератор',
  organizer: 'Организатор',
};

const DETAIL_LABELS = {
  stageOrder: 'этап',
  stageEventId: 'eventId',
  riderName: 'райдер',
  value: 'категория',
  clubName: 'клуб',
  targetUsername: 'пользователь',
  username: 'логин',
  importance: 'важность',
  stagesCount: 'этапов',
  action: 'действие',
};

const getLogEntity = (log) => {
  if (log.entity) {
    return log.entity;
  }

  if (log.event) {
    return { id: log.event.id, name: log.event.name };
  }

  return { id: '—', name: '—' };
};

const getLogEntityType = (log) => log.entityType || (log.event ? 'event' : undefined);

const getLogDetails = (log) => {
  if (log.event?.start) {
    return getTimerLocal(log.event.start, 'DDMMYYHm');
  }

  if (!log.details) {
    return '—';
  }

  const entries = Object.entries(DETAIL_LABELS).filter(([key]) => {
    const value = log.details[key];

    return value !== null && value !== undefined && value !== '';
  });

  if (!entries.length) {
    return '—';
  }

  return entries
    .map(([key, label]) => `${label}: ${log.details[key]}`)
    .join('; ');
};

function TableLogsAdmin({ checkedTotal, arrayId, setArrayId, logs }) {
  const { isScreenLg: lg, isScreenSm: sm } = useResize();
  const navigate = useNavigate();

  const getNavigate = (id) => {
    navigate(`/admin/logs/admin/${id}`);
  };

  return (
    <table className={styles.table}>
      <Thead lg={lg} sm={sm} />
      <tbody>
        {logs?.map((log) => {
          const entity = getLogEntity(log);
          const entityType = getLogEntityType(log);

          return (
            <tr className={styles.trLink} key={log._id}>
              <td className={styles.clear}>
                <CheckBoxForArray
                  checkedTotal={checkedTotal}
                  arrayId={arrayId}
                  setArrayId={setArrayId}
                  id={log._id}
                />
              </td>
              <td onClick={() => getNavigate(log._id)}>
                {getTimerLocal(log.date, 'DDMMYYHm')}
              </td>
              {sm && (
                <td onClick={() => getNavigate(log._id)}>
                  {log.userId?.username || 'deleted'}
                </td>
              )}
              {sm && (
                <td onClick={() => getNavigate(log._id)}>
                  {ROLE_LABELS[log.role] || log.role || '—'}
                </td>
              )}
              <td onClick={() => getNavigate(log._id)}>{log.description}</td>
              {sm && (
                <td onClick={() => getNavigate(log._id)}>{TYPE_LABELS[entityType] || '—'}</td>
              )}
              {sm && <td onClick={() => getNavigate(log._id)}>{entity.id}</td>}
              <td onClick={() => getNavigate(log._id)}>{entity.name}</td>
              {sm && <td onClick={() => getNavigate(log._id)}>{getLogDetails(log)}</td>}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export default TableLogsAdmin;
