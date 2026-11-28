import { z } from 'zod';

/**
 * Схема тела запроса на разбор ссылки на источник розыгрыша.
 */
export const PrizeSourceLinkZSchema = z.object({
  link: z
    .string({ required_error: 'Обязательное поле' })
    .trim()
    .min(1, 'Обязательное поле')
    .max(500, 'Не больше 500 символов'),
});

const prizeUrlSchema = z
  .string()
  .trim()
  .max(500, 'Не больше 500 символов')
  .refine(
    (value) => /^https?:\/\/\S+$/.test(value),
    'Ссылка должна начинаться с http:// или https://'
  );

const prizeNameSchema = z
  .string({ required_error: 'Обязательное поле' })
  .trim()
  .min(1, 'Обязательное поле')
  .max(100, 'Не больше 100 символов');

const prizeQuantitySchema = z.coerce
  .number({ invalid_type_error: 'Только числа' })
  .int('Только целые числа без точки')
  .min(1, 'Минимальное значение: 1');

const prizeRulesSchema = z.string().trim().max(500, 'Не больше 500 символов');

/**
 * Схема тела запроса на создание розыгрыша приза.
 */
export const PrizeCreateZSchema = z.object({
  link: PrizeSourceLinkZSchema.shape.link,
  prizeName: prizeNameSchema,
  prizeUrl: prizeUrlSchema.nullable().optional(),
  quantity: prizeQuantitySchema,
  rules: prizeRulesSchema.nullable().optional(),
});

/**
 * Схема тела запроса на обновление розыгрыша приза.
 * Источник участников не изменяется.
 */
export const PrizeUpdateZSchema = z
  .object({
    prizeName: prizeNameSchema.optional(),
    prizeUrl: prizeUrlSchema.nullable().optional(),
    quantity: prizeQuantitySchema.optional(),
    rules: prizeRulesSchema.nullable().optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Не переданы поля для изменения',
  });

/**
 * Схема тела запроса на запуск розыгрыша приза.
 */
export const PrizeStartZSchema = z.object({
  zwiftIds: z
    .array(z.coerce.number().int('Только целые числа').positive('Только положительные значения'))
    .min(1, 'Нужен хотя бы один участник'),
  winnersCount: z.coerce
    .number({ invalid_type_error: 'Только числа' })
    .int('Только целые числа без точки')
    .min(1, 'Минимальное значение: 1'),
});
