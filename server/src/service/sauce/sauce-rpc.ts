import { sauceRpcTimeoutMs, sauceUrl } from '../../config/environment.js';

/** Конверт ответа RPC Sauce for Zwift. */
type TSauceRpcEnvelope<T> = {
  success: boolean;
  value?: T;
  error?: { name?: string; message?: string };
};

/**
 * Вызов RPC-метода Sauce for Zwift.
 * Аргументы передаются позиционно (POST /api/rpc/v1/<name> с JSON-массивом аргументов).
 *
 * @param {string} method - Название RPC-метода.
 * @param {unknown[]} args - Аргументы метода.
 * @returns {Promise<T>} Значение `value` из конверта ответа.
 */
export async function sauceRpc<T>(method: string, ...args: unknown[]): Promise<T> {
  const url = `${sauceUrl}/api/rpc/v1/${method}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(sauceRpcTimeoutMs),
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'неизвестная ошибка';
    throw new Error(`Sauce for Zwift недоступен по адресу ${sauceUrl}: ${reason}`);
  }

  let body: TSauceRpcEnvelope<T>;
  try {
    body = (await response.json()) as TSauceRpcEnvelope<T>;
  } catch {
    throw new Error(`${method}: некорректный ответ Sauce for Zwift (HTTP ${response.status})`);
  }

  if (!body?.success) {
    const message = body?.error?.message || `HTTP ${response.status}`;
    throw new Error(`${method}: ${message}`);
  }

  return body.value as T;
}
