# Ошибки: сбор, хранение и разбор (коллекция `logserrors`)

## 📋 Назначение

`logserrors` — единый журнал ошибок сайта: сюда пишут серверные обработчики, глобальный обработчик
Express, фоновые задачи (`zp-update`, `zp-worker`) и **браузер пользователя**. Читает журнал админка
`/admin/logs/errors`.

Задача журнала — не «залогировать всё», а дать ответ на два вопроса:

1. **что сломалось у пользователя** (белый экран, 500, не ушло письмо);
2. **что это была за ошибка** — с контекстом запроса (маршрут, query, тело, IP, User-Agent, `requestId`).

Отсюда правило: **ожидаемые отказы (4xx, «сущность не найдена») в журнал не пишем** — они не ошибки
приложения и только забивают таблицу. Исключения — когда отказ означает реальную поломку функции.

---

## 🧩 Путь ошибки

```text
                         ┌──────────────────────────────┐
браузер (index.html) ────►│ POST /api/logs/client-error  │
  window.onerror         │  zod → saveClientErrorService│
  unhandledrejection     └──────────────┬───────────────┘
  скрипт не загрузился                  │
  приложение не смонтировалось          │
                                        │
контроллер ──► handleErrorInController ─┤
  (try/catch)      парсит + статус      │
                                        ├──► logErrorToDB ──► Mongo: logserrors
сервис/фон ──► handleAndLogError ────────┤        │
  throw, catch          парсит           │        └─(ошибка записи)─► winston: logs/
                                        │
express ──► error-middleware ───────────┘
  (500, статика, парсинг тела)
```

| Источник | Кто пишет | `source` |
| :--- | :--- | :--- |
| Контроллеры | `handleErrorInController(res, error)` | `http` |
| Сервисы/фоновые задачи | `handleAndLogError(error, extra)` | `background` |
| Express | error-middleware в `zp-server.ts` | `express` |
| Браузер | `POST /api/logs/client-error` | `client` |

---

## 🗂 Коллекция `logserrors`

Модель — `server/src/Model/LogsError.ts`, тип — `LogsErrorSchema`
в `server/src/types/model.interface.ts`.

| Поле | Что внутри |
| :--- | :--- |
| `timestamp` | время записи, `Date.now()` (мс) |
| `type` | имя ошибки: `Error`, `TypeError`, `AxiosError`, `MongoServerError`, `TokenExpiredError`, `ClientError`, `ClientResourceError`, `ClientAppStuck`, `ClientUnhandledRejection` и т.д. |
| `message` | текст ошибки. Для клиентских ресурсов — `не загрузился <url>` |
| `stack` | стек |
| `errorCode` | код Node (`ENOENT`, `ESOCKET`), Mongo (`11000`), Axios |
| `cause`, `errorsDetails` | `error.cause` и детали (ошибки Mongoose, `keyPattern`, данные клиента) в JSON |
| `requestData`, `responseData`, `config` | только для Axios: метод+URL, ответ, конфиг (заголовки скрыты) |
| `requestId` | `X-Request-Id` запроса, в котором возникла ошибка |
| `method`, `url`, `route` | `GET`, `/api/riders?page=1…`, шаблон `/api/riders` |
| `params`, `query`, `body` | JSON, чувствительные поля скрыты |
| `userId`, `ip`, `userAgent`, `contentType` | кто и чем запрашивал |
| `statusCode` | код, который получил клиент (у `http` заполняется в `handleErrorInController`) |
| `durationMs` | сколько шёл запрос до ошибки |

Индексы: `{ requestId: 1 }`, `{ timestamp: -1 }`, `{ url: 1 }`.

**Поля `severity` в документе нет** — группа важности вычисляется при чтении, см. ниже.

---

## ✍️ Кто и как пишет

### `handleAndLogError(error, extra?)` — `server/src/errors/error.ts`

Единая точка для сервисов и фоновых задач:

- проверяет `server/src/errors/ignore-list.ts` (`ignoreError`) — совпадение по `message` **полностью**, параметризованные сообщения («Не найден … id:123») так не отфильтровать;
- `extra` перекрывает любые поля (например `{ source: 'express', statusCode: 500 }`);
- `source` по умолчанию `background`;
- в `development` (`nodeEnvType`) ошибка **не пишется в Mongo**, только `console.error`;
- если запись в БД упала — fallback в winston-файл (`logger/logger.ts`).

### `handleErrorInController(res, error)` — та же точка + ответ клиенту

Определяет статус ответа:

| Тип ошибки | Статус клиенту |
| :--- | :--- |
| `AxiosError` с ответом | `error.response.status` или 400 |
| `AxiosError` без ответа (сеть, таймаут) | 500 |
| обычный `Error` | **400** |
| не `Error` | 500 |

Важно: любое `throw new Error('...')` из сервиса превращается в **400**, а не 500. Поэтому «не найдено»
лучше отдавать явным статусом (404), а не через `throw`.

### Express — `server/src/zp-server.ts`

Единственный error-middleware `app.use((error, req, res, next) => …)`:

- логирует с `{ source: 'express', statusCode: 500 }` и **игнорирует `error.status`** — из-за этого 404
  от `express.static(..., { fallthrough: false })` на `/assets` превращается в запись с кодом 500
  (и клиент получает 500 вместо 404);
- при `res.headersSent` просто передаёт ошибку дальше.

### Браузер — `POST /api/logs/client-error`

Публичный маршрут без авторизации (`server/src/routes/routes.ts`). Тело валидируется
zod-схемой `server/src/utils/deserialization/client-error.ts`,
запись формирует `server/src/service/logs_service/client-errors.ts`:
`kind` → `type`, `pageUrl` → `url`, остальное — в `errorsDetails`; `ip`/`userAgent` берутся из запроса.

| `kind` с клиента | `type` в логе |
| :--- | :--- |
| `error` | `ClientError` |
| `unhandledrejection` | `ClientUnhandledRejection` |
| `resource` | `ClientResourceError` |
| `app_stuck` | `ClientAppStuck` |

Источник отчётов — inline-скрипт в `client/index.html`:

- слушает `window.onerror` (с `capture: true`, поэтому ловит и ошибки загрузки скриптов),
  `unhandledrejection`, таймер «приложение не смонтировалось за 15 с» (`#root-placeholder` ещё в DOM);
- не более **8 отчётов** на загрузку страницы и дедупликация по `kind + message` — счётчики живут в
  памяти вкладки и сбрасываются при перезагрузке;
- `message` ≤ 1000 символов, `stack` ≤ 8000; отправка через `sendBeacon`, иначе `fetch keepalive`;
- в `?debug=1` дополнительно показывает экранный блок с ошибками.

Серверного лимита по IP нет: без `trust proxy` за nginx `req.ip` — адрес прокси, а любой посетитель
может писать в журнал сколько угодно.

### Контекст запроса — `server/src/errors/request-context.ts`

Мидлвар `requestContextMiddleware` кладёт `{ requestId, req, startedAt }` в `AsyncLocalStorage`.
`buildRequestSnapshot()` при логировании достаёт оттуда `method`, `url`, `route`, `params`, `query`,
`body`, `userId`, `ip`, `userAgent`, `contentType`, `durationMs`. Поэтому `handleAndLogError` можно
вызывать в глубине сервисов — контекст подставится сам; вне HTTP-запроса (крон, воркер) он `undefined`
и в записи остаётся `source: 'background'`.

### Маскирование — `server/src/errors/sanitize.ts`

`maskSensitive` / `toSafeJson` скрывают ключи `password`, `token`, `authorization`, `cookie`, `secret`,
`apikey`, `code` и др., ограничивают глубину (4), длину строки (300) и размер массива (50), а также
итоговый JSON (3000 символов). Всё, что пишется в `errorsDetails`, `body`, `query`, `config`, проходит
через них.

---

## 🎚 Важность ошибки: `critical` / `major` / `minor`

Группа **не хранится в БД** и ставится в момент чтения — в
`server/src/service/logs_service/errors.ts`:

```ts
const logsWithSeverity = logsFiltered.map((log) => ({ ...log, ...getLogSeverity(log) }));
```

Причина такого решения: правила действуют сразу на все записи, включая старые, и не требуют
миграции/бэкфилла. Плата — расчёт на каждый запрос списка (сервис и раньше читал коллекцию целиком).

### Классификатор — `server/src/service/logs_service/severity.ts`

`getLogSeverity(log)` перебирает массив `severityRules` **по порядку**, срабатывает **первое**
совпадение. Каждое правило — `{ severity, severityReason, test(log) }`. Если не подошло ни одно —
`major` с причиной `Не классифицировано: требует просмотра` (такие записи нужно разбирать вручную и
добавлять правила).

Границы групп:

| Группа | Смысл | Типичные записи |
| :--- | :--- | :--- |
| `critical` | страница/функция недоступна, данные не сохранены или не отправлены | белый экран (`ClientAppStuck`, провал загрузки чанка), SMTP/TLS — рассылка не ушла, ошибки БД (`MissingSchemaError`, `MongoServerError` кроме regex), 5xx, нет `index.html` |
| `major` | функция работает с ошибкой или недоступна внешняя зависимость | Redis недоступен, ошибки внешнего API (429, 5xx, таймауты), кривой regex из поиска, профиль райдера не получен, необработанные JS-исключения |
| `minor` | ожидаемые отказы и шум | истёкший токен, 404 старых файлов сборки, блокировщик рекламы (Метрика), известный `InvalidZwiftId`, нет `PowerCurve`, бизнес-4xx |

Порядок правил и есть приоритет: сначала критичные сценарии, затем минорные шумовые, затем мажор.
Правило «любой ответ 4xx → `minor`» стоит **последним**, иначе оно перехватило бы `429` от Zwift
(мажор) и превратило бы его в шум.

### Как добавить правило

```ts
// severity.ts, массив severityRules — вставить в нужное место по приоритету
{
  severity: 'major',
  severityReason: 'Превышен лимит запросов к Zwift API',
  test: (log) => hasText(log.message, 'Too many requests') && log.source === 'background',
},
```

Правила:

- `test` — чистый предикат по полям документа (`type`, `source`, `message`, `statusCode`, `url`,
  `stack`), без запросов в БД;
- не опирайтесь на `statusCode`, если он не заполнен: у записей `http` он есть только при вызове через
  `handleErrorInController`, у `background`/`client` — обычно нет;
- для параметризованных сообщений используйте `hasText(...)` (поиск подстроки без регистра), а не
  сравнение целиком;
- после добавления правила проверьте распределение: `GET /api/logs/errors?severity=all` возвращает
  `severityCounts`, а записи, попавшие в `major` с причиной «Не классифицировано», должны
  исчезнуть (причина видна в подсказке к плашке важности).

### Счётчики и фильтр

`getSeverityCounts(logs)` считает группы **по всем найденным записям** (с учётом `search`, но без
учёта выбранной группы) — поэтому кнопки-переключатели всегда показывают реальные числа.
Фильтрация выполняется до пагинации, поэтому страницы считаются уже внутри выбранной группы.

---

## 🌐 API

| Метод | Путь | Доступ | Назначение |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/logs/errors` | `authAdmin` | список логов (с важностью и счётчиками) |
| `GET` | `/api/logs/error?id=<id>` | `authAdmin` | один документ **без** `severity` (страница деталей) |
| `DELETE` | `/api/logs/errors` | `authAdmin` | удаление: тело — массив `_id` |
| `POST` | `/api/logs/client-error` | публичный | приём ошибки из браузера |

Параметры списка:

| Параметр | По умолчанию | Описание |
| :--- | :--- | :--- |
| `page` | 1 | страница |
| `docsOnPage` | 20 | записей на страницу |
| `search` | — | подстрока без учёта регистра по `timestamp` (`DDMMYYHm`), `type`, `responseData`, `message`, `stack`, `userAgent`, `url` |
| `severity` | `all` | `all` / `critical` / `major` / `minor`; неизвестное значение трактуется как `all` |

Ответ:

```json
{
  "logs": [
    {
      "_id": "…",
      "timestamp": 1797051221209,
      "type": "ClientResourceError",
      "message": "не загрузился https://zwiftpower.ru/assets/v2-index-….js",
      "source": "client",
      "url": "https://zwiftpower.ru/race/schedule",
      "severity": "critical",
      "severityReason": "Приложение не смонтировалось в браузере (белый экран)"
    }
  ],
  "quantityPages": 361,
  "page": 1,
  "severityCounts": { "critical": 1083, "major": 626, "minor": 3124, "total": 4833 },
  "message": "Логи ошибок на сервере"
}
```

Типы: `LogsErrorFetch`, `TLogsErrorWithSeverity`, `TSeverity`, `TSeverityFilter`, `TSeverityCounts`,
`TSeverityInfo` — `server/src/common/types/logs.interface.ts`;
`GetLogsAdmins` (query) — `server/src/types/http.interface.ts`.

---

## 🖥 Админ-страница `/admin/logs/errors`

- `client/src/Pages/LogsErrors/LogsErrors.jsx` — поиск, выбор количества строк,
  чекбоксы и удаление, переключатель групп, пагинация;
- `client/src/components/UI/FilterSeverity` — кнопки «Все / Критикал / Мажор /
  Минор» со счётчиками; клик сбрасывает на первую страницу; выбранная группа уходит в запрос как
  `?severity=`;
- `client/src/components/Tables/TableLogsErrors/TableLogsErrors.jsx` —
  колонки: дата, **важность**, метод, маршрут, message, type, responseData; клик по строке открывает
  `/admin/logs/errors/:id`;
- `client/src/components/UI/SeverityBadge/SeverityBadge.jsx` — цветная плашка,
  в `title` причина из `severityReason`;
- страница деталей (`client/src/Pages/LogErrorDescription/LogErrorDescription.jsx`)
  показывает документ как есть: конфиг Axios, стек, тело запроса. Важности там нет — она не хранится.

---

## 🔍 Как разбирать ошибки

1. **Найти по сообщению.** Поиск ищет и по `message`, и по `stack`, и по `userAgent`/`url` — введите
   фрагмент текста или маршрут (`/api/races/profile`).
2. **Понять, что это за запись.** `source` сразу говорит, кто писал: `client` — браузер, `background` —
   крон/воркер (значит, ошибка не у пользователя, а в обновлении данных).
3. **Сгруппировать.** Одинаковые `message` без параметров — системная проблема; десятки разных хешей
   (`v2-index-….js`) — один деплой; `… ZwiftId:12345 …` — перебор id.
4. **Проверить `requestId`.** Все записи одного запроса имеют одинаковый `requestId` — по нему видно
   цепочку (например, ошибка в сервисе + 500 от express).
5. **Сверить со временем.** Всплеск на минуту (как 525 записей SMTP за 0,5 с) — одна массовая операция,
   а не постоянная проблема.

Частые сценарии:

| Симптом в логе | Что смотреть |
| :--- | :--- |
| `ENOENT … /assets/v2-*.js` | старый `index.html` после деплоя: запрос к удалённому чанку |
| `Failed to fetch dynamically imported module` / `Importing a module script failed` | тот же деплой, но со стороны браузера: `React.lazy` не смог загрузить страницу |
| `приложение не смонтировалось за 15 секунд` | entry-чанк не загрузился или браузер без ES-модулей |
| `wrong version number` + `POST /api/admin/notification` | рассогласование `MAIL_PORT`/`MAIL_SECURE` при рассылке |
| `Socket closed unexpectedly`, стек `@redis/client` | обрыв связи с Redis: кэш статистики отключился |
| `jwt expired` + `GET /api/poll/:pollId` | гость со старым токеном, `getAuthData` логирует истечение |
| `Schema hasn't been registered for model "NSeries"` | процесс, в котором не импортирована модель (сейчас — `zp-worker`) |
| `Regular expression is invalid` + `/api/riders` | поисковая строка попала в `$regex` без экранирования |

---

## 🧹 Шум и ожидаемые записи

Замер на локальной копии прод-логов за 12 дней (2026-11-30 … 2026-12-12, 4833 записи):

| Группа | Записей | Группа важности |
| :--- | ---: | :--- |
| `ENOENT` по файлам сборки (`/assets`) | 1467 | minor |
| истёкший `accessToken` (`/api/poll/:pollId`) | 566 | minor |
| SMTP/TLS при рассылке | 525 | critical |
| не загрузился `mc.yandex.ru/metrika/tag.js` | 524 | minor |
| белый экран / провал чанка | 523 | critical |
| Redis `Socket closed unexpectedly` | 341 | major |
| известный `InvalidZwiftId` | 204 | minor |
| профиль райдера не получен с Zwift | 189 | major |
| нет `PowerCurve` | 183 | minor |
| бизнес-4xx (urlSlug, VK, привязка ZwiftId) | 139 | minor |

Итого: `critical` 1083, `major` 626, `minor` 3124. Четверть записей — боты
(`meta-externalagent`, `YandexRenderResourcesBot`, `bingbot`): они выполняют inline-скрипт отчётности
и «падают» там, где у людей всё в порядке.

---

## ✅ Чек-лист: добавляешь ошибку

1. Бросай **`Error`** (не строку/объект) — иначе в лог попадёт `Сгенерированная ошибка не типа Error`
   без стека и имени.
2. Если это ожидаемый отказ (нет сущности, нет прав, валидация) — **не логируй**: верни 4xx явно.
   Если всё же нужно, добавь сообщение в `server/src/errors/ignore-list.ts`
   (сравнение идёт по полному тексту — параметризованные сообщения там не работают).
3. Логируй через `handleAndLogError(error)` в `catch` — контекст запроса подставится сам. Для
   контроллеров используй `handleErrorInController(res, error)`.
4. Не пиши в лог персональные данные и секреты: всё, что идёт через `toSafeJson`, маскируется, но
   «руками» собранные строки — нет.
5. Если появился новый **класс** ошибок (новый сервис, новый внешний API) — добавь правило в
   `severityRules`, иначе запись уйдёт в `major` «Не классифицировано».
6. Проверь на странице `/admin/logs/errors`: запись должна найтись поиском, а счётчики групп — не
   измениться скачком.

---

## 📌 Известные ограничения

- важность считается при чтении и на каждый запрос списка — при росте коллекции это станет заметно
  (сейчас весь список читается в память ещё и до фильтрации);
- `search` — фильтрация **в памяти** после полного `find()`, а не запрос с `$regex` к Mongo;
- `GET /api/logs/error` отдаёт документ без `severity` — на странице деталей группа не видна;
- глобальный обработчик Express логирует любую ошибку как 500 и теряет `error.status` (404 статики
  выглядит как 500);
- у публичного приёма клиентских ошибок нет ни лимита по IP, ни проверки User-Agent — боты и
  блокировщики рекламы создают шум;
- `DELETE /api/logs/errors` удаляет записи безвозвратно (архива нет);
- в `development` ошибки не пишутся в Mongo — только в консоль, поэтому проверять классификацию
  удобнее на локальной копии коллекции.

---

## 🔗 Смежные документы

- `doc/development/UpdateJobs.md` — очередь `zp-worker`, откуда приходят `background`-ошибки;
- `doc/development/SegmentsService.md` — пример сервиса с внешними запросами и своими ошибками.




