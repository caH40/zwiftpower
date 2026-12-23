import { describe, expect, it, vi } from 'vitest';

import { validateAccessToken } from '../authentication/token.js';
import { createUnsubscribeToken, verifyUnsubscribeToken } from './unsubscribe-token.js';

const userId = '507f1f77bcf86cd799439011';

describe('unsubscribe token', () => {
  it('проверяет токен и возвращает пользователя', () => {
    const token = createUnsubscribeToken(userId);

    expect(verifyUnsubscribeToken(token)).toEqual({ ok: true, userId });
  });

  it('создаёт отдельный токен для каждого письма', () => {
    const first = createUnsubscribeToken(userId);
    const second = createUnsubscribeToken(userId);

    expect(first).not.toBe(second);
  });

  it('отклоняет повреждённый токен', () => {
    const token = createUnsubscribeToken(userId);

    expect(verifyUnsubscribeToken(`${token}broken`)).toEqual({
      ok: false,
      reason: 'invalid',
    });
  });

  it('не принимается как access-токен авторизации', () => {
    const token = createUnsubscribeToken(userId);

    expect(() => validateAccessToken(token)).toThrow();
  });

  it('сообщает об истёкшей ссылке', () => {
    vi.useFakeTimers();

    try {
      vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
      const token = createUnsubscribeToken(userId);

      vi.setSystemTime(new Date('2026-02-15T00:00:00Z'));

      expect(verifyUnsubscribeToken(token)).toEqual({ ok: false, reason: 'expired' });
    } finally {
      vi.useRealTimers();
    }
  });
});
