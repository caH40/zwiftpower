// Ключи, значения которых нельзя писать в логи.
const SENSITIVE_KEYS = [
  'password',
  'pass',
  'newpassword',
  'token',
  'accesstoken',
  'refreshtoken',
  'authorization',
  'cookie',
  'secret',
  'secretkey',
  'apikey',
  'iv',
  'code',
  'activationtoken',
];

const MAX_DEPTH = 4;
const MAX_ARRAY_ITEMS = 50;
const MAX_STRING_LENGTH = 300;

/**
 * Преобразование значения в безопасный для логов вид:
 * скрытие чувствительных полей, ограничение глубины, длины строк и количества элементов массива.
 */
export function maskSensitive(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) {
    return value;
  }

  if (typeof value === 'string') {
    return value.length > MAX_STRING_LENGTH
      ? `${value.slice(0, MAX_STRING_LENGTH)}… (обрезано, всего ${value.length} символов)`
      : value;
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Array.isArray(value)) {
    if (depth >= MAX_DEPTH) {
      return `[массив из ${value.length} элементов]`;
    }

    return value.slice(0, MAX_ARRAY_ITEMS).map((item) => maskSensitive(item, depth + 1));
  }

  if (typeof value === 'object') {
    if (depth >= MAX_DEPTH) {
      return '[объект]';
    }

    const result: Record<string, unknown> = {};

    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.includes(key.toLowerCase())) {
        result[key] = '[скрыто]';
        continue;
      }

      result[key] = maskSensitive(item, depth + 1);
    }

    return result;
  }

  return String(value);
}

/**
 * Преобразование значения в JSON для записи в лог.
 * @param value значение
 * @param maxLength максимальная длина итоговой строки
 */
export function toSafeJson(value: unknown, maxLength = 3000): string | undefined {
  if (value === undefined) {
    return undefined;
  }

  try {
    const json = JSON.stringify(maskSensitive(value));

    if (!json) {
      return undefined;
    }

    return json.length > maxLength ? `${json.slice(0, maxLength)}… (обрезано)` : json;
  } catch (error) {
    return `Не удалось преобразовать значение в JSON: ${
      error instanceof Error ? error.message : String(error)
    }`;
  }
}
