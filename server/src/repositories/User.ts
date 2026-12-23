import { Types } from 'mongoose';
import { User } from '../Model/User.js';

// type
import { TNotifications, UserSchema } from '../types/model.interface.js';

export class UserRepository {
  remove = async (userId: string): Promise<void> => {
    await User.findByIdAndDelete(userId);
  };

  // Проверка существования одного пользователя
  exists = async (userId: string): Promise<boolean> => {
    const result = await User.exists({ _id: userId });
    return result !== null;
  };
  // Проверка существования одного пользователя
  getZwiftId = async (
    userId: string
  ): Promise<{ _id: Types.ObjectId; zwiftId: number } | null> => {
    return User.findOne({ _id: userId }, { zwiftId: 1 }).lean();
  };

  /**
   * Данные пользователя.
   */
  get = async (userId: string): Promise<UserSchema | null> => {
    return User.findOne({ _id: userId }).lean();
  };

  /** Email и настройки email-рассылок пользователя. */
  getNotificationSettings = async (
    userId: string
  ): Promise<{
    _id: Types.ObjectId;
    email: string;
    notifications?: Partial<TNotifications> | null;
  } | null> => {
    return User.findOne(
      { _id: userId },
      { email: 1, notifications: 1 }
    ).lean<{
      _id: Types.ObjectId;
      email: string;
      notifications?: Partial<TNotifications> | null;
    }>();
  };

  /** Обновление настроек email-рассылок пользователя. */
  updateNotifications = async (
    userId: string,
    notifications: TNotifications
  ): Promise<{ notifications?: Partial<TNotifications> | null } | null> => {
    return User.findOneAndUpdate(
      { _id: userId },
      { $set: { notifications } },
      { new: true, projection: { notifications: 1 } }
    ).lean<{ notifications?: Partial<TNotifications> | null }>();
  };
}
