import { Types } from 'mongoose';

/** Тип награды. */
export type TAwardKind = 'power' | 'powerPerKg' | 'segment' | 'catchup';

/** Зачёт награды по полу (у Catchup пола нет). */
export type TAwardGender = 'male' | 'female' | 'all';

/** Одна запись награды (райдер и его место). */
export type TAwardEntry = {
  zwiftId: number;
  place: number;
  value: number; // Мощность (Вт), удельная мощность (Вт/кг) или время на сегменте (мс).
  eventId: number | null;
  achievedAt: Date | null;
};

/** Документ коллекции наград: одна область ранжирования. */
export type TAward = {
  _id?: Types.ObjectId;
  key: string; // Уникальный ключ области, например 'power:male:300'.
  kind: TAwardKind;
  gender: TAwardGender | null;
  interval: number | null; // Интервал мощности, секунды.
  segmentId: string | null;
  seriesId: Types.ObjectId | null;
  title: string | null; // Название сегмента или серии.
  urlSlug: string | null; // Ссылка на серию (для Catchup).
  places: number; // Сколько мест считали.
  period: { from: Date; to: Date };
  entries: TAwardEntry[];
  computedAt: Date;
  createdAt?: Date;
  updatedAt?: Date;
};

/** Награда в профиле райдера (одна запись). */
export type TProfileAward = {
  kind: TAwardKind;
  gender: TAwardGender | null;
  interval: number | null;
  segmentId: string | null;
  title: string | null;
  urlSlug: string | null;
  place: number;
  value: number;
  eventId: number | null;
  achievedAt: string | null;
};

/** Награды профиля, сгруппированные по разделам. */
export type TProfileAwards = {
  power: TProfileAward[];
  powerPerKg: TProfileAward[];
  segments: TProfileAward[];
  catchup: TProfileAward[];
  computedAt: string | null;
};
