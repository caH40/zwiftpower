import { z } from 'zod';

/**
 * Схема настроек рассылок из публичной страницы управления подписками.
 */
export const UnsubscribeNotificationsZSchema = z.object({
  notifications: z.object({
    news: z.boolean(),
    events: z.boolean(),
    development: z.boolean(),
  }),
});
