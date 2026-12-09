import { useState } from 'react';

import useTitle from '../../hook/useTitle';
import { myAxios } from '../../api/axios';

import styles from './AdminTools.module.css';

/**
 * Сервисные операции админки. Чтобы добавить новую операцию, допишите объект в массив:
 * id — уникальный ключ, title — название карточки, description — описание,
 * method — HTTP-метод, url — путь от корня API, body — необязательное тело запроса.
 */
const ACTIONS = [
  {
    id: 'awards-rebuild',
    title: 'Пересчитать награды',
    description:
      'Полный пересбор наград профилей: мощность (60 дней), сегменты (90 дней), Catchup. ' +
      'Операция перезаписывает коллекцию наград целиком и может занять несколько минут.',
    method: 'put',
    url: '/api/admin/awards/rebuild',
  },
];

// Доступные методы для тестового запроса.
const METHODS = ['GET', 'POST', 'PUT', 'DELETE'];

/**
 * Форматирование ответа сервера для вывода.
 *
 * @param {*} data - Данные ответа.
 * @returns {string} Текст ответа.
 */
function formatResponse(data) {
  if (typeof data === 'string') {
    return data;
  }

  try {
    return JSON.stringify(data, null, 2);
  } catch {
    return String(data);
  }
}

/**
 * Блок ответа сервера: статус, время выполнения и тело.
 */
function ResponseBlock({ status, data, error, durationMs }) {
  const isSuccess = typeof status === 'number' && status >= 200 && status < 300;

  return (
    <div className={styles.response}>
      <div className={styles.response__head}>
        <span className={isSuccess ? styles.status_ok : styles.status_error}>
          Статус: {status ?? '—'}
        </span>
        {durationMs != null && <span className={styles.response__time}>{durationMs} мс</span>}
      </div>

      {!!error && <p className={styles.error}>{error}</p>}

      {data != null && <pre className={styles.pre}>{formatResponse(data)}</pre>}
    </div>
  );
}

/**
 * Страница администратора с сервисными операциями и тестовыми запросами к API.
 */
export default function AdminTools() {
  useTitle('Инструменты администратора');

  const [pendingId, setPendingId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [actionResult, setActionResult] = useState(null);

  const [method, setMethod] = useState('GET');
  const [path, setPath] = useState('/api/');
  const [body, setBody] = useState('');
  const [isTestBusy, setIsTestBusy] = useState(false);
  const [testError, setTestError] = useState(null);
  const [testResult, setTestResult] = useState(null);

  // Выполнение сервисной операции.
  const runAction = async (action) => {
    setPendingId(null);
    setBusyId(action.id);
    setActionResult(null);

    const startedAt = Date.now();

    try {
      const response = await myAxios({
        url: action.url,
        method: action.method,
        data: action.body,
      });

      setActionResult({
        id: action.id,
        status: response.status,
        data: response.data,
        error: null,
        durationMs: Date.now() - startedAt,
      });
    } catch (error) {
      setActionResult({
        id: action.id,
        status: error.response?.status ?? null,
        data: error.response?.data ?? null,
        error: error.response?.data?.message || error.message,
        durationMs: Date.now() - startedAt,
      });
    } finally {
      setBusyId(null);
    }
  };

  // Выполнение тестового запроса.
  const runTest = async (event) => {
    event.preventDefault();

    const normalizedPath = path.trim();

    if (!normalizedPath.startsWith('/api/')) {
      setTestError('Путь должен начинаться с /api/');
      return;
    }

    let parsedBody;

    if (body.trim()) {
      try {
        parsedBody = JSON.parse(body);
      } catch {
        setTestError('Тело запроса — невалидный JSON');
        return;
      }
    }

    setTestError(null);
    setTestResult(null);
    setIsTestBusy(true);

    const startedAt = Date.now();

    try {
      const response = await myAxios({
        url: normalizedPath,
        method: method.toLowerCase(),
        data: parsedBody,
      });

      setTestResult({
        status: response.status,
        data: response.data,
        error: null,
        durationMs: Date.now() - startedAt,
      });
    } catch (error) {
      setTestResult({
        status: error.response?.status ?? null,
        data: error.response?.data ?? null,
        error: error.response?.data?.message || error.message,
        durationMs: Date.now() - startedAt,
      });
    } finally {
      setIsTestBusy(false);
    }
  };

  return (
    <section className={styles.wrapper}>
      <h1 className={styles.title}>Инструменты администратора</h1>
      <p className={styles.subtitle}>
        Сервисные операции и тестовые запросы к API. Запросы выполняются от вашей учётной записи,
        поэтому доступны только действия, разрешённые администратору.
      </p>

      <div className={styles.actions}>
        {ACTIONS.map((action) => (
          <article className={styles.card} key={action.id}>
            <h2 className={styles.card__title}>{action.title}</h2>
            <p className={styles.card__description}>{action.description}</p>

            <div className={styles.card__footer}>
              <code className={styles.endpoint}>
                {action.method.toUpperCase()} {action.url}
              </code>

              <div className={styles.card__buttons}>
                {pendingId === action.id ? (
                  <>
                    <button
                      type="button"
                      className={styles.button}
                      onClick={() => runAction(action)}
                      disabled={busyId !== null}
                    >
                      Подтвердить
                    </button>
                    <button
                      type="button"
                      className={styles.button_secondary}
                      onClick={() => setPendingId(null)}
                      disabled={busyId !== null}
                    >
                      Отмена
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className={styles.button}
                    onClick={() => setPendingId(action.id)}
                    disabled={busyId !== null}
                  >
                    {busyId === action.id ? 'Выполняется…' : 'Выполнить'}
                  </button>
                )}
              </div>
            </div>

            {actionResult?.id === action.id && <ResponseBlock {...actionResult} />}
          </article>
        ))}
      </div>

      <article className={styles.card}>
        <h2 className={styles.card__title}>Тестовый запрос</h2>
        <p className={styles.card__description}>
          Ручной запрос к API для проверки эндпоинтов и будущих операций. Путь указывается от корня
          API, тело — в формате JSON.
        </p>

        <form className={styles.form} onSubmit={runTest}>
          <div className={styles.form__row}>
            <label className={styles.label}>
              Метод
              <select
                className={styles.control}
                value={method}
                onChange={(event) => setMethod(event.target.value)}
              >
                {METHODS.map((item) => (
                  <option value={item} key={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label className={`${styles.label} ${styles.label_grow}`}>
              Путь
              <input
                className={styles.control}
                value={path}
                onChange={(event) => setPath(event.target.value)}
                placeholder="/api/..."
                spellCheck={false}
              />
            </label>
          </div>

          <label className={styles.label}>
            Тело запроса (JSON)
            <textarea
              className={styles.textarea}
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder={'{\n  "key": "value"\n}'}
              rows={6}
              spellCheck={false}
            />
          </label>

          <div className={styles.form__footer}>
            <button type="submit" className={styles.button} disabled={isTestBusy}>
              {isTestBusy ? 'Выполняется…' : 'Отправить'}
            </button>
            <span className={styles.hint}>Только пути, начинающиеся с /api/</span>
          </div>
        </form>

        {!!testError && <p className={styles.error}>{testError}</p>}

        {!!testResult && <ResponseBlock {...testResult} />}
      </article>
    </section>
  );
}
