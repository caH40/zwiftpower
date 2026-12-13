import { FilterQuery } from 'mongoose';
import mongoose, { Types } from 'mongoose';
import slugify from 'slugify';

import { TeamModel } from '../Model/Team.js';
import { Rider } from '../Model/Rider.js';
import { StageResultModel } from '../Model/StageResult.js';
import { ZwiftResult } from '../Model/ZwiftResult.js';
import { SeriesClassificationModel } from '../Model/SeriesClassification.js';
import { TeamMemberService } from './TeamMember.js';
import { ImagesService } from './Images.js';
import {
  bannedRiderDto,
  pendingRiderDto,
  teamForListDto,
  teamPublicDto,
} from '../dto/teams.js';
import { TeamMemberModel } from '../Model/TeamMember.js';
import { User } from '../Model/User.js';
import { TeamServiceMessage } from './ServiceMessage/TeamServiceMessage.js';
import { ServiceMessage } from './ServiceMessage/ServiceMessage.js';
import { SystemServiceMessage } from './ServiceMessage/SystemServiceMessage.js';
import { handleRiderResults } from './race/rider/results.js';
import { TeamRepository } from '../repositories/Team.js';
import { EventResultRepository } from '../repositories/EventResult.js';

// types
import { TCreateTeamParams } from '../types/team.types.js';
import { RiderProfileSchema, TTeam } from '../types/model.interface.js';
import { TBannedRiderDto, TPendingRiderDto, TTeamForListDto } from '../types/dto.interface.js';
import { entityForFileSuffix, UserResult } from '../types/types.interface.js';
import { TResponseService } from '../types/http.interface.js';
import { UserRepository } from '../repositories/User.js';
import { handleAndLogError } from '../errors/error.js';

export class TeamService {
  private imagesService: ImagesService;
  entityName: entityForFileSuffix;
  teamRepository: TeamRepository;
  resultRepository: EventResultRepository;
  userRepository: UserRepository;

  constructor() {
    this.imagesService = new ImagesService();
    this.teamRepository = new TeamRepository();
    this.resultRepository = new EventResultRepository();
    this.userRepository = new UserRepository();
    this.entityName = 'team';
  }

  /**
   * Получение данных команды с teamId.
   */
  async get(urlSlug: string): Promise<unknown> {
    const teamDB = await this.teamRepository.getForClient(urlSlug);

    if (!teamDB) {
      throw new Error(`Не найдена запрашиваемая команда с urlSlug: "${urlSlug}"!`);
    }

    return { data: teamPublicDto(teamDB) };
  }

  /**
   * Получение всех команд.
   */
  async getAll(): Promise<{ data: TTeamForListDto[]; message: string }> {
    const teamsDB = await this.teamRepository.getAllForClient();

    // Количество участников по командам для таблицы на странице /teams.
    const membersCount = await this.teamRepository.getMembersCount();

    const teams = teamsDB.map((team) =>
      teamForListDto(team, membersCount.get(String(team._id)) ?? 0)
    );

    return { data: teams, message: 'Список команд' };
  }

  /**
   * Получение списка расформированных команд.
   */
  async getClosed(): Promise<{ data: TTeamForListDto[]; message: string }> {
    const teamsDB = await this.teamRepository.getAllForClient('closed');

    const teams = teamsDB.map((team) => teamForListDto(team));

    return { data: teams, message: 'Список расформированных команд' };
  }

  /**
   * Создание команды.
   */
  async create({
    team,
    logoFile,
    posterFile,
  }: {
    team: TCreateTeamParams;
    logoFile?: Express.Multer.File;
    posterFile?: Express.Multer.File;
  }): Promise<TResponseService<{ urlSlug: string }>> {
    await this.assertTeamFieldUnique('name', team.name);
    await this.assertTeamFieldUnique('shortName', team.shortName);

    const alreadyHasTeam = await this.alreadyHasTeam(team.creator);

    if (alreadyHasTeam) {
      throw new Error(
        `Вы уже состоите в команде. Создать новую команду можно только если вы не участник другой команды.`
      );
    }
    const hasPendingRequest = await this.hasPendingRequest(team.creator);

    if (hasPendingRequest) {
      throw new Error(
        `Вы сделали запрос на присоединение к другой команде. Создать новую команду можно только если вы не участник другой команды.`
      );
    }

    const hasLinkedZwiftId = await this.hasLinkedZwiftId(team.creator);

    if (!hasLinkedZwiftId) {
      throw new Error(
        'Для создания команды, первоначально необходимо привязать ZwiftId к вашему аккаунту в Личном кабинете!'
      );
    }

    const urlSlug = this.createUrlSlug(team.name);

    // Создание название файла для изображения и сохранение файла в объектом хранилище Облака.
    const { logoFileInfo, posterFileInfo } = await this.imagesService.save({
      name: team.name,
      shortName: team.shortName,
      logoFile,
      posterFile,
      entity: this.entityName,
    });

    const createdTeam = await TeamModel.create({
      ...team,
      logoFileInfo,
      posterFileInfo,
      urlSlug,
    });

    await this.addFounderToTeam(team.creator, createdTeam._id.toString());

    // Создание сервисного сообщения.
    const systemServiceMessage = new SystemServiceMessage(new ServiceMessage());
    await systemServiceMessage.newTeamCreated({
      creatorId: createdTeam.creator.toString(),
      teamId: createdTeam._id.toString(),
    });

    // Создание сервисного сообщения.
    await systemServiceMessage.youWereCreatedNewTeam({
      creatorId: createdTeam.creator.toString(),
      teamId: createdTeam._id.toString(),
    });

    return { data: { urlSlug }, message: 'Команда успешно создана.' };
  }

  /**
   * Обработчик заявки на вступление.
   */
  async handleJoinRequest({
    candidateId,
    urlSlug,
  }: {
    candidateId: string;
    urlSlug: string;
  }): Promise<{ message: string }> {
    // Находим команду.
    const teamDB = await TeamModel.findOne({ urlSlug });

    if (!teamDB) {
      throw new Error(`Не найдена команда с urlSlug: "${urlSlug}"`);
    }

    if (teamDB.status === 'closed') {
      throw new Error('Команда расформирована, вступление в неё невозможно.');
    }

    // Проверяем, не забанен ли участник в данном клубе.
    const isBannedCandidate = teamDB.bannedRiders.some((rider) =>
      rider.user.equals(candidateId)
    );
    if (isBannedCandidate) {
      throw new Error('К сожалению, вы не можете присоединиться к этой команде.');
    }

    // Проверяем, есть ли уже заявка или участник.
    const alreadyPending = teamDB.pendingRiders.some((rider) => rider.user.equals(candidateId));
    if (alreadyPending) {
      throw new Error('Заявка уже отправлена и ожидает подтверждения.');
    }

    const alreadyMember = await TeamMemberModel.exists({ user: candidateId });
    if (alreadyMember) {
      throw new Error(
        'Вы уже состоите в другой команде. Допускается быть только в одной команде.'
      );
    }

    const hasLinkedZwiftId = await this.hasLinkedZwiftId(candidateId);

    if (!hasLinkedZwiftId) {
      throw new Error(
        'Для вступления в команду необходимо привязать ZwiftId к вашему аккаунту в Личном кабинете!'
      );
    }

    // Добавляем заявку.
    teamDB.pendingRiders.push({
      user: new mongoose.Types.ObjectId(candidateId),
      requestedAt: new Date(),
    });
    await teamDB.save();

    // Создание сервисного сообщения о заявки.
    const teamServiceMessage = new TeamServiceMessage(new ServiceMessage());
    await teamServiceMessage.joinRequest({ candidateId, teamId: teamDB._id.toString() });

    return {
      message: 'Ваша заявка на вступление отправлена. Ожидайте подтверждения капитана команды.',
    };
  }

  /**
   * Получение всех результатов заездов участников команды.
   */
  async getTeamRiderResults({
    urlSlug,
    page = 1,
    docsOnPage = 20,
  }: {
    urlSlug: string;
    page?: number;
    docsOnPage?: number;
  }): Promise<{ data: { results: UserResult[]; quantityPages: number }; message: string }> {
    const team = await this.teamRepository.getName(urlSlug);

    if (!team) {
      throw new Error(`Не найдена команда с urlSlug:'${urlSlug}'`);
    }

    const resultsDB = await this.resultRepository.getTeamRiderResults(urlSlug);

    const results = await handleRiderResults(resultsDB);

    results.sort((a, b) => (b.eventStart || 0) - (a.eventStart || 0));

    // пагинация
    const quantityPages = Math.ceil(results.length / docsOnPage);
    const sliceStart = page * docsOnPage - docsOnPage;
    const sliceEnd = docsOnPage * page;
    const resultsSliced = results.slice(sliceStart, sliceEnd);

    return {
      data: { results: resultsSliced, quantityPages },
      message: `Результаты заездов участников команды ${team.name}`,
    };
  }

  /**
   * Получение списка пользователей, которые подали заявку на вступление в команду.
   */
  async getPendingRiders(
    teamCreatorId: string
  ): Promise<{ data: TPendingRiderDto[]; message: string }> {
    // Очистка зависших пользователей, которые были удалены с сайта.
    await this.cleanPendingUsers(teamCreatorId);

    const teamDB = await this.teamRepository.getPendingRiders(teamCreatorId);

    if (!teamDB) {
      throw new Error(`Не найдена команда созданная пользователем с _id: "${teamCreatorId}"`);
    }

    // Фильтрация от райдеров у которых оказался {user:null}
    const pendingRiders = teamDB.pendingRiders.filter(
      (
        r
      ): r is {
        user: {
          zwiftId?: number;
          _id: Types.ObjectId;
        };
        requestedAt: Date;
      } => Boolean(r.user)
    );

    const zwiftIds = pendingRiders
      .map(({ user }) => user.zwiftId)
      .filter((item): item is number => !!item);

    // Данные райдеров.
    const ridersDB = await Rider.find({ zwiftId: { $in: zwiftIds } }).lean<
      (RiderProfileSchema & { _id: Types.ObjectId })[]
    >();

    // Добавление времени подачи заявки каждым райдером.
    const riders = ridersDB.reduce<
      (RiderProfileSchema & {
        _id: Types.ObjectId;
        userId: Types.ObjectId;
        requestedAt: Date;
      })[]
    >((acc, cur) => {
      const pendingRider = pendingRiders.find((p) => {
        return p.user.zwiftId === cur.zwiftId;
      });

      if (pendingRider) {
        acc.push({
          ...cur,
          requestedAt: pendingRider.requestedAt,
          userId: pendingRider.user._id,
        });
      }

      return acc;
    }, []);

    const pendingRiderAfterDto = riders.map((r) => pendingRiderDto(r));

    return {
      data: pendingRiderAfterDto,
      message: `Список райдеров, подавших заявки на вступление в команду "${teamDB.name}"`,
    };
  }

  async getBannedUsers(
    teamCreatorId: string
  ): Promise<{ data: TBannedRiderDto[]; message: string }> {
    const teamDB = await TeamModel.findOne(
      { creator: teamCreatorId },
      { _id: false, bannedRiders: true, name: true }
    )
      .populate({ path: 'bannedRiders.user', select: ['zwiftId'] })
      .lean<
        Pick<TTeam, 'name'> & {
          bannedRiders: {
            user: { zwiftId?: number; _id: Types.ObjectId };
            bannedAt: Date;
            reason?: string;
          }[];
        }
      >();

    if (!teamDB) {
      throw new Error(`Не найдена команда созданная пользователем с _id: "${teamCreatorId}"`);
    }

    const zwiftIds = teamDB.bannedRiders
      .map(({ user }) => user.zwiftId)
      .filter((item): item is number => !!item);

    // Данные райдеров.
    const ridersDB = await Rider.find({ zwiftId: { $in: zwiftIds } }).lean<
      (RiderProfileSchema & { _id: Types.ObjectId })[]
    >();

    // Добавление времени подачи заявки каждым райдером.
    const riders = ridersDB.reduce<
      (RiderProfileSchema & {
        _id: Types.ObjectId;
        userId: Types.ObjectId;
        bannedAt: Date;
        bannedReason?: string;
      })[]
    >((acc, cur) => {
      const bannedUser = teamDB.bannedRiders.find((p) => {
        return p.user.zwiftId === cur.zwiftId;
      });

      if (bannedUser) {
        acc.push({
          ...cur,
          bannedAt: bannedUser.bannedAt,
          bannedReason: bannedUser.reason,
          userId: bannedUser.user._id,
        });
      }

      return acc;
    }, []);

    const bannedRiderAfterDto = riders.map((r) => bannedRiderDto(r));

    return {
      data: bannedRiderAfterDto,
      message: 'Список заблокированных пользователей.',
    };
  }

  /**
   * Проверка привязал ли пользователь к своему аккаунту zwiftId.
   */
  private async hasLinkedZwiftId(userId: string): Promise<boolean> {
    const userDB = await User.findOne({ _id: userId }, { _id: false, zwiftId: true }).lean<{
      zwiftId?: number;
    }>();

    return !!userDB?.zwiftId;
  }

  /**
   * Обновление данных команды.
   */
  async put({
    team,
    logoFile,
    posterFile,
  }: {
    team: TCreateTeamParams & { _id?: string };
    logoFile?: Express.Multer.File;
    posterFile?: Express.Multer.File;
  }): Promise<unknown> {
    if (!team._id) {
      throw new Error('Не получен teamId');
    }

    const teamDB = await TeamModel.findOne({ _id: team._id, creator: team.creator });

    if (!teamDB) {
      throw new Error(
        `Не найден изменяемая команда с _id: "${team._id}" и создателем creator: "${team.creator}"`
      );
    }

    if (teamDB.status === 'closed') {
      throw new Error('Команда расформирована, изменение её настроек недоступно.');
    }

    await this.assertTeamFieldUnique('name', team.name, team._id);
    await this.assertTeamFieldUnique('shortName', team.shortName, team._id);

    // Изменение urlSlug команды. При создании команды urlSlug формируется из названия.
    const urlSlugOld = teamDB.urlSlug;
    const urlSlugNew = team.urlSlug ? this.createUrlSlug(team.urlSlug) : urlSlugOld;

    if (urlSlugNew !== urlSlugOld) {
      await this.assertTeamFieldUnique('urlSlug', urlSlugNew, team._id);
    }

    // Создание название файла для изображения и сохранение файла в объектом хранилище Облака.
    const { logoFileInfo, posterFileInfo } = await this.imagesService.save({
      name: team.name,
      shortName: team.shortName,
      baseNameLogoOld: teamDB.logoFileInfo?.baseName,
      baseNamePosterOld: teamDB.posterFileInfo?.baseName,
      logoFile,
      posterFile,
      entity: this.entityName,
    });

    // Итоговые данные для сохранения в БД.
    const updateFields = {
      name: team.name,
      shortName: team.shortName,
      mission: team.mission,
      description: team.description,
      website: team.website,
      telegram: team.telegram,
      zwiftClubId: team.zwiftClubId,
      appearance: team.appearance,
      ...(urlSlugNew !== urlSlugOld && { urlSlug: urlSlugNew }),
      ...(logoFileInfo && { logoFileInfo }),
      ...(posterFileInfo && { posterFileInfo }),
    };

    Object.assign(teamDB, updateFields);

    // Сохранение Серии в БД.
    await teamDB.save();

    // Обновление urlSlug команды в сохранённых результатах и генеральных классификациях.
    if (urlSlugNew !== urlSlugOld) {
      await this.updateUrlSlugInResults({ urlSlugOld, urlSlugNew });
    }

    return {
      data: { urlSlug: urlSlugNew },
      message: `Обновлены данные Команды "${team.name}"!`,
    };
  }

  /**
   * Расформирование (закрытие) команды её создателем. Все участники команды, включая создателя,
   * удаляются из состава. Данные и страницы команды при этом сохраняются.
   */
  async close({ userId }: { userId: string }): Promise<{ data: null; message: string }> {
    const teamDB = await TeamModel.findOne({ creator: userId });

    if (!teamDB) {
      throw new Error('Не найдена команда, создателем которой вы являетесь!');
    }

    if (teamDB.status === 'closed') {
      throw new Error(`Команда "${teamDB.name}" уже расформирована!`);
    }

    // Удаление всех участников команды, включая создателя.
    await TeamMemberModel.deleteMany({ team: teamDB._id });

    // Заявки на вступление в расформированную команду неактуальны.
    teamDB.pendingRiders = [];
    teamDB.status = 'closed';
    teamDB.closedAt = new Date();

    await teamDB.save();

    return { data: null, message: `Команда "${teamDB.name}" расформирована.` };
  }

  // /**
  //  * Удаление команды.
  //  */
  // async delete(): Promise<unknown> {}

  /**
   * Добавление создателя команды в команду.
   */
  private async addFounderToTeam(creatorId: string, teamId: string): Promise<void> {
    const teamMember = new TeamMemberService();

    await teamMember.create({ userId: creatorId, teamRole: 'Founder', teamId });
  }

  /**
   * Проверка уникальности Name или shortName.
   * Если передан exceptTeamId, то исключить команду с _id:exceptTeamId
   */
  private async assertTeamFieldUnique(
    field: 'name' | 'shortName' | 'urlSlug',
    value: string,
    exceptTeamId?: string
  ): Promise<void> {
    const query: FilterQuery<typeof TeamModel> = { [field]: value };

    if (exceptTeamId) {
      query._id = { $ne: exceptTeamId };
    }

    const exists = await TeamModel.exists(query).collation({ locale: 'en', strength: 2 });

    if (!exists) {
      return;
    }

    if (field === 'urlSlug') {
      throw new Error(`URL команды: "${value}" уже занят!`);
    }

    throw new Error(
      `Выбранное ${
        field === 'name' ? 'название' : 'короткое название'
      } команды: "${value}" уже существует!`
    );
  }

  /**
   * Проверка есть ли в списке на присоединение к какой либо команде.
   */
  private async hasPendingRequest(userId: string): Promise<boolean> {
    return Boolean(await TeamModel.findOne({ 'pendingRiders.user': userId }));
  }

  /**
   * Проверка что пользователь не является создателем или членом команды.
   */
  private async alreadyHasTeam(creatorId: string): Promise<boolean> {
    const team = Boolean(await TeamModel.exists({ creator: creatorId }));
    const teamMember = Boolean(await TeamMemberModel.exists({ user: creatorId }));

    return team || teamMember;
  }

  private createUrlSlug(name: string): string {
    return slugify(name, {
      lower: true,
      strict: true,
    });
  }

  /**
   * Обновление urlSlug команды в сохранённых результатах, профилях и генеральных классификациях.
   * В этих документах хранится копия данных команды для отображения.
   *
   * @param {Object} params - Параметры обновления.
   * @param {string} params.urlSlugOld - Прежний urlSlug команды.
   * @param {string} params.urlSlugNew - Новый urlSlug команды.
   */
  private async updateUrlSlugInResults({
    urlSlugOld,
    urlSlugNew,
  }: {
    urlSlugOld: string;
    urlSlugNew: string;
  }): Promise<void> {
    await Promise.all([
      StageResultModel.updateMany(
        { 'profileData.team.urlSlug': urlSlugOld },
        { $set: { 'profileData.team.urlSlug': urlSlugNew } }
      ),
      ZwiftResult.updateMany(
        { 'profileData.team.urlSlug': urlSlugOld },
        { $set: { 'profileData.team.urlSlug': urlSlugNew } }
      ),
      ZwiftResult.updateMany(
        { 'profileDataMain.team.urlSlug': urlSlugOld },
        { $set: { 'profileDataMain.team.urlSlug': urlSlugNew } }
      ),
      SeriesClassificationModel.updateMany(
        { 'stages.profileData.team.urlSlug': urlSlugOld },
        { $set: { 'stages.profileData.team.urlSlug': urlSlugNew } }
      ),
    ]);
  }

  /**
   * Очистка пользователей, подавших заявку на вступление в команду, у которых
   * отсутствует поле user (не успели подтвердить email при регистрации и аккаунт был удалён)
   * из массива pendingRiders команды.
   */
  private cleanPendingUsers = async (teamCreatorId: string): Promise<void> => {
    try {
      const allUsers = await this.teamRepository.getPendingRidersList(teamCreatorId);
      if (!allUsers) {
        return;
      }

      for (const elm of allUsers.pendingRiders) {
        const userId = elm.user.toString();
        const isExists = await this.userRepository.exists(userId);

        if (!isExists) {
          await this.teamRepository.removePendingUser(teamCreatorId, userId);
        }
      }
    } catch (error) {
      handleAndLogError(error);
    }
  };
}
