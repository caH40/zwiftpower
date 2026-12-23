import mongoose from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createUnsubscribeToken } from './unsubscribe-token.js';
import {
  getUnsubscribeInfo,
  UnsubscribeTokenError,
  updateUnsubscribeInfo,
} from './unsubscribe.js';

const repositoryMocks = vi.hoisted(() => ({
  getNotificationSettings: vi.fn(),
  updateNotifications: vi.fn(),
}));

vi.mock('../../repositories/User.js', () => ({
  UserRepository: class {
    getNotificationSettings = repositoryMocks.getNotificationSettings;
    updateNotifications = repositoryMocks.updateNotifications;
  },
}));

const userId = '507f1f77bcf86cd799439011';
const token = createUnsubscribeToken(userId);

describe('управление рассылками по токену', () => {
  beforeEach(() => {
    repositoryMocks.getNotificationSettings.mockReset();
    repositoryMocks.updateNotifications.mockReset();
  });

  it('возвращает маскированный email и текущие рассылки', async () => {
    repositoryMocks.getNotificationSettings.mockResolvedValue({
      _id: new mongoose.Types.ObjectId(userId),
      email: 'rider@example.com',
      notifications: { news: true, events: false },
    });

    const response = await getUnsubscribeInfo(token);

    expect(response.data).toEqual({
      email: 'r***@example.com',
      notifications: { news: true, events: false, development: false },
    });
  });

  it('сохраняет выбранные пользователем рассылки', async () => {
    repositoryMocks.getNotificationSettings.mockResolvedValue({
      _id: new mongoose.Types.ObjectId(userId),
      email: 'rider@example.com',
      notifications: { news: true, events: true, development: true },
    });
    repositoryMocks.updateNotifications.mockImplementation(async (_id, notifications) => ({
      notifications,
    }));

    const notifications = { news: false, events: true, development: false };
    const response = await updateUnsubscribeInfo({ token, notifications });

    expect(repositoryMocks.updateNotifications).toHaveBeenCalledWith(userId, notifications);
    expect(response.data.notifications).toEqual(notifications);
    expect(response.message).toBe('Настройки рассылок сохранены.');
  });

  it('сообщает, если отключены все рассылки', async () => {
    repositoryMocks.getNotificationSettings.mockResolvedValue({
      _id: new mongoose.Types.ObjectId(userId),
      email: 'rider@example.com',
    });
    repositoryMocks.updateNotifications.mockResolvedValue({
      notifications: { news: false, events: false, development: false },
    });

    const response = await updateUnsubscribeInfo({
      token,
      notifications: { news: false, events: false, development: false },
    });

    expect(response.message).toContain('отписаны от всех рассылок');
  });

  it('не обращается к пользователю при недействительном токене', async () => {
    await expect(getUnsubscribeInfo('invalid-token')).rejects.toBeInstanceOf(
      UnsubscribeTokenError
    );
    expect(repositoryMocks.getNotificationSettings).not.toHaveBeenCalled();
  });
});
