import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router-dom';

import { fetchLogAdmin, resetLogAdmin } from '../../redux/features/api/logAdminSlice';
import useTitle from '../../hook/useTitle';
import { getTimerLocal } from '../../utils/date-local';
import JSONBlock from '../../components/JSONBlock/JSONBlock';
import BackButton from '../../components/UI/BackButton/BackButton';

import styles from './LogAdminDescription.module.css';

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

const getLogEntity = (log) => {
  if (log.entity) {
    return log.entity;
  }

  if (log.event) {
    return { id: log.event.id, name: log.event.name };
  }

  return { id: '—', name: '—' };
};

/**
 * Страница подробной информации о логе действия.
 */
function LogAdminDescription() {
  useTitle('Информация о логе действия');

  const { id } = useParams();
  const { log } = useSelector((state) => state.logAdmin);
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(fetchLogAdmin(id));
    return () => {
      dispatch(resetLogAdmin());
    };
  }, [id, dispatch]);

  return (
    <>
      {log && (
        <section className={styles.wrapper}>
          <dl className={styles.list}>
            <dt>Дата и время</dt>
            <dd className={styles.group}>{getTimerLocal(log.date, 'DDMMYYHms')}</dd>

            <dt>Пользователь</dt>
            <dd className={styles.group}>
              {log.userId?.username || 'удалён'}
              {log.userId?._id ? ` (${log.userId._id})` : ''}
            </dd>

            <dt>Роль</dt>
            <dd className={styles.group}>{ROLE_LABELS[log.role] || log.role || '—'}</dd>

            <dt>Действие</dt>
            <dd className={styles.group}>{log.description}</dd>

            <dt>Тип сущности</dt>
            <dd className={styles.group}>
              {TYPE_LABELS[log.entityType || (log.event ? 'event' : '')] || '—'}
            </dd>

            <dt>Сущность</dt>
            <dd className={styles.group}>
              {getLogEntity(log).name} (id: {getLogEntity(log).id})
            </dd>

            {log.event && (
              <>
                <dt>Событие</dt>
                <dd className={styles.group}>
                  {log.event.name} (id: {log.event.id})
                  {log.event.start
                    ? `, старт: ${getTimerLocal(log.event.start, 'DDMMYYHm')}`
                    : ''}
                </dd>
              </>
            )}

            {log.details && (
              <>
                <dt>Детали</dt>
                <dd className={styles.group}>
                  <div className={styles.details}>
                    <JSONBlock json={log.details} />
                  </div>
                </dd>
              </>
            )}

            <dt>ID записи</dt>
            <dd className={styles.group}>{log._id}</dd>
          </dl>

          <div className={styles.right}>
            <BackButton to={'/admin/logs/admin'} />
          </div>
        </section>
      )}
    </>
  );
}

export default LogAdminDescription;
