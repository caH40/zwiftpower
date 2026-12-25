/**
 * Типы данных по сегментам заездов, получаемые напрямую из API Zwift.
 */

/** Сегмент из справочника Zwift (`GET /api/game_info`). */
export type TGameInfoSegment = {
  id: string; // unsigned int64 в виде строки (id не помещается в Number).
  name: string | null; // Название сегмента (archFriendlyName).
  world: number | null;
  direction: string | null;
  onRoutes: number[]; // Id маршрутов, на которых встречается сегмент.
};

/** Справочник игры Zwift (используемые поля). */
export type TGameInfo = {
  segments: TGameInfoSegment[];
  gameDictionaryUrl: string | null; // Ссылка на GameDictionary.xml с деталями сегментов.
};

/** Тип сегмента в справочнике Zwift. */
export type TSegmentType = 'sprint' | 'climb' | 'lap' | 'segment';

/** Результат прохождения сегмента из API Zwift (декодированный protobuf). */
export type TZwiftSegmentResult = {
  activityId: string | null; // Id активности (uint64 строкой).
  athleteId: number;
  segmentId: string;
  firstName: string | null;
  lastName: string | null;
  ts: number; // Серверное время Zwift (мс).
  elapsedMs: number; // Время на сегменте (мс).
  avgPower: number | null;
  weightGrams: number | null;
};

/** Результат атлета на сегменте заезда. */
export type TEventSegmentResult = {
  segmentId: string;
  segmentName: string | null;
  athleteId: number;
  firstName: string | null;
  lastName: string | null;
  attempt: number; // Сквозной номер прохождения сегмента атлетом (1, 2, 3…).
  lap: number; // Номер круга заезда.
  pass: number; // Номер прохождения сегмента внутри круга.
  passCount: number; // Сколько раз сегмент встречается на одном круге.
  ts: number;
  elapsedSeconds: number;
  avgPower: number | null;
  wattsPerKg: number | null;
  weightKg: number | null;
};

/** Данные заезда для ответов по сегментам. */
export type TEventSegmentsInfo = {
  id: number;
  name: string | null;
  from: string; // Начало окна запроса результатов (ISO).
  to: string;
  segmentsCount: number;
};

/** Ответ: атлет и все его результаты на сегментах заезда. */
export type TAthleteSegmentResults = {
  event: TEventSegmentsInfo;
  athleteId: number;
  results: TEventSegmentResult[];
};

/** Профиль райдера для отображения в таблицах сегментов. */
export type TSegmentRiderProfile = {
  firstName: string | null;
  lastName: string | null;
  imageSrc: string | null;
  countryAlpha3: string | null;
  gender: string | null;
};

/** Лучший результат райдера на сегменте. */
export type TSegmentBestResult = {
  athleteId: number;
  firstName: string | null;
  lastName: string | null;
  profile: TSegmentRiderProfile | null;
  category: string | null; // Категория (подгруппа) заезда атлета.
  attempt: number; // Сквозной номер прохождения сегмента атлетом.
  lap: number; // Круг заезда, на котором показан результат.
  pass: number; // Номер прохождения сегмента внутри круга.
  passCount: number; // Сколько раз сегмент встречается на одном круге.
  ts: number;
  elapsedSeconds: number;
  avgPower: number | null;
  wattsPerKg: number | null;
};

/** Лучшие результаты райдеров на сегменте за одно прохождение. */
export type TSegmentBestLap = {
  lap: number; // Номер круга заезда.
  pass: number; // Номер прохождения сегмента внутри круга.
  passCount: number; // Сколько раз сегмент встречается на одном круге.
  results: TSegmentBestResult[]; // По одному лучшему результату каждого райдера на этом прохождении.
};

/** Параметры сегмента из справочника (для строки параметров в таблицах заезда). */
export type TSegmentBestParams = {
  type: TSegmentType | null;
  distanceInKilometers: number | null;
  elevationGainInMeters: number | null;
  avgInclineInPercent: number | null;
};

/** Лучшие результаты райдеров на сегменте заезда. */
export type TSegmentBest = {
  segmentId: string;
  segmentName: string | null;
  passCount: number; // Сколько раз сегмент встречается на одном круге.
  params: TSegmentBestParams | null; // Параметры сегмента из справочника.
  results: TSegmentBestResult[]; // По одному лучшему результату каждого райдера за весь заезд.
  laps: TSegmentBestLap[]; // Лучшие результаты по кругам и прохождениям.
};

/** Ответ: лучшие результаты райдеров по всем сегментам заезда. */
export type TSegmentsBestResults = {
  event: TEventSegmentsInfo;
  segments: TSegmentBest[];
};

/** Ответ: онлайн-результаты райдеров на сегментах текущего заезда. */
export type TLiveSegmentsBestResults = TSegmentsBestResults & {
  isLive: boolean; // Идёт ли заезд в данный момент.
  updatedAt: string | null; // Время последнего обновления онлайн-результатов (ISO).
};

/** Результат обновления онлайн-результатов сегментов заезда. */
export type TLiveSegmentsRefreshResult = {
  isLive: boolean;
  updatedAt: string | null;
  participants: number; // Количество участников, за которыми ведётся наблюдение.
  results: number; // Количество сохранённых прохождений сегментов.
};

/** Сегмент в справочнике (для страницы всех сегментов). */
export type TSegmentCatalogItem = {
  segmentId: string;
  name: string;
  direction: string | null; // forward | reverse.
};

/** Сегменты, сгруппированные по миру Zwift. */
export type TSegmentWorldGroup = {
  worldId: number;
  worldName: string;
  worldSlug: string | null;
  imageUrl: string | null;
  segments: TSegmentCatalogItem[];
};

/** Справочник сегментов по мирам Zwift. */
export type TSegmentsCatalog = {
  worlds: TSegmentWorldGroup[];
};



/** Информация о сегменте для страницы сегмента. */
export type TSegmentPageInfo = {
  segmentId: string;
  name: string | null;
  direction: string | null;
  worlds: Array<{ id: number; name: string }>;
  routes: Array<{ id: number; name: string; imageUrl: string }>;
  distanceInKilometers: number | null;
  elevationGainInMeters: number | null;
  avgInclineInPercent: number | null;
  type: TSegmentType | null;
};

/** Строка таблицы результатов на сегменте (лучший результат райдера). */
export type TSegmentPageRow = {
  place: number;
  athleteId: number;
  firstName: string | null;
  lastName: string | null;
  profile: TSegmentRiderProfile | null;
  elapsedSeconds: number;
  avgPower: number | null;
  wattsPerKg: number | null;
  lap: number;
  eventId: number;
  eventName: string | null;
  eventStart: string | null;
};

/** Таблица результатов на странице сегмента. */
export type TSegmentGender = 'all' | 'male' | 'female';

/** Данные страницы сегмента: страница результатов выбранной таблицы. */
export type TSegmentPage = {
  segment: TSegmentPageInfo;
  gender: TSegmentGender;
  results: TSegmentPageRow[]; // Строки текущей страницы, места сквозные по всей таблице.
  total: number; // Всего результатов в выбранной таблице.
  currentPage: number;
  quantityPages: number;
};

/** Лучший результат атлета на сегменте (страница «Сегменты» в профиле). */
export type TAthleteSegmentBestRow = {
  segmentId: string;
  segmentName: string | null;
  worldId: number | null;
  worldName: string | null;
  elapsedSeconds: number;
  avgPower: number | null;
  wattsPerKg: number | null;
  place: number | null; // Место среди участников своего пола на сегменте.
  lap: number;
  eventId: number;
  eventName: string | null;
  eventStart: string | null;
};
