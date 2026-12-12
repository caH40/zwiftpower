import { LogsErrorSchema } from '../../types/model.interface.js';

// types
import { TSeverity, TSeverityCounts, TSeverityInfo } from '../../common/types/logs.interface.js';

/**
 * Правило определения важности ошибки.
 * Проверки выполняются по порядку, срабатывает первое подходящее правило.
 */
type TSeverityRule = TSeverityInfo & {
  test: (log: LogsErrorSchema) => boolean;
};

/**
 * Признак важности ошибки по коду ответа.
 */
const isClientError = (log: LogsErrorSchema): boolean => {
  const statusCode = Number(log.statusCode);

  return statusCode >= 400 && statusCode < 500;
};

/**
 * Признак важности ошибки по коду ответа сервера.
 */
const isServerError = (log: LogsErrorSchema): boolean => Number(log.statusCode) >= 500;

/**
 * Поиск фрагмента в тексте без учета регистра.
 */
const hasText = (value: string | undefined, ...fragments: string[]): boolean => {
  if (!value) {
    return false;
  }

  const valueLower = value.toLowerCase();

  return fragments.some((fragment) => valueLower.includes(fragment.toLowerCase()));
};

/**
 * Ошибки, из-за которых приложение в браузере не отображается (белый экран).
 */
const isClientAppBroken = (log: LogsErrorSchema): boolean => {
  if (log.type === 'ClientAppStuck') {
    return true;
  }

  // Не загрузился файл сборки (entry-чанк, чанк страницы) — страница не отрисуется.
  if (log.type === 'ClientResourceError') {
    return hasText(log.message, '/assets/');
  }

  // Не выполнился динамический импорт страницы.
  return hasText(
    log.message,
    'dynamically imported module',
    'Importing a module script failed',
    'Unable to preload CSS'
  );
};

/**
 * Ошибки отправки писем: SMTP недоступен из-за рассогласования TLS/порта.
 */
const isMailFailed = (log: LogsErrorSchema): boolean =>
  log.errorCode === 'ESOCKET' || hasText(log.message, 'wrong version number', 'ESOCKET');

/**
 * Ошибки БД, из-за которых запрос/задача не выполнились.
 */
const isDatabaseFailed = (log: LogsErrorSchema): boolean => {
  const types = ['MissingSchemaError', 'MongoDuplicateKeyError', 'MongoValidationError'];

  if (log.type && types.includes(log.type)) {
    return true;
  }

  // Некорректный regex из пользовательского ввода — это не сбой БД, а ошибка входных данных.
  return log.type === 'MongoServerError' && !hasText(log.message, 'Regular expression is invalid');
};

/**
 * Обрыв соединения с Redis: кэш отключён, приложение отвечает без кэша.
 */
const isRedisUnavailable = (log: LogsErrorSchema): boolean =>
  hasText(log.stack, '@redis/client') || hasText(log.message, 'Socket closed unexpectedly');

/**
 * Ошибка запроса к внешнему API (Zwift, VK, почтовый сервис), кроме 404.
 */
const isExternalApiFailed = (log: LogsErrorSchema): boolean =>
  Boolean(log.type?.startsWith('AxiosError')) && Number(log.statusCode) !== 404;

/**
 * Ожидаемые бизнес-ошибки: не найдена сущность по urlSlug, нет привязки ZwiftId и т.п.
 */
const isExpectedBusinessError = (log: LogsErrorSchema): boolean =>
  hasText(
    log.message,
    'Не найден Эвент',
    'Не найдена Серия',
    'Не найдена команда',
    'Не найдена запрашиваемая команда',
    'e-mail не найден',
    'Заявка уже отправлена',
    'Маршруты с ids',
    'уже используется другим пользователем',
    'не найден или отключил отображение',
    'необходимо привязать ZwiftId',
    'не найден на zwiftpower',
    'Нет заголовка для письма',
    'У вас нет прав для',
    'Emails: total='
  );

/**
 * Правила важности ошибок (порядок важен, срабатывает первое совпадение).
 */
const severityRules: TSeverityRule[] = [
  // КРИТИКАЛ — страница/функция недоступна, данные не сохранены или не отправлены.
  {
    severity: 'critical',
    severityReason: 'Приложение не смонтировалось в браузере (белый экран)',
    test: isClientAppBroken,
  },
  {
    severity: 'critical',
    severityReason: 'Не отправляются письма (рассогласование TLS/порта SMTP)',
    test: isMailFailed,
  },
  {
    severity: 'critical',
    severityReason: 'Сбой запроса к БД или не зарегистрирована модель',
    test: isDatabaseFailed,
  },
  {
    severity: 'critical',
    severityReason: 'Ошибка сервера (ответ 5xx)',
    test: (log) => log.source === 'express' && isServerError(log) && !hasText(log.message, 'ENOENT'),
  },
  {
    severity: 'critical',
    severityReason: 'Не найден собранный index.html (сайт не отдаёт страницы)',
    test: (log) => hasText(log.message, 'ENOENT') && hasText(log.message, 'index.html'),
  },

  // МИНОР — ожидаемые отказы и шум, которые не ломают работу сайта.
  {
    severity: 'minor',
    severityReason: 'Запрошен несуществующий файл сборки (старый index.html после деплоя)',
    test: (log) =>
      hasText(log.message, 'ENOENT') && (hasText(log.message, '/assets/') || hasText(log.url, '/assets/')),
  },
  {
    severity: 'minor',
    severityReason: 'Истёк accessToken (гость со старым токеном)',
    test: (log) => log.type === 'TokenExpiredError' || hasText(log.message, 'jwt expired'),
  },
  {
    severity: 'minor',
    severityReason: 'Известный невалидный ZwiftId',
    test: (log) => hasText(log.message, 'InvalidZwiftId'),
  },
  {
    severity: 'minor',
    severityReason: 'Нет данных о мощности (нет PowerCurve)',
    test: (log) =>
      hasText(log.message, 'Ошибка при получении Power Curve', 'Нет данных по мощности'),
  },
  {
    severity: 'minor',
    severityReason: 'Профиль райдера не найден на сервере Zwift',
    test: (log) => hasText(log.message, 'Не найден профиль на сервере Zwift'),
  },
  {
    severity: 'minor',
    severityReason: 'Кросс-доменная ошибка без деталей (Script error)',
    test: (log) => hasText(log.message, 'Script error'),
  },
  {
    severity: 'minor',
    severityReason: 'Не загрузился внешний скрипт (блокировщик рекламы или фильтр)',
    test: (log) => log.type === 'ClientResourceError',
  },
  {
    severity: 'minor',
    severityReason: 'Ожидаемый отказ сервера (404/415), записанный как 500',
    test: (log) => log.type === 'NotFoundError' || log.type === 'UnsupportedMediaTypeError',
  },
  {
    severity: 'minor',
    severityReason: 'Ожидаемая бизнес-ошибка (не найдена сущность или нет привязки аккаунта)',
    test: isExpectedBusinessError,
  },

  // МАЖОР — функция работает с ошибкой или недоступна внешняя зависимость.
  {
    severity: 'major',
    severityReason: 'Redis недоступен: кэш отключён',
    test: isRedisUnavailable,
  },
  {
    severity: 'major',
    severityReason: 'Ошибка запроса к внешнему API',
    test: isExternalApiFailed,
  },
  {
    severity: 'major',
    severityReason: 'Некорректное регулярное выражение из пользовательского ввода',
    test: (log) => hasText(log.message, 'Regular expression is invalid'),
  },
  {
    severity: 'major',
    severityReason: 'Профиль райдера не получен с сервера Zwift',
    test: (log) => hasText(log.message, 'Не найден райдер на сервере Zwift'),
  },
  {
    severity: 'major',
    severityReason: 'Нет ответа от внешнего сервиса (таймаут, обрыв)',
    test: (log) =>
      hasText(log.message, 'ETIMEDOUT', 'socket hang up', 'Network Error', 'EAI_AGAIN'),
  },
  {
    severity: 'major',
    severityReason: 'Необработанная ошибка в браузере',
    test: (log) =>
      log.source === 'client' &&
      (log.type === 'ClientError' || log.type === 'ClientUnhandledRejection'),
  },
  {
    severity: 'major',
    severityReason: 'Ошибка без описания (брошено значение не типа Error)',
    test: (log) => hasText(log.message, 'Сгенерированная ошибка не типа Error'),
  },
  {
    severity: 'major',
    severityReason: 'Некорректный ответ внешнего сервиса (не JSON)',
    test: (log) => hasText(log.message, 'is not valid JSON', 'Unexpected token'),
  },
  // Правило для любых ответов 4xx стоит последним, чтобы не перехватывать
  // ошибки внешнего API (429, 5xx) и таймауты, которые отнесены к «мажору».
  {
    severity: 'minor',
    severityReason: 'Ожидаемый отказ клиентскому запросу (ответ 4xx)',
    test: isClientError,
  },
];

/**
 * Определение важности ошибки: critical (критикал), major (мажор), minor (минор).
 * @param log запись лога ошибок
 * @returns важность ошибки и причина отнесения к группе
 */
export function getLogSeverity(log: LogsErrorSchema): TSeverityInfo {
  const rule = severityRules.find((item) => item.test(log));

  if (rule) {
    return { severity: rule.severity, severityReason: rule.severityReason };
  }

  // Не классифицированные ошибки показываются в группе «Мажор» для ручного разбора.
  return {
    severity: 'major',
    severityReason: 'Не классифицировано: требует просмотра',
  };
}

/**
 * Подсчёт количества ошибок по группам важности.
 */
export function getSeverityCounts(
  logs: (LogsErrorSchema & TSeverityInfo)[]
): TSeverityCounts {
  const counts: TSeverityCounts = { critical: 0, major: 0, minor: 0, total: logs.length };

  logs.forEach((log) => {
    counts[log.severity as TSeverity] += 1;
  });

  return counts;
}
