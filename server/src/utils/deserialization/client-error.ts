import { z } from 'zod';

/**
 * Ошибка, присланная из браузера (client/index.html: window.onerror, unhandledrejection,
 * ошибка загрузки скрипта, «приложение не смонтировалось»).
 * Поля с большими строками ограничены, чтобы запрос нельзя было раздуть.
 */
export const ClientErrorZSchema = z.object({
  kind: z
    .enum(['error', 'unhandledrejection', 'resource', 'app_stuck'])
    .describe('Тип события: ошибка, отклонённый промис, незагруженный скрипт, зависшая загрузка'),

  message: z.string().min(1).max(1500).describe('Текст ошибки'),
  name: z.string().max(200).optional().describe('Имя ошибки (TypeError, ReferenceError и т.п.)'),
  stack: z.string().max(8000).optional().describe('Стэк ошибки'),
  source: z.string().max(1000).optional().describe('Файл, в котором произошла ошибка'),
  line: z.number().int().nonnegative().max(10000000).optional().describe('Строка'),
  column: z.number().int().nonnegative().max(10000000).optional().describe('Колонка'),
  resourceUrl: z.string().max(2000).optional().describe('Адрес ресурса, который не загрузился'),
  pageUrl: z.string().max(2000).optional().describe('Адрес страницы, на которой произошла ошибка'),
  bundle: z.string().max(200).optional().describe('Имя загруженного бандла (какая сборка)'),
  language: z.string().max(50).optional().describe('Язык браузера'),
  screen: z.string().max(50).optional().describe('Разрешение экрана'),
  resources: z.string().max(2000).optional().describe('Загруженные файлы бандла'),
  storageBlocked: z.boolean().optional().describe('Недоступен localStorage'),
  cookieEnabled: z.boolean().optional().describe('Включены ли cookie в браузере'),
  readyState: z.string().max(50).optional().describe('document.readyState в момент ошибки'),
});

export type TClientError = z.infer<typeof ClientErrorZSchema>;
