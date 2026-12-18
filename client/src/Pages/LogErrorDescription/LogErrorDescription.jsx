import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router-dom';

import { fetchLogError, resetLogError } from '../../redux/features/api/logErrorSlice';
import useTitle from '../../hook/useTitle';
import { getTimerLocal } from '../../utils/date-local';
import JSONBlock from '../../components/JSONBlock/JSONBlock';
import BackButton from '../../components/UI/BackButton/BackButton';

import styles from './LogErrorDescription.module.css';

/**
 * Форматирование JSON-строки из лога для читаемого вывода.
 */
function prettyJson(value) {
  try {
    return JSON.stringify(JSON.parse(value), null, 2);
  } catch {
    return value;
  }
}

/**
 * Страница подобной информации об запрашиваемой ошибке на сервере
 */
function LogErrorDescription() {
  useTitle('Информация об ошибке');
  const { id } = useParams();
  const { log } = useSelector((state) => state.logError);
  const dispatch = useDispatch();
  useEffect(() => {
    dispatch(fetchLogError(id));
    return () => {
      dispatch(resetLogError());
    };
  }, [id, dispatch]);

  return (
    <>
      {log && (
        <section className={styles.wrapper}>
          <dl className={styles.list}>
            <dt>Дата и время</dt>
            <dd className={styles.group}>{getTimerLocal(log.timestamp, 'DDMMYYHms')}</dd>

            {(log.method || log.url) && (
              <>
                <dt>Запрос</dt>
                <dd className={styles.group}>
                  {[log.method, log.url].filter(Boolean).join(' ')}
                </dd>
              </>
            )}

            {log.route && (
              <>
                <dt>Маршрут (ручка)</dt>
                <dd className={styles.group}>{log.route}</dd>
              </>
            )}

            {log.requestId && (
              <>
                <dt>Идентификатор запроса</dt>
                <dd className={styles.group}>{log.requestId}</dd>
              </>
            )}

            {(log.statusCode || log.durationMs) && (
              <>
                <dt>Ответ клиенту</dt>
                <dd className={styles.group}>
                  {[
                    log.statusCode && `код ${log.statusCode}`,
                    log.durationMs && `обработка ${log.durationMs} мс`,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </dd>
              </>
            )}

            {log.userId && (
              <>
                <dt>Пользователь</dt>
                <dd className={styles.group}>{log.userId}</dd>
              </>
            )}

            {(log.ip || log.userAgent || log.contentType) && (
              <>
                <dt>Клиент</dt>
                <dd className={styles.group}>
                  {[log.ip, log.userAgent, log.contentType].filter(Boolean).join(' · ')}
                </dd>
              </>
            )}

            {log.params && (
              <>
                <dt>Параметры маршрута</dt>
                <dd className={styles.group}>
                  <pre>{prettyJson(log.params)}</pre>
                </dd>
              </>
            )}

            {log.query && (
              <>
                <dt>Query-параметры</dt>
                <dd className={styles.group}>
                  <pre>{prettyJson(log.query)}</pre>
                </dd>
              </>
            )}

            {log.body && (
              <>
                <dt>Тело запроса</dt>
                <dd className={styles.group}>
                  <pre>{prettyJson(log.body)}</pre>
                </dd>
              </>
            )}

            {log.source && (
              <>
                <dt>Источник ошибки</dt>
                <dd className={styles.group}>{log.source}</dd>
              </>
            )}
            {log.type && (
              <>
                <dt>Тип</dt>
                <dd className={styles.group}>{log.type}</dd>
              </>
            )}

            {log.message && (
              <>
                <dt>Краткое описание</dt>
                <dd className={styles.group}>{log.message}</dd>
              </>
            )}

            {log.errorCode && (
              <>
                <dt>Код ошибки</dt>
                <dd className={styles.group}>{log.errorCode}</dd>
              </>
            )}

            {log.requestData && (
              <>
                <dt>Запрос к стороннему API</dt>
                <dd className={styles.group}>{log.requestData}</dd>
              </>
            )}

            {log.errorsDetails && (
              <>
                <dt>Детали ошибки</dt>
                <dd className={styles.group}>
                  <pre>{prettyJson(log.errorsDetails)}</pre>
                </dd>
              </>
            )}

            {log.cause && (
              <>
                <dt>Причина</dt>
                <dd className={styles.group}>
                  <pre>{prettyJson(log.cause)}</pre>
                </dd>
              </>
            )}

            {log.responseData && (
              <>
                <dt>Ответ стороннего API</dt>
                <dd className={styles.group}>{log.responseData}</dd>
              </>
            )}

            {log.stack && (
              <>
                <dt>Стэк</dt>
                <dd className={styles.group}>
                  <pre
                    dangerouslySetInnerHTML={{
                      __html: log.stack,
                    }}
                  />
                </dd>
              </>
            )}

            {log.config && (
              <>
                <dt>Config</dt>
                <dd>
                  <JSONBlock json={log.config} />
                </dd>
              </>
            )}

            {log.config?.data && (
              <>
                <dt>Data from Axios config</dt>
                <dd>
                  <JSONBlock json={JSON.parse(log.config.data)} />
                </dd>
              </>
            )}
          </dl>
          <div className={styles.right}>
            <BackButton to={'/admin/logs/errors'} />
          </div>
        </section>
      )}
    </>
  );
}

export default LogErrorDescription;
