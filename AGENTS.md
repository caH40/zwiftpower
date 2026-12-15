# AGENTS.md — zwiftpower

Правила работы агента в репозитории `zwiftpower` (zwiftpower.ru — платформа анализа
виртуальных гонок Zwift). Проект исторически учебный: часть библиотек применялась разово,
README устарел. Коммуникация, комментарии, документация и UI-тексты — по-русски;
идентификаторы и сообщения коммитов — по-английски.

## Карта проекта

- `server/` — Node.js, TypeScript (strict, ESM, импорты с `.js`), Express 4, Mongoose 8,
  Redis, Zod, JWT. Пакетный менеджер — npm (есть `package-lock.json`).
- `client/` — Vite, React 18, **JavaScript/JSX (без TS)**, Redux Toolkit, CSS Modules.
- Точки входа сервера:
  - `server/src/zp-server.ts` — HTTP + WebSocket, раздаёт `client/build`, SPA-fallback,
    при старте вызывает `repairPowerCurves()` (пишет в БД);
  - `server/src/zp-update.ts` — таймеры/джобы (`setTimers()`);
  - `server/src/zp-worker.ts` — очередь тяжёлых задач (`startWorker()`).
- Слои сервера: `routes → controllers → service → repositories → Model` + `dto`,
  `utils/deserialization/<feature>.ts` (Zod), `middleware/authRole.ts`,
  `errors/error.ts`, `config/environment.ts`. `service/updates/*` — рабочие джобы, а не
  миграции.
- Клиент: `client/src/{Pages,components,Route,redux,api/axios,config,utils,hook,HOC}`.
  Маршруты — `App.jsx` + `Route/<Section>.jsx`; состояние — `redux/features/api/<фича>/`
  и `redux/store/*.js`.
- Документация — markdown в `doc/{public,organizer,development}` (отдаётся через
  `/api/md-documents`); `doc/development-auto` — автогенерация typedoc.
- Журнал версий — `tasks/task_v2.130.md`. Каталога миграций нет; разовые скрипты класть в
  `scripts/` (если его нет — создать).

## Команды

- server: `npx tsc --noEmit`, `npm run lint`, `npm run vitest`; `npm run dev` — nodemon.
- client: `npm run lint`, `npm run build`, `npm run dev` — Vite.
- `server/.env` (dotenv) читать можно, но **значения не цитировать** в ответах и логах.
  `.env.example` не заводить, новые env-переменные — только по согласованию.
- `npm start` в server устарел (`node build/main`, такого файла нет).

## Как работаем

- Сначала план — для задач >1 файла, изменений алгоритмов, схем БД, публичных API.
  Мелкие правки — сразу.
- Минимальный diff. Соседний код не рефакторить; старое (тесты, ручная валидация query,
  легаси) не трогать. Если баг в соседнем коде мешает фиче — сообщить и ждать решения.
- Коммиты, ветки, push — только по просьбе. Обычно работаем в `main`; ветку агент сам не
  создаёт и не переключает. Push и PR — пользователь.
- Прод не трогать: деплой, рестарт процессов, прод-конфиги — запрещено.
- В БД не лезть (ни читать, ни писать), кроме прямой просьбы. Скрипты изменения данных —
  писать в `scripts/`, но **не запускать** (запускает пользователь).
- Локальный сервер/воркер можно запускать для своей проверки. Внешние эффекты (письма,
  Telegram, S3, запросы в ZwiftAPI) не инициировать без отдельного согласования.
- Тесты по умолчанию не пишем (пользователь скажет, если нужны). Исключение: **новые
  алгоритмы** — покрывать `vitest` (`*.test.ts` рядом с кодом).
- Проверки после задачи: server — `tsc --noEmit` + `lint`; client — `lint` + `build`.
  UI вручную проверяет пользователь.
- `console.log` — только по согласованию (редкие кейсы). winston не использовать.
  Ошибки: `handleErrorInController` / `handleAndLogError`; ответы `{ message: 'русский текст' }`.
- Секреты и персональные данные не выводить. `.env` — читать, значения не цитировать.
- Переиспользовать готовые утилиты, стили, компоненты (`utils/date-local.js` и т.п.);
  если подходящего нет — делать в стиле сайта.
- Даты: в БД UTC, отображение по Москве.
- Существующие `doc/*.md` обновлять самому при изменении функционала; новые разделы
  документации — только по указанию; typedoc не запускать.
- Redux: если для задачи не нужен — сообщить, решение принимает пользователь.
- Выборки — с фильтрами и пагинацией (`docsOnPage` по умолчанию 20); тяжёлые обновления —
  через `zp-worker`, не в HTTP-запросе.

## Сервер: конвенции

- Контроллер — класс, методы-стрелки, `try/catch` → `handleErrorInController`,
  успех → `res.status(200).json(...)`.
- Валидация входа — Zod-схема в `utils/deserialization/<feature>.ts` (`*ZSchema`) +
  `sendValidationError(res, error.flatten())`; query-параметры тоже валидировать.
- Роутер — `routes/<feature>.ts`, экспорт `<feature>Router`, монтирование в
  `zp-server.ts`; над маршрутом русский комментарий.
- Авторизация — middleware `middleware/authRole.ts` (`authOrganizer`, `authModerator`,
  `authModeratorClub` и т.д.), токен из `Authorization: Bearer`, `userId` приходит в
  `req.params`. Существующие проверки и CORS не ослаблять; новые публичные эндпоинты —
  по согласованию.
- `repositories/` обязателен для новых фич; старые фичи без него не трогаем.
- Схемы Mongoose правим напрямую, без миграций. Переименование/удаление полей или
  бэкфилл — одноразовый скрипт в `scripts/`.
- Формулы и доменные правила — **только по ТЗ**: zpruPoints, категории/ранг,
  дисквалификации, `timePenalty`, `finishTimeClassification`, `finishTimeLimitOnStage`,
  поля GC (`requiredForGeneral`, `StageInGC`), мощность/W/kg, `powerCurve`, FTP, вес,
  протоколы/GC/серии. Расхождение кода и `doc/development/*.md` — сообщить, решает
  пользователь.

## Клиент: конвенции

- Все страницы — через `lazy`. Маршрут: `App.jsx` или соответствующий `Route/<Section>.jsx`.
  Доступ по ролям — `useUserRole` (`hasAuth`, `isAdmin`, `isClubModerator`) + `Navigate`
  на `/403`.
- Состояние: `redux/features/api/<фича>/fetchXxx.js` (`createAsyncThunk`) + слайс, регистрация
  в `redux/store/*.js`. Локальный `useState` допустим (формы, модалки, UI-состояние).
- HTTP: `myAxios` (`api/axios/index.js`), базовый URL — `serverExpress`; ошибки thunk —
  `handlerErrorAsyncThunk`; успех — `dispatch(getAlert({ message: 'русский текст',
  type: 'success', isOpened: true }))`.
- Стили — CSS Modules (`Component.jsx` + `Component.module.css`). MUI — только там, где уже
  используется; styled-components не вводить.
- Тексты интерфейса — сразу по-русски в JSX. JSDoc — коротко, по-русски, без TS.
- Ломающие изменения API: сервер и клиент меняем в одной задаче, явно указываем в отчёте;
  если без решения пользователя клиент ломается — спросить.

## Git, версии, коммиты

- Перед задачей смотреть `git status`; незакоммиченные правки пользователя не трогать и не
  откатывать.
- Номер версии — следующий патч после последнего коммита (`v2.133.48` → `2.133.49`).
- После задачи дописывать строку в `tasks/task_v2.130.md`: `X.Y.Z +русское описание`
  (без коммита).
- Коммит (по просьбе): `v<версия> <English description>.`.

## Отчёт в конце задачи

Развёрнутый: изменённые файлы; что запускалось (tsc/lint/build/vitest) и результат; что не
проверено; риски и что осталось; отдельный блок **«Что проверить вручную»**.

## Известные странности (вернуться позже)

- README устарел: MUI, styled-components, React-Redux, Node 18.
- `npm start` в server битый (`node build/main`), реальные entrypoints — `zp-server.ts`,
  `zp-update.ts`, `zp-worker.ts`.
- MUI/styled-components — легаси (MUI упоминается в 2 файлах, styled-components в 1);
  основа стилей — CSS Modules.
- `api/axios/index.js`: refresh-URL захардкожен `http://localhost:5000/api/auth/refresh`.
- `service/updates/*` — джобы, не миграции; `repairPowerCurves()` вызывается при старте.
- winston установлен для изучения; активен только как файловый fallback в
  `logger/logger.ts`; новые места логирования через него не делать.
- Проект учебный: библиотеки могли применяться разово; новые зависимости — по согласованию.
