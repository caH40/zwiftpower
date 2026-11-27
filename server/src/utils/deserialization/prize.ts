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
