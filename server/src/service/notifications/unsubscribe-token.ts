import { createHash, randomUUID } from 'node:crypto';

import jwt from 'jsonwebtoken';

import { jwtAccessSecret } from '../../config/environment.js';

/** Срок действия ссылки на управление рассылками. */
export const UNSUBSCRIBE_TOKEN_TTL_DAYS = 30;

const UNSUBSCRIBE_TOKEN_PURPOSE = 'email-notifications-unsubscribe';
const UNSUBSCRIBE_TOKEN_ISSUER = 'zwiftpower.ru';
const UNSUBSCRIBE_TOKEN_AUDIENCE = 'email-notifications-unsubscribe';

// Отдельный секрет: unsubscribe-токен нельзя использовать как access-токен.
const unsubscribeSecret = createHash('sha256')
  .update(`${jwtAccessSecret}:${UNSUBSCRIBE_TOKEN_PURPOSE}`)
  .digest();

export type TUnsubscribeTokenResult =
  | { ok: true; userId: string }
  | { ok: false; reason: 'expired' | 'invalid' };

/**
 * Создание персонального токена для ссылки управления рассылками из письма.
 */
export function createUnsubscribeToken(userId: string): string {
  return jwt.sign({ purpose: UNSUBSCRIBE_TOKEN_PURPOSE }, unsubscribeSecret, {
    algorithm: 'HS256',
    subject: String(userId),
    issuer: UNSUBSCRIBE_TOKEN_ISSUER,
    audience: UNSUBSCRIBE_TOKEN_AUDIENCE,
    jwtid: randomUUID(),
    expiresIn: `${UNSUBSCRIBE_TOKEN_TTL_DAYS}d`,
  });
}

/**
 * Проверка токена из ссылки на управление рассылками.
 */
export function verifyUnsubscribeToken(token: string): TUnsubscribeTokenResult {
  try {
    const payload = jwt.verify(token, unsubscribeSecret, {
      algorithms: ['HS256'],
      issuer: UNSUBSCRIBE_TOKEN_ISSUER,
      audience: UNSUBSCRIBE_TOKEN_AUDIENCE,
    });

    if (
      typeof payload === 'string' ||
      payload.purpose !== UNSUBSCRIBE_TOKEN_PURPOSE ||
      typeof payload.sub !== 'string' ||
      !payload.sub
    ) {
      return { ok: false, reason: 'invalid' };
    }

    return { ok: true, userId: payload.sub };
  } catch (error) {
    return {
      ok: false,
      reason: error instanceof jwt.TokenExpiredError ? 'expired' : 'invalid',
    };
  }
}
