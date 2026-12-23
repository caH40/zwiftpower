# Сегментные зачёты серии

## 📋 Обзор

Сегментные зачёты — дополнительные зачёты серии за проезды сегментов маршрутов этапов.
Считаются четыре таблицы: **спринт / гора × мужчины / женщины**.

Настройки задаются на отдельной странице редактирования серии
`/organizer/series/edit/:seriesId/segment-scoring`. Для каждого этапа выбираются сегменты и
конкретные проезды (попытки); очки начисляются за место в каждом выбранном проезде отдельно
по полу. Очки этапов суммируются в генеральный зачёт серии.

В расчёт попадают только райдеры, финишировавшие в соответствующем заезде. DNF-результаты
исключаются до расчёта.

## 🗺 Страницы и навигация

- `/organizer/series/edit/:seriesId` — «Главная»: основные настройки серии;
- `/organizer/series/edit/:seriesId/stages` — «Этапы»;
- `/organizer/series/edit/:seriesId/segment-scoring` — «Сегментные зачёты».

Страницы разделов открываются кнопками «Главная», «Этапы», «Сегменты» в
`MenuOrganizerSeries`. Родительский `OrganizerSeriesCurrentEdit` загружает серию и события
организатора, передаёт `seriesOne` и `setTrigger` через `Outlet context`; над меню выводится
стилизованный блок с постером, логотипом, названием, статусом, датами, типом, количеством
этапов и признаками зачётов.

Таблицы начисления очков — одна сущность `RacePointsTable` и одна страница
`/organizer/series/points` («Таблицы начисления очков»). Та же таблица выбирается для
личного зачёта серии и для сегментных зачётов. Отдельная страница
`/organizer/series/segment-points` перенаправляет на общую; API и модель
`SegmentPointsTable` удалены.

Публичная страница результатов серии (`/series/:urlSlug/results`) содержит блок разделов
«Генеральный зачёт», «Этапы», «Сегменты». Кнопка «Этапы» сразу открывает первый по
порядку этап серии. На страницах этапов под блоком разделов выводится ряд кнопок переключения
между этапами серии (`NavBarSeriesPublicResults`); на странице генерального зачёта этот ряд
не показывается. Таблицы сегментных зачётов (`SeriesResultsSegmentScoring`) открываются
по адресу `/series/:urlSlug/results/segment-scoring/:scope/:mode/:gender`, где `scope` —
`general` или номер этапа, `mode` — `sprint` или `climb`, `gender` — `male` или `female`.
Каждая комбинация параметров — отдельная страница; переключатели
«Общий зачёт / Этап N», «Спринт / Гора», «Мужчины / Женщины» являются ссылками.
Старый адрес `/series/:urlSlug/results/segment-scoring` перенаправляет на
`.../general/sprint/male`. Оформление таблицы — общие стили
`components/Tables/Table.module.css` и ячейка райдера `TdRider`, как в таблицах сегментов
заезда; заголовки столбцов этапа формируются так же, как на странице организатора (короткое
название сегмента и подстрока с дистанцией и проездом в `title`).

Кнопки этапов на публичной странице строятся только по `stageOrders`: это этапы, в
настройках которых есть сегменты с выбранными проездами. Этапы без сегментов или без
выбранных сегментов не показываются. На узких экранах переключатель «Общий зачёт /
этапы» отображается выпадающим списком (`NavBarButtons`), на широких — группой кнопок.

## 🧩 Компоненты и файлы

| Файл | Роль |
| :--- | :--- |
| `server/src/Model/SeriesSegmentScoring.ts` | настройки серии: таблица и этапы → сегменты → проезды |
| `server/src/Model/SeriesSegmentPoints.ts` | очки по этапам и генеральному зачёту |
| `server/src/service/series/segment-scoring/SeriesSegmentScoringService.ts` | настройки, пересчёт, таблицы зачётов |
| `server/src/service/series/segment-scoring/SeriesSegmentScoringStageSegments.ts` | сегменты и фактические проезды этапов для UI настроек |
| `server/src/service/series/segment-scoring/SegmentPointsCalculator.ts` | расчёт мест и очков по проезду |
| `server/src/Model/RacePointsTable.ts`, `service/RacePointsTableService.ts` | общая таблица начисления очков |
| `client/src/components/SeriesSegmentScoring/SeriesSegmentScoring.jsx` | страница настроек и таблиц зачётов |
| `client/src/Pages/Organizer/Series/OrganizerSeriesEdit/` | три страницы редактирования серии и общий лейаут |
| `client/src/Pages/Organizer/Series/OrganizerPointsTables/OrganizerPointsTables.jsx` | общий список таблиц очков |

## 🗂 Коллекции

### `SeriesSegmentScoring`

Один документ на серию (уникальный `seriesId`).

| Поле | Тип | Смысл |
| :--- | :--- | :--- |
| `seriesId` | `ObjectId` | Серия `NSeries` |
| `pointsTable` | `ObjectId \| null` | Таблица `RacePointsTable` (общая для личного и сегментного зачётов) |
| `stages` | массив | Для каждого этапа `order` → `segments[]`: `segmentId`, `name`, `mode` (`sprint` / `climb`), `attempts[]` (`attempt`, `label`) |

Исходные проезды сегментов хранятся в `SegmentResult` (`segmentresults`) и имеют TTL по
`eventStart` — 90 дней. Промежуточная коллекция результатов сегментных зачётов не ведётся:
при пересчёте выборка из `SegmentResult` сразу передаётся в `SegmentPointsCalculator`, а
сохраняются только рассчитанные очки в `SeriesSegmentPoints`.

### `SeriesSegmentPoints`

Очки по зачёту (`mode`) × полу (`gender`) × райдеру.

| Поле | Смысл |
| :--- | :--- |
| `seriesId`, `stageOrder` | Серия и этап; `stageOrder = 0` — генеральный зачёт |
| `mode`, `gender` | Зачёт (`sprint` / `climb`) и пол (`male` / `female`) |
| `profileId` | Zwift id райдера |
| `segmentId`, `attempt`, `place` | Детализация начисления за проезд сегмента; для генерального зачёта `null` |
| `points` | Начисленные очки (для генерального — сумма по этапам) |

## ⚙️ Настройка и пересчёт

1. `SeriesSegmentScoringStageSegmentsService.getStageSegments` берёт маршруты подгрупп
   заездов этапа, находит сегменты справочника на этих маршрутах и фактические номера
   проездов из `SegmentResult`. В настройки доступны сегменты типов `sprint` и `climb`.
   В старых записях `SegmentResult` поле `attempt` может отсутствовать — тогда номер
   проезда берётся из `lap` (`attempt ?? lap`, как в `EventSegments`).
2. `PUT /api/organizer/series/segment-scoring` валидирует настройки через
   `SegmentScoringZSchema`, проверяет принадлежность выбранной таблицы `RacePointsTable`
   организатору, сохраняет документ и запускает пересчёт.
3. `SeriesSegmentScoringService.recalculateSeries` удаляет прежние очки серии,
   затем для каждого этапа с настройками и существующими событиями:
   - получает из `SegmentResult` по `eventId` этапа, `segmentId`, `attempt` и полу (`male:
     true` / `false`) результаты, сортирует по `elapsedMs` и начисляет очки по таблице;
     проезды предварительно фильтруются по финишёрам из `StageResult` этой серии и этапа
     (для каждого заезда; записи с `disqualification.label === 'DNF'` исключаются);
   - `SegmentPointsCalculator` группирует проезды по `mode` × `segmentId` × `attempt` ×
     полу, сортирует по времени (при равном времени место одинаковое) и начисляет очки по
     правилам `RacePointsTable.rules`; для места вне таблицы используется `fallbackPoints`
     (по умолчанию 0);
   - очки за выбранный проезд сохраняются в `SeriesSegmentPoints` с `stageOrder` этапа.
4. Генеральный зачёт (`stageOrder = 0`) — сумма очков этапов по `mode` × `gender` ×
   `profileId`. Райдеры с неизвестным полом (`male: null`) в очки не попадают.

Если настройки этапов пусты или таблица очков не найдена, старые очки серии очищаются.
Если `pointsTable` не выбран, сервис использует поле `segmentPointsTable`
документа серии, а затем последнюю таблицу организатора.

Пересчёт запускается:

- после сохранения настроек сегментных зачётов и по `POST .../segment-scoring/recalculate`;
- после обновления протокола этапа (`SeriesStageProtocolManager.updateStageProtocolAndGC`
  → `recalculateSegmentScoring`);
- после обновления генеральной классификации (`SeriesStageProtocolManager.updateGC`);
- после добавления/удаления этапа и изменения параметров этапа (`SeriesOrganizer`).

## 🔌 API организатора

Все маршруты требуют `authOrganizer`; доступ проверяется по организатору серии.

| Метод и путь | Что делает |
| :--- | :--- |
| `GET /api/organizer/series/segment-scoring/:seriesId` | Настройки серии `{ settings, organizerId }` |
| `GET /api/organizer/series/segment-scoring/:seriesId/stage-segments` | Этапы, их маршруты, сегменты и фактические проезды |
| `PUT /api/organizer/series/segment-scoring` | Сохранить `{ seriesId, pointsTable, stages }` и пересчитать зачёты |
| `POST /api/organizer/series/segment-scoring/recalculate` | Пересчитать зачёты по `{ seriesId }` |
| `GET /api/organizer/series/segment-scoring/:seriesId/standings?stageOrder=N` | Таблицы `{ general, stageOrder, tables }`; без `stageOrder` — генеральный зачёт |
| `GET/POST/PUT/DELETE /api/organizer/points-tables` | Общие таблицы начисления очков для обоих видов зачётов |

`standings.tables` имеет структуру `sprint | climb` → `male | female` → `{ columns, rows }`.
Для этапа столбцы — проезды сегментов (`key = segmentId:attempt`), для генерального зачёта —
номера этапов из `stageOrders`. Строки отсортированы по сумме очков; `total` — итог райдера.
В таблицы попадают только райдеры, заработавшие хотя бы одно очко (`total > 0`).

## 🌐 Публичный API

| Метод и путь | Что делает |
| :--- | :--- |
| `GET /api/series/segment-scoring/:urlSlug` | Таблицы `{ general, stageOrder, tables }` генерального зачёта серии |
| `GET /api/series/segment-scoring/:urlSlug?stageOrder=N` | Таблицы зачёта указанного этапа |

Публичный endpoint доступен без авторизации и возвращает тот же формат, что и
`getStandings` организатора. `profileData` строки содержит `firstName`, `lastName`,
`imageSrc`, `countryAlpha3`, `gender` (`MALE` / `FEMALE` / `null`) и `category`.
Для общего зачёта категория берётся из `SeriesClassification.finalCategory`, для этапа —
из `StageResult.category` (с fallback на `categoryInRace`).

## 🔎 Метатеги

Серверные метатеги для всех URL `/series/:urlSlug/results/segment-scoring/...` формирует
`getSeriesSegmentScoringMeta` (`meta_tags/tags-async.ts`, регистрация в `meta_tags/handler.ts`).
Title и description учитывают этап (или общий зачёт), вид зачёта и пол; canonical ведёт на
нормализованный URL `.../segment-scoring/:scope/:mode/:gender`, OpenGraph-изображение берётся
из постера серии с запасным `series.webp`, `yandex_recommendations_tag` — `series`. Базовый
адрес без параметров канонизируется на `general/sprint/male`.

На клиенте те же теги обновляет `HelmetSeriesSegmentScoring` при переходах между страницами
сегментных зачётов.

## 🖥 UI настроек

- Список таблиц начисления очков загружается из общего `/api/organizer/points-tables`.
- Этап выбирается кнопками; сегменты делятся на «Спринт» и «Гора», проезды отмечаются
  общим `CheckboxSimple`. Кнопки «Отметить» и «Снять» отмечают или очищают все проезды
  текущего этапа и неактивны, когда действие не требуется.
- После «Сохранить» вызывается пересчёт; ниже в «Таблицах зачётов» доступны переключатели
  «Общий зачёт / Этап N», «Спринт / Гора», «Мужчины / Женщины».
- Для этапа заголовки столбцов показывают короткое название сегмента (первое слово; полное
  название, дистанция и проезд — в `title`-подсказке). Столбцы идут в порядке проездов от
  старта маршрута. В общем зачёте столбцы этапов подписаны «№1», «№2» и т.д.; итоговая
  сумма во всех таблицах выделена жирным, вместо нулевых очков выводится «-». Подстрока
  с дистанцией и проездом в заголовке окрашена серым (`--color-text-minor`).
- Названия сегментов в заголовках столбцов таблиц зачётов (в настройках и на публичной
  странице) являются ссылками на страницу этого сегмента
  `/race/statistics/segments/:segmentId` с выбранным полом в параметре `gender`.
- На публичной странице таблицы используют те же заголовки и данные `standings`, но
  отображаются через общие стили таблиц проекта и `TdRider` (аватар, флаг, ссылка на
  профиль). Доступны переключатели зачёта, этапа, вида и пола.
- Перед райдером в таблицах выводится категория (`CategoryBox`), заголовок «Категория» —
  через `ColumnName`. Столбец «Итого» имеет ширину по содержимому (`onlyContent`,
  `width: 1%`), поэтому не растягивается шире слова с учётом padding.
