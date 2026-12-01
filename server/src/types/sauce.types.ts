/**
 * Типы данных Sauce for Zwift (локальный RPC API), используемые для сегментов заездов.
 * Описание методов: docs/rpc-data.md в проекте zwift_sauce.
 */

/** Сегмент (Sauce RPC getSegment / getCourseSegments). */
export type TSauceSegment = {
  id: number;
  name?: string | null;
  distance?: number | null;
  courseId?: number | null;
};

/** Результат прохождения сегмента (Sauce RPC getSegmentResults). */
export type TSauceSegmentResult = {
  athleteId: number;
  profileId?: number | null;
  elapsed: number;
  ts: number;
  eventSubgroupId?: number | null;
  avgPower?: number | null;
  avgHR?: number | null;
};

/** Подгруппа события Sauce. */
export type TSauceEventSubgroup = {
  id: number;
  ts?: number | string | null;
  eventSubgroupStart?: number | string | null;
  endTS?: number | string | null;
  estimatedFinish?: number | string | null;
  routeId?: number | null;
};

/** Событие Sauce (используемые поля). */
export type TSauceEvent = {
  id: number;
  name?: string | null;
  ts?: number | string | null;
  eventStart?: number | string | null;
  mapId?: number | null;
  courseId?: number | null;
  routeId?: number | null;
  laps?: number | null;
  eventSubgroups?: TSauceEventSubgroup[];
};

/** Маршрут Sauce (используемые поля). */
export type TSauceRoute = {
  id: number;
  manifest?: { segmentIds?: number[] }[];
};

/** Атлет Sauce (используемые поля). */
export type TSauceAthlete = {
  id: number;
  firstName?: string | null;
  lastName?: string | null;
  fullname?: string | null;
  team?: string | null;
};

/** Результат атлета на сегменте заезда. */
export type TAthleteSegmentResult = {
  segmentId: number;
  segmentName: string | null;
  segmentDistance: number | null;
  attempt: number; // Порядковый номер прохождения сегмента атлетом (круг).
  ts: number; // Время прохождения (мс).
  elapsed: number; // Время на сегменте (секунды).
  avgPower: number | null;
  avgHR: number | null;
  eventSubgroupId: number | null;
};

/** Данные события для ответов по сегментам. */
export type TEventSegmentsInfo = {
  id: number;
  name: string | null;
  routeId: number | null;
  laps: number | null;
  from: string; // Начало окна запроса результатов (ISO).
  to: string; // Конец окна запроса результатов (ISO).
};

/** Ответ: атлет и все его результаты на сегментах заезда. */
export type TAthleteSegmentResults = {
  event: TEventSegmentsInfo;
  athlete: { id: number; name: string | null; team: string | null } | null;
  results: TAthleteSegmentResult[];
};

/** Лучший результат на сегменте. */
export type TSegmentBestResult = {
  athleteId: number;
  elapsed: number;
  ts: number;
  eventSubgroupId: number | null;
};

/** Лучший результат на сегменте за конкретный круг. */
export type TSegmentBestLap = {
  lap: number;
  best: TSegmentBestResult | null;
};

/** Лучшие результаты по сегменту заезда. */
export type TSegmentBest = {
  segmentId: number;
  segmentName: string | null;
  segmentDistance: number | null;
  best: TSegmentBestResult | null;
  laps: TSegmentBestLap[];
};

/** Ответ: лучшие результаты по всем сегментам заезда (в том числе по кругам). */
export type TSegmentsBestResults = {
  event: TEventSegmentsInfo;
  segments: TSegmentBest[];
};
