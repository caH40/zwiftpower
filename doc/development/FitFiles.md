# Фитфайлы активностей: откуда берутся мощность и вес

## 📋 Обзор

Кривая мощности райдера (`powercurves`) строится по «фитфайлам» активностей —
посекундным массивам мощности, которые сохраняются в коллекцию `fitfiles`.
Для каждой активности в `fitfiles` хранится и вес райдера (`weightInGrams`),
по которому считается удельная мощность (Вт/кг). Вес фиксируется в момент
сохранения активности и в дальнейшем не пересчитывается.

Важно: в проекте используется **не бинарный FIT-файл**, а JSON-данные активности
из API Zwift (`powerInWatts`, каденс, пульс, скорость и т.д.). Поля веса в этих
данных нет, поэтому вес берётся из профиля райдера или из протокола заезда.

## 🔗 Откуда берутся данные

| Данные | Источник | Модуль |
| :--- | :--- | :--- |
| Список активностей райдера | `GET activity-feed/feed/?feedType=OTHER_PROFILE&profile_id={zwiftId}&limit=50` | `service/zwift/fitfiles/activities.ts` (`getActivities`) |
| Активность целиком (в т.ч. `fitnessData.fullDataUrl`) | `GET activities/{activityId}` | `service/zwift/activity.ts` (`getFullDataUrl`) |
| Посекундная мощность и другие массивы | `GET` по `fullDataUrl` (домен Zwift, путь после `/api/`) | `service/zwift/power.ts` (`getPowers`) |
| Текущий вес райдера | `GET profiles/{zwiftId}` → `weight` (в граммах) | `service/zwift/rider.ts` (`getZwiftRiderService`) |
| Вес на момент заезда | `ZwiftResult.profileData.weightInGrams` (вес из протокола заезда) | `Model/ZwiftResult.ts` |

`getPowers` возвращает `powerInWatts: number[]` — мощность с шагом 1 секунда.
Остальные поля ответа (`cadencePerMin`, `heartRate`, `distanceInCm`,
`speedInCmPerSec`, `timeInSec`, `altitudeInCm`, `latlng`) в кривой мощности
не используются.

## 🗂 Коллекции

### `fitfiles` — активности с мощностью (`Model/FitFile.ts`)

Один документ на райдера (`zwiftId` уникален), активности хранятся массивом.

| Поле | Назначение |
| :--- | :--- |
| `zwiftId` | Id райдера в Zwift (уникальный) |
| `dateLastedActivity` | Дата самой новой сохранённой активности (мс). Используется ночным фильтром «новые активности» |
| `dateUpdate` | Зарезервировано, в коде не заполняется |
| `activities[].name` | Название активности |
| `activities[].eventId` | Id Эвента, если активность была в заезде (иначе `null`) |
| `activities[].date` | Дата активности (мс). Для заездов — время старта Эвента, для тренировок — время старта активности |
| `activities[].powerInWatts` | Посекундная мощность в виде JSON-строки |
| `activities[].weightInGrams` | **Вес райдера (г), по которому считается Вт/кг** |
| `activities[].banned` | Активность исключена из кривой мощности (модерация) |
| `activities[].isVirtualPower` | Признак виртуальной мощности |
| `activities[]._id` | ObjectId поддокумента — по первым 4 байтам можно узнать **время записи** активности |

### `powercurves` — кривая мощности (`Model/PowerCurve.ts`)

Один документ на райдера. Два массива точек по интервалам 5, 15, 30, 60, 180,
300, 720, 1200, 1800, 2400, 3600 секунд:

| Массив | Поля точки |
| :--- | :--- |
| `pointsWatts` | `duration`, `value` (Вт), `date`, `name`, `isVirtualPower`, `bannedForLeaderboard` |
| `pointsWattsPerKg` | То же + **`weightInGrams`** — вес, по которому рассчитана удельная мощность |

## 🔄 Когда и как сохраняются активности

### 1. Ночное обновление (CronJob `0 0 2 * * *`, 02:00 МСК)

`service/timer.ts` → `removeActivityFromFitFile()` → `updateAllPowerCurve()`
(`service/updates/power-curve.ts`):

1. `removeActivityFromFitFile` — удаляет из `fitfiles` активности старше
   **60 дней** (используется `millisecondsIn60Days`, хотя в комментариях к коду
   написано «90»).
2. Для каждого райдера с кривой мощности — `createFitFiles(zwiftId)`
   (`service/zwift/fitfiles/fitfiles.ts`):
   - `getActivities` — последние 50 активностей из фида;
   - `filterActivities` — оставляет активности не старше 90 дней, новее
     `dateLastedActivity`, и **исключает дубли по `eventId` и по дате**;
   - `getZwiftRiderService` — текущий вес профиля (для тренировок);
   - `getEventWeights` — веса из протоколов заездов по `eventId` (из
     `ZwiftResult.profileData.weightInGrams`);
   - `getFitFilesFromZwift` — для каждой активности: вес заезда из протокола,
     иначе текущий вес профиля; активности без корректного веса пропускаются
     по одной;
   - `saveFitFiles` — `$addToSet` активностей и `dateLastedActivity` = дата
     самой новой из сохранённых.
3. Для каждого райдера — `updatePowerCurve(zwiftId)` — пересчёт кривой по
   активностям из `fitfiles`.
4. `repairPowerCurves()` — исправление кривых с нечисловой удельной мощностью
   (см. раздел про ограничения).

Ручной запуск того же обновления из админки:
`PUT /api/admin/riders/power-curve` (`updateFitFileAndPowerCurveService`).

### 2. Обновление результатов заезда

При обновлении результатов (`updateResultsEvent` → `addCriticalPowers`) для
каждого результата с доступным FIT-файлом вызывается `saveFitFile`
(`service/updates/results_event/criticalpower/fitfile-save.ts`):

- вес берётся из протокола заезда — `result.profileData.weightInGrams`;
- если активность с таким `eventId` уже есть в `fitfiles` (например, её успел
  сохранить ночной джоб), дубль не создаётся: вес существующей активности
  **исправляется на протокольный**;
- `dateLastedActivity` обновляется через `$max`, чтобы ночной джоб не считал
  эту активность новой.

## 📊 Как считается кривая мощности

`updatePowerCurve` (`service/zwift/power_curve/power-curve-update.ts`):

1. `getFitFile` (`power-curve-updateDB.ts`) читает документ, исключает
   забаненные активности и удаляет активности старше 90 дней.
2. Для каждого интервала из `intervals-cp.ts` перебираются активности:
   `getInterval({ powerInWatts, weightInKilogram, interval })` находит
   максимальную среднюю мощность за интервал (скользящее окно);
3. `weightInKilogram = activity.weightInGrams / 1000` — **тот вес, который
   зафиксирован в активности**;
4. в кривую попадает максимум по всем активностям; для `pointsWattsPerKg`
   сохраняется `weightInGrams` активности-рекорда;
5. если вес активности некорректен (0/нет), активность учитывается только в
   абсолютной мощности (`pointsWatts`), удельная мощность для неё не считается.

### Кривая мощности в сравнении результатов заезда

`GET /api/race/results/:eventId/power-curve?profileIds=...` для выбранных
райдеров читает посекундную мощность из `fitfiles` и считает лучшую среднюю
мощность на интервалах по всему времени заезда: до 30 секунд с шагом 1 секунда,
до минуты — 5 секунд, до 2 минут — 10 секунд, до 10 минут — 30 секунд, до часа —
1 минута, далее до конца заезда — 5 минут. Последняя точка равна фактической
длительности заезда. Если FIT-файла нет, клиент показывает прежние CP-интервалы
из результата.

## 🧾 Где вес виден в интерфейсе и API

- **Профиль → «Результаты», бары мощности** (`components/CPBlock`, `CPBox`):
  подсказка бара «вт/кг» показывает дату, название заезда и вес:
  `02.12.26, Zwift - Race: KOMON CATCH UP RACE · вес 59 кг`.
  Вес берётся из `PowerCurve.pointsWattsPerKg[].weightInGrams`. Для старых
  кривых, сохранённых до появления поля, вес вычисляется в DTO по паре
  «ватты / вт/кг» при совпадении длительности и даты точки
  (`utils/power-curve-weights.ts`, используется в `userProfileDto` и
  `userPowerDto`).
- **Админка → «Активности»** `/admin/riders/:zwiftId/activities`:
  `GET /api/admin/fitfile/:zwiftId` отдаёт `fitfiles` как есть, колонка
  «Вес, кг» — это `activities[].weightInGrams`.
- **API профиля**: `GET /api/race/profile/:zwiftId` и
  `GET /api/race/profile/:zwiftId/power` — в `powerCurve.pointsWattsPerKg`
  есть `weightInGrams`.

## ⚠️ Правила и ограничения

- **Истории веса нет.** Вес тренировки = вес профиля в момент сохранения
  активности (ночной джоб, задержка до суток); вес заезда = вес из протокола
  заезда. Если райдер часто меняет вес, у старых тренировок Вт/кг может
  отличаться от того, что показывал Zwift в момент активности.
- **В данных активности веса нет** (ни в фиде, ни в `powerInWatts`), поэтому
  «взять вес из FIT» нельзя.
- **Дубли активностей.** До появления дедупликации (v2.132.75) ночной джоб мог
  повторно сохранить активность заезда с текущим весом профиля: получались две
  записи с одним `eventId` и разными весами. Сейчас дубли по `eventId` и дате
  отсекаются, `saveFitFile` исправляет вес существующей активности. Старые
  дубли в БД автоматически не удаляются — нужна разовая очистка (оставить
  запись с весом протокола) и пересчёт кривой.
- **Окна хранения.** Ночная очистка `fitfiles` — 60 дней, чтение для кривой —
  90 дней. `dateLastedActivity` — дата активности, а не время сохранения;
  время сохранения можно узнать по ObjectId поддокумента активности.
- **Вес 0/отсутствует.** Активность без корректного веса не сохраняется ночным
  джобом (пропускается отдельно, остальные сохраняются). Если такой вес всё же
  попал в БД, кривая для Вт/кг не считается, а `repairPowerCurves` восстанавливает
  вес из профиля `Rider` и пересчитывает кривую (при отсутствии `FitFile`
  некорректные точки удаляются).
- **Модерация.** Забаненные активности (`banned`) исключаются из кривой;
  `isVirtualPower` и `bannedForLeaderboard` участвуют в рейтинговых таблицах.
- **`dateUpdate`** в `fitfiles` не заполняется — не использовать как время
  обновления.

## 🔍 Диагностика веса в конкретной активности

1. Время записи активности — по `_id` поддокумента (ObjectId, первые 4 байта —
   Unix-время). В админке «Активности» есть колонка `_id активности в БД`.
2. Сравнить вес активности с протоколом заезда:
   `ZwiftResult.profileData.weightInGrams` по `eventId` и `profileId`.
3. Проверить дубли: одинаковые `activities.date` или `eventId` с разными
   `weightInGrams`.

```js
db.fitfiles.aggregate([
  { $match: { zwiftId: 1581453 } },
  { $unwind: '$activities' },
  {
    $project: {
      _id: '$activities._id',
      savedAt: { $toDate: '$activities._id' }, // когда записали
      activityDate: { $toDate: '$activities.date' }, // когда была активность
      weightKg: { $divide: ['$activities.weightInGrams', 1000] },
      eventId: '$activities.eventId',
      name: '$activities.name',
    },
  },
  { $sort: { savedAt: 1 } },
]);
```

## 🧩 Файлы

| Файл | Назначение |
| :--- | :--- |
| `service/zwift/fitfiles/fitfiles.ts` | Ночное сохранение активностей (`createFitFiles`) |
| `service/zwift/fitfiles/activities.ts` | Получение списка активностей и полной активности из Zwift |
| `service/zwift/fitfiles/filter-activities.ts` | Фильтр новых активностей и дедупликация по `eventId`/дате |
| `service/zwift/fitfiles/activity-weights.ts` | Веса из протоколов заездов и выбор веса активности |
| `service/zwift/fitfiles/fitfileFromZwift.ts` | Получение мощности из активности и формирование записи `FitFile` |
| `service/zwift/fitfiles/fitfilestoDB.ts` | Сохранение активностей в `fitfiles` |
| `service/updates/results_event/criticalpower/fitfile-save.ts` | Сохранение FIT-файла заезда с весом из протокола |
| `service/updates/fitfiles.ts` | Очистка активностей старше 60 дней |
| `service/zwift/power_curve/power-curve-update.ts` | Расчёт кривой мощности по активностям |
| `service/zwift/power_curve/power-curve-updateDB.ts` | Чтение `fitfiles`, сохранение `powercurves` |
| `service/updates/power-curve.ts` | Ночное обновление всех кривых и исправление битых значений |
| `dto/user-profile.dto.ts`, `dto/user-power.dto.ts`, `utils/power-curve-weights.ts` | Вес в точках Вт/кг для профиля |
| `components/CPBlock`, `components/CPBox` | Бары мощности и подсказка с весом |

## 🧭 Связанные документы

- `doc/development/UpdateJobs.md` — очередь и блокировки обновлений.
- `doc/development/SeriesResultsUpdater.md` — обновление результатов серий.
