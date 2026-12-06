import { getAllServiceMessageForUserDto } from '../../dto/service-message.js';
import { handleAndLogError } from '../../errors/error.js';
import { ServiceMessageModel } from '../../Model/ServiceMessage.js';

// types
import { TGetAllServiceMessagesForUserDto } from '../../types/dto.interface.js';
import { TServiceMessage } from '../../types/model.interface.js';
import { TCreateMethodServiceMessageParams } from '../../types/service-message.types.js';
import { wsConnections } from '../../zp-server.js';
import { ServiceMessageDispatcher } from '../websocket/ServiceMessageDispatcher.js';

/**
 * Класс сервисные сообщения на сайте.
 */
export class ServiceMessage {
  /**
   * Все сообщения для пользователя.

   * Возвращает массив объектов с тексом сообщения и возможной ссылкой на сущность источника сообщения.
   */
  async getAll(
    userId: string
  ): Promise<{ data: TGetAllServiceMessagesForUserDto[]; message: string }> {
    const projection = { initiatorUser: false, recipientUser: false };

    // Все непрочитанные сообщения и 20 последних сообщений (без дублей).
    const [unreadDB, latestDB] = await Promise.all([
      ServiceMessageModel.find({ recipientUser: userId, isRead: false }, projection)
        .sort({ createdAt: -1 })
        .lean<Omit<TServiceMessage, 'recipientUser' | 'initiatorUser'>[]>(),
      ServiceMessageModel.find({ recipientUser: userId }, projection)
        .sort({ createdAt: -1 })
        .limit(20)
        .lean<Omit<TServiceMessage, 'recipientUser' | 'initiatorUser'>[]>(),
    ]);

    const messagesMap = new Map<string, Omit<TServiceMessage, 'recipientUser' | 'initiatorUser'>>();

    for (const message of [...unreadDB, ...latestDB]) {
      messagesMap.set(String(message._id), message);
    }

    const messagesDB = [...messagesMap.values()].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );

    const messagesAfterDto = messagesDB.map((m) => getAllServiceMessageForUserDto(m));

    return { data: messagesAfterDto, message: 'Сервисные сообщения' };
  }

  /**
   * Создание сервисного сообщения.
   * Формируется после успешных/неуспешных выполнений сервисов для которых необходимо
   * формировать сервисные сообщения для информирования пользователей.
   */
  async create(params: TCreateMethodServiceMessageParams): Promise<void> {
    try {
      await ServiceMessageModel.create(params);
    } catch (error) {
      handleAndLogError(error);
    }
  }

  /**
   * Массовое создание сервисных сообщений.
   */
  async createMany(messages: TCreateMethodServiceMessageParams[]): Promise<void> {
    try {
      if (!messages.length) return;

      await ServiceMessageModel.insertMany(messages.map((m) => m));
    } catch (error) {
      handleAndLogError(error);
    }
  }

  /**
   * Отмечает как прочитанные сообщения.
   *
   * @param {string[]} messagesIds - Массив id сообщений.
   */
  async markMessagesAsRead(messagesIds: string[]): Promise<{ data: null; message: string }> {
    const messagesDB = await ServiceMessageModel.find(
      { _id: { $in: messagesIds } },
      { recipientUser: true, text: true }
    ).lean<Pick<TServiceMessage, 'recipientUser' | 'text'>[]>();

    if (!messagesDB.length) {
      throw new Error(`Не найдены сервисные сообщения с _id: ${messagesIds.join(', ')}`);
    }

    await ServiceMessageModel.updateMany(
      { _id: { $in: messagesIds } },
      { $set: { isRead: true } }
    );

    // Отправка обновленных данных сервисных сообщений пользователям.
    const dispatcher = new ServiceMessageDispatcher(wsConnections);
    const recipientUserIds = [...new Set(messagesDB.map((m) => m.recipientUser.toString()))];

    await Promise.all(
      recipientUserIds.map((recipientUserId) => dispatcher.notifyUser(recipientUserId))
    );

    return {
      data: null,
      message: `Отмечено прочитанными сообщений: ${messagesDB.length}`,
    };
  }
}
