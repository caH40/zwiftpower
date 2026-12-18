import slugify from 'slugify';

import { Organizer } from '../../Model/Organizer.js';

// types
import { TOrganizer } from '../../types/model.interface.js';
import { handleAndLogError } from '../../errors/error.js';

/**
 * Сервис получения всех Организаторов заезда
 */
export const getOrganizersService = async (): Promise<TOrganizer[]> => {
  const organizersDB = await Organizer.find().populate('creator').lean();

  // Проверка на случай возможного удаления User из БД, который создавал Организатора.
  if (organizersDB.length) {
    for (const organizer of organizersDB) {
      if (!organizer.creator) {
        handleAndLogError(
          new Error(
            `Не найден создатель (User) Организатора: "${organizer.name}" в БД!. Модуль getOrganizersService`
          )
        );
      }
    }
  }

  return organizersDB as unknown as TOrganizer[];
};

/**
 * Максимальная длина короткого названия Организатора (аббревиатуры).
 * Ограничение применяется только к принимаемым данным: у существующих организаторов
 * в БД могут быть более длинные названия, их не трогаем.
 */
export const SHORT_NAME_MAX_LENGTH = 6;

/**
 * Сервис добавления нового Организатора заезда
 */
export const postOrganizersService = async (
  name: string,
  shortName: string,
  creatorId: string
): Promise<{ message: string; organizerId: string; name: string }> => {
  // Проверка длины короткого названия (используется в таблицах сайта).
  if (shortName.trim().length > SHORT_NAME_MAX_LENGTH) {
    throw new Error(
      `Короткое название должно быть не длиннее ${SHORT_NAME_MAX_LENGTH} знаков, получено "${shortName}" (${shortName.trim().length} знаков)!`
    );
  }

  // Создание уникального названия для url.
  const urlSlug = slugify(name, { lower: true, strict: true });

  // Проверка на дубли.
  const [organizerCheckName, organizerCheckShortName, organizerCheckUrlSlug] =
    await Promise.all([
      Organizer.findOne({ name: name.toLowerCase() }).lean(),
      Organizer.findOne({ shortName }).collation({ locale: 'en', strength: 2 }).lean(),
      Organizer.findOne({ urlSlug }).lean(),
    ]);

  if (organizerCheckName) {
    throw new Error(`Название: "${name}" уже используется у другого организатора!`);
  }

  if (organizerCheckShortName) {
    throw new Error(
      `Короткое название: "${shortName}" уже используется у другого организатора!`
    );
  }

  if (organizerCheckUrlSlug) {
    throw new Error(
      `Произошла ошибка при генерации urlSlug, сформированная строка уже используется у другого организатора с названием: "${organizerCheckUrlSlug.name}". Попробуйте изменить название для создаваемого Организатора!`
    );
  }

  const response = await Organizer.create({
    name,
    shortName,
    creator: creatorId,
    urlSlug,
  });

  return {
    message: `Организатор ${response.name} добавлен в БД сайта`,
    organizerId: String(response._id),
    name: response.name,
  };
};

/**
 * Сервис удаления Организатора заездов.
 */
export const deleteOrganizersService = async (
  organizerId: string
): Promise<{ message: string; organizerId: string; name: string }> => {
  const organizerDB = await Organizer.findOneAndDelete({ _id: organizerId }).lean<TOrganizer>();

  if (!organizerDB) {
    throw new Error(`Организатор ${organizerDB} не найден в БД`);
  }

  return {
    message: `Организатор ${organizerDB.name} удалён из БД сайта`,
    organizerId: String(organizerDB._id),
    name: organizerDB.name,
  };
};
