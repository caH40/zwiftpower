import { Types } from 'mongoose';
import { TeamModel } from '../Model/Team.js';

// types
import { TTeam } from '../types/model.interface.js';
import { TTeamForListDB, TTeamPublicDB } from '../types/mongodb-response.types.js';
import { TTeamAppearance } from '../types/team.types.js';
import { User } from '../Model/User.js';
import { TeamMemberModel } from '../Model/TeamMember.js';

export class TeamRepository {
  constructor() {}

  /**
   * Данные команды.
   */
  async getById(teamId: string): Promise<TTeam | null> {
    return TeamModel.findById(teamId).lean();
  }

  /**
   * данные по appearance у всех команд.
   */
  async getTeamsAppearance(): Promise<{ urlSlug: string; appearance?: TTeamAppearance }[]> {
    return await TeamModel.find({}, { _id: 0, urlSlug: 1, appearance: 1 }).lean();
  }

  /**
   * Возвращает команду по slug.
   */
  async getByUrlSlug(
    urlSlug: string,
    paramsProjection?: Partial<Record<keyof TTeam, 0 | 1>>
  ): Promise<TTeam | null> {
    return this.getByUrlSlugAndProjection(urlSlug, paramsProjection);
  }
  /**
   * Возвращает имя команды по slug.
   */
  async getName(urlSlug: string): Promise<{ name: string } | null> {
    return this.getByUrlSlugAndProjection(urlSlug, { name: 1 });
  }
  /**
   * Возвращает данные команды для клиента по slug.
   */
  async getForClient(urlSlug: string): Promise<TTeamPublicDB | null> {
    return this.getByUrlSlugAndProjection(urlSlug, {
      _id: 1,
      creator: 0,
      pendingRiders: 0,
      bannedRiders: 0,
      createdAt: 0,
      updatedAt: 0,
    });
  }
  /**
   * Возвращает данные команд для клиента.
   * У команд, созданных до появления поля status, оно отсутствует, поэтому для активных
   * используется условие $ne: 'closed'.
   *
   * @param {'active' | 'closed'} [status] - Состояние команд: активные или расформированные.
   */
  async getAllForClient(status: 'active' | 'closed' = 'active'): Promise<TTeamForListDB[]> {
    const filter = status === 'active' ? { status: { $ne: 'closed' } } : { status: 'closed' };

    return TeamModel.find(
      filter,
      {
        _id: 1,
        name: 1,
        shortName: 1,
        urlSlug: 1,
        logoFileInfo: 1,
        posterFileInfo: 1,
        description: 1,
      }
    ).lean<TTeamForListDB[]>();
  }

  /**
   * Количество участников по командам: Map, где ключ — _id команды (строка).
   */
  async getMembersCount(): Promise<Map<string, number>> {
    const counts = await TeamMemberModel.aggregate<{
      _id: Types.ObjectId;
      totalMembers: number;
    }>([{ $group: { _id: '$team', totalMembers: { $sum: 1 } } }]);

    return new Map(counts.map(({ _id, totalMembers }) => [String(_id), totalMembers]));
  }

  /**
   * Возвращает список пользователей, подавших заявки на вступление в команду.
   */
  async getPendingRidersList(teamCreatorId: string) {
    return TeamModel.findOne(
      { creator: teamCreatorId },
      { _id: false, 'pendingRiders.user': true }
    ).lean<{ pendingRiders: { user: Types.ObjectId }[] }>();
  }

  /**
   * Удаление заявки от кандидата из массива заявок команды.
   */
  removePendingUser = async (teamCreatorId: string, teamMemberId: string): Promise<void> => {
    await TeamModel.findOneAndUpdate(
      { creator: teamCreatorId },
      { $pull: { pendingRiders: { user: teamMemberId } } }
    ).lean();
  };

  /**
   * Возвращает пользователей, подавших заявки на вступление в команду.
   */
  async getPendingRiders(teamCreatorId: string) {
    return TeamModel.findOne(
      { creator: teamCreatorId },
      { _id: false, pendingRiders: true, name: true }
    )
      .populate({ path: 'pendingRiders.user', select: ['zwiftId'] })
      .lean<
        Pick<TTeam, 'name'> & {
          pendingRiders: {
            user: { zwiftId?: number; _id: Types.ObjectId } | null;
            requestedAt: Date;
          }[];
        }
      >();
  }

  /**
   * Возвращает команду по slug.
   * Если указана проекция, возвращает только выбранные поля.
   */
  private async getByUrlSlugAndProjection<K extends keyof TTeam>(
    urlSlug: string,
    paramsProjection?: Partial<Record<K, 1 | 0>>
  ) {
    const projection = paramsProjection ? { _id: 0, ...paramsProjection } : undefined;

    return TeamModel.findOne({ urlSlug }, projection).lean();
  }

  /**
   * Получение _id команд по массиву urlSlug.
   *
   * @param urlSlugs Массив строковых идентификаторов команд (urlSlug)
   * @returns Промис с массивом объектов, содержащих только поле _id команд
   */
  async getIdsByUrlSlugs(
    urlSlugs: string[]
  ): Promise<{ _id: Types.ObjectId; urlSlug: string }[]> {
    return TeamModel.find({ urlSlug: { $in: urlSlugs } }, { _id: 1, urlSlug: 1 }).lean();
  }

  /**
   * Получение команды по участнику по его zwiftId.
   */
  async getByTeamMemberZwiftId(zwiftId: number): Promise<TTeam | null> {
    const user = await User.findOne({ zwiftId }).lean();

    if (!user) {
      return null;
    }

    const teamMember = await TeamMemberModel.findOne({ user: user._id });

    if (!teamMember) {
      return null;
    }

    return TeamModel.findById(teamMember.team).lean();
  }
}
