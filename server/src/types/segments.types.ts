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
};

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
  attempt: number; // Порядковый номер прохождения сегмента атлетом (круг).
  ts: number;
  elapsedSeconds: number;
  avgPower: number | null;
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

/** Лучший результат на сегменте. */
export type TSegmentBestResult = {
  athleteId: number;
  firstName: string | null;
  lastName: string | null;
  attempt: number;
  ts: number;
  elapsedSeconds: number;
  avgPower: number | null;
};

/** Лучший результат на сегменте за конкретный круг. */
export type TSegmentBestLap = {
  lap: number;
  best: TSegmentBestResult | null;
};

/** Лучшие результаты по сегменту заезда. */
export type TSegmentBest = {
  segmentId: string;
  segmentName: string | null;
  best: TSegmentBestResult | null;
  laps: TSegmentBestLap[];
};

/** Ответ: лучшие результаты по всем сегментам заезда (в том числе по кругам). */
export type TSegmentsBestResults = {
  event: TEventSegmentsInfo;
  segments: TSegmentBest[];
};

