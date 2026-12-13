import { ObjectId } from 'mongoose';
import { Rider } from '../../Model/Rider.js';
import { User } from '../../Model/User.js';
import { UserSchema } from '../../types/model.interface.js';
import { TResponseService } from '../../types/http.interface.js';
import { getCurrentDocsOnPage } from '../../utils/pagination.js';

/**
 * Сервис получения зарегистрированных Users на сайте zwiftpower.ru.
 * Без docsOnPage возвращаются все пользователи (для выпадающих списков на других страницах),
 * с docsOnPage — только запрошенная страница (таблица /admin/users).
 */
export const getUsersService = async ({
  page = 1,
  docsOnPage,
}: {
  page?: number;
  docsOnPage?: number;
} = {}) => {
  const usersDB: Omit<UserSchema, 'password'>[] = await User.find(
    {},
    { password: false, __v: false }
  )
    .sort({ _id: 1 })
    .lean();

  const zwiftIds = usersDB.map((user) => user.zwiftId);

  const ridersDB = await Rider.find(
    { zwiftId: zwiftIds },
    { _id: false, zwiftId: true, imageSrc: true, firstName: true, lastName: true }
  ).lean<{ zwiftId: number; firstName: string; lastName: string; imageSrc: string | null }[]>();

  const ridersMap = new Map(ridersDB.map((rider) => [rider.zwiftId, rider]));

  const users = usersDB.map((user) => {
    // Не все зарегистрированные райдеры добавили zwiftId
    // и следовательно не у всех есть { imageSrc, firstName, lastName }
    const empty = { imageSrc: null, firstName: null, lastName: null };
    const { imageSrc, firstName, lastName } = ridersMap.get(user.zwiftId) || empty;

    const _id = String(user._id);

    return { ...user, imageSrc, firstName, lastName, _id };
  });

  // Пагинация не запрошена — отдаются все пользователи.
  if (!docsOnPage) {
    return { users, page: 1, quantityPages: 1 };
  }

  const { currentDocs, currentPage, quantityPages } = getCurrentDocsOnPage(
    users,
    Number(page),
    Number(docsOnPage)
  );

  return { users: currentDocs, page: currentPage, quantityPages };
};

/**
 * Сервис получения всех зарегистрированных Users на сайте zwiftpower.ru по запросу модератора.
 */
export async function getUsersForModeratorService(): Promise<
  TResponseService<
    {
      username: string;
      zwiftId: number;
      _id: string;
    }[]
  >
> {
  const usersDB = await User.find({}, { username: true, zwiftId: true }).lean<
    {
      username: string;
      zwiftId: number;
      _id: ObjectId;
    }[]
  >();

  const usersAfterDto = usersDB.map((user) => ({ ...user, _id: String(user._id) }));

  return { data: usersAfterDto, message: '' };
}
