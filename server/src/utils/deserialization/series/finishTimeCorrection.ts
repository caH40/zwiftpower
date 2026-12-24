import { z } from 'zod';

/**
 * Проверка данных корректировки финишного времени результата этапа.
 */
export const FinishTimeCorrectionZSchema = z.object({
  userId: z
    .string()
    .describe('_id модератора, осуществляющего корректировку времени участнику заезда'),
  seriesId: z.string().describe('_id серии заездов'),
  stageResultId: z.string().describe('_id результата заезда этапа серии заездов'),
  timeInMilliseconds: z
    .number()
    .int()
    .describe('Знаковая корректировка времени в миллисекундах'),
  reason: z
    .string()
    .trim()
    .min(1, 'Укажите причину корректировки')
    .max(200, 'Причина не более 200 символов')
    .describe('Причина корректировки финишного времени'),
});
