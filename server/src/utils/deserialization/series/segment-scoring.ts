import { z } from 'zod';

const attemptSchema = z.object({
  attempt: z.number().int().min(1),
  label: z.string().nullable().optional(),
});

const segmentSchema = z.object({
  segmentId: z.string().min(1),
  name: z.string().nullable().optional(),
  mode: z.enum(['sprint', 'climb']),
  attempts: z.array(attemptSchema).min(1),
});

const stageSchema = z.object({
  order: z.number().int().min(0),
  segments: z.array(segmentSchema).default([]),
});

/**
 * Схема валидации настроек сегментных зачётов серии.
 */
export const SegmentScoringZSchema = z.object({
  seriesId: z.string().min(1),
  pointsTable: z.string().nullable().optional(),
  stages: z.array(stageSchema).default([]),
});

/**
 * Схема валидации запроса пересчёта сегментных зачётов.
 */
export const SegmentScoringRecalculateZSchema = z.object({
  seriesId: z.string().min(1),
});
