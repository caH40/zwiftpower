import { Types } from 'mongoose';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { User as UserModel } from '../../../Model/User.js';
import { findUserByVkId, normalizeVkUserId } from './vk-id.js';

const findOneSpy = vi.spyOn(UserModel.collection, 'findOne');

describe('VK ID пользователя', () => {
  beforeEach(() => {
    findOneSpy.mockReset();
  });

  afterEach(() => {
    findOneSpy.mockReset();
  });

  it('приводит строковый VK ID к числу', () => {
    expect(normalizeVkUserId('1234567890')).toBe(1234567890);
    expect(normalizeVkUserId(1234567890)).toBe(1234567890);
  });

  it('отклоняет некорректный VK ID', () => {
    expect(() => normalizeVkUserId('')).toThrow('Некорректный VK ID');
    expect(() => normalizeVkUserId('123abc')).toThrow('Некорректный VK ID');
    expect(() => normalizeVkUserId(0)).toThrow('Некорректный VK ID');
  });

  it('ищет пользователя и по числовому, и по строковому VK ID', async () => {
    findOneSpy.mockResolvedValue({
      _id: new Types.ObjectId(),
      username: 'rider',
      password: 'password',
      email: 'rider@example.com',
      externalAccounts: { vk: { id: '1234567890' } },
    } as never);

    const user = await findUserByVkId('1234567890');

    expect(findOneSpy).toHaveBeenCalledWith({
      'externalAccounts.vk.id': { $in: [1234567890, '1234567890'] },
    });
    expect(user?.get('externalAccounts.vk.id')).toBe(1234567890);
  });

  it('возвращает null, если пользователь не найден', async () => {
    findOneSpy.mockResolvedValue(null);

    await expect(findUserByVkId(1234567890)).resolves.toBeNull();
  });
});
