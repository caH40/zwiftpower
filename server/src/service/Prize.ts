import { Types } from 'mongoose';

import { NSeriesModel } from '../Model/NSeries.js';
import { Organizer } from '../Model/Organizer.js';
import { PrizeModel } from '../Model/Prize.js';
import { Rider } from '../Model/Rider.js';
import { ZwiftEvent } from '../Model/ZwiftEvent.js';
import { handleAndLogError } from '../errors/error.js';
import { PrizeNotificationsService } from './PrizeNotifications.js';
import { Randomizer } from '../utils/randomizer.js';
import { parsePrizeSourceLink } from '../utils/prize.js';
import { createUrlsToFileCloud } from '../utils/url.js';

// types
import {
  TPrize,
  TPrizeListItem,
  TPrizePublicListResult,
  TPrizeSource,
  TPrizeSourceDTO,
  TPrizeStartResult,
  TPrizeStartWinner,
  TPrizeWinnerProfile,
  TPrizeWinnerWithProfile,
} from '../types/prize.types.js';
import { TFileMetadataForCloud } from '../types/model.interface.js';

type TRiderForWinner = {
  zwiftId: number;
  firstName?: string | null;
  lastName?: string | null;
  imageSrc?: string | null;
  countryAlpha3?: string | null;
  male?: boolean | null;
  age?: number | null;
  competitionMetrics?: { category?: string | null } | null;
};

type TOrganizerForList = {
  _id: Types.ObjectId;
  name: string;
  urlSlug?: string | null;
  logoFileInfo?: TFileMetadataForCloud;
};

/**
 * Профиль райдера-победителя для отображения.
 */
const toWinnerProfile = (profileDB?: TRiderForWinner): TPrizeWinnerProfile | null => {
  if (!profileDB) {
    return null;
  }

  return {
    zwiftId: profileDB.zwiftId,
    firstName: profileDB.firstName ?? null,
    lastName: profileDB.lastName ?? null,
    imageSrc: profileDB.imageSrc ?? null,
    countryAlpha3: profileDB.countryAlpha3 ?? null,
    male: profileDB.male ?? null,
    age: profileDB.age ?? null,
    category: profileDB.competitionMetrics?.category ?? null,
  };
};

/**
 * Выборка профилей райдеров по списку zwiftId.
 */
const getRidersProfiles = async (zwiftIds: number[]): Promise<TRiderForWinner[]> => {
  if (!zwiftIds.length) {
    return [];
  }

  return await Rider.find({ zwiftId: { $in: zwiftIds } })
    .select({
      zwiftId: true,
      firstName: true,
      lastName: true,
      imageSrc: true,
      countryAlpha3: true,
      male: true,
      age: true,
      competitionMetrics: true,
    })
    .lean<TRiderForWinner[]>();
};

type TEventForSource = {
  _id: Types.ObjectId;
  id: number;
  name: string | null;
  imageUrl: string | null;
  eventStart: string | null;
  seriesId: Types.ObjectId | null;
};

type TSeriesForSource = {
  _id: Types.ObjectId;
  name: string;
  urlSlug: string;
  posterFileInfo?: TFileMetadataForCloud;
  dateStart?: Date;
  dateEnd?: Date;
  stages: { event: Types.ObjectId; order: number; label?: string }[];
};

type TEventForList = {
  _id: Types.ObjectId;
  name: string | null;
  imageUrl: string | null;
  eventStart: string | null;
};

type TSeriesForList = {
  _id: Types.ObjectId;
  name: string;
  urlSlug: string;
  posterFileInfo?: TFileMetadataForCloud;
  dateEnd?: Date;
};

/**
 * Сервис розыгрышей призов.
 */
export class PrizeService {
  private prizeNotificationsService: PrizeNotificationsService =
    new PrizeNotificationsService();
  private randomizer: Randomizer = new Randomizer();

  /**
   * Разбирает ссылку на источник розыгрыша и собирает данные источника:
   * заезд, этап серии или генеральную классификацию.
   *
   * @param link - Ссылка на страницу протокола.
   * @returns Данные источника для заполнения формы.
   * @throws Ошибку, если ссылка не распознана или сущность не найдена.
   */
  public parseSource = async (link: string): Promise<TPrizeSourceDTO> => {
    const parsed = parsePrizeSourceLink(link);

    if (!parsed) {
      throw new Error(
        'Ссылка не распознана. Ожидается ссылка на заезд (/race/results/:eventId), этап серии (/series/:urlSlug/results/stage/:order) или генеральную классификацию (/series/:urlSlug/results).'
      );
    }

    if (parsed.type === 'event') {
      if (!parsed.eventId) {
        throw new Error('В ссылке не найден eventId заезда');
      }

      return this.getEventSource(parsed.eventId);
    }

    if (!parsed.seriesUrlSlug) {
      throw new Error('В ссылке не найден urlSlug серии');
    }

    if (parsed.type === 'stage') {
      if (!parsed.stageOrder) {
        throw new Error('В ссылке не найден номер этапа');
      }

      return this.getStageSource(parsed.seriesUrlSlug, parsed.stageOrder);
    }

    return this.getGeneralClassificationSource(parsed.seriesUrlSlug);
  };

  /**
   * Создание розыгрыша приза.
   *
   * @param params - Данные для создания розыгрыша.
   * @returns Созданный розыгрыш.
   * @throws Ошибку, если ссылка не распознана, источник не принадлежит организатору или розыгрыш уже создан.
   */
  public create = async ({
    organizerId,
    userId,
    link,
    prizeName,
    prizeUrl,
    quantity,
    rules,
  }: {
    organizerId: Types.ObjectId;
    userId: string;
    link: string;
    prizeName: string;
    prizeUrl: string | null;
    quantity: number;
    rules: string | null;
  }): Promise<TPrize> => {
    const source = await this.parseSource(link);

    await this.checkSourceOwnership(source, organizerId);

    // Сквозная нумерация розыгрышей организатора: номер не переиспользуется после удаления.
    const lastPrize = await PrizeModel.findOne({ organizer: organizerId }, { number: true })
      .sort({ number: -1 })
      .lean<{ number: number }>();

    const number = (lastPrize?.number || 0) + 1;

    const createdPrize = await PrizeModel.create({
      prizeName,
      prizeUrl,
      quantity,
      rules,
      source,
      organizer: organizerId,
      createdBy: new Types.ObjectId(userId),
      status: 'pending',
      number,
      attempt: 0,
    });

    return createdPrize.toObject() as unknown as TPrize;
  };

  /**
   * Обновление розыгрыша приза (название приза, ссылка на приз, количество).
   * Источник участников не изменяется.
   *
   * @param params - Данные для обновления розыгрыша.
   * @returns Обновлённый розыгрыш.
   * @throws Ошибку, если розыгрыш не найден, принадлежит другому организатору или уже разыгран.
   */
  public update = async ({
    organizerId,
    prizeId,
    prizeName,
    prizeUrl,
    quantity,
    rules,
  }: {
    organizerId: Types.ObjectId;
    prizeId: string;
    prizeName?: string;
    prizeUrl?: string | null;
    quantity?: number;
    rules?: string | null;
  }): Promise<TPrize> => {
    const prizeDB = await PrizeModel.findOne({
      _id: prizeId,
      organizer: organizerId,
    }).lean<TPrize>();

    if (!prizeDB) {
      throw new Error(
        `Розыгрыш с _id: "${prizeId}" не найден или не принадлежит вашему организатору`
      );
    }

    if (prizeDB.status === 'finished') {
      throw new Error('Нельзя изменять завершённый розыгрыш');
    }

    const fields: Record<string, unknown> = {};

    if (prizeName !== undefined) {
      fields.prizeName = prizeName;
    }
    if (prizeUrl !== undefined) {
      fields.prizeUrl = prizeUrl;
    }
    if (quantity !== undefined) {
      fields.quantity = quantity;
    }
    if (rules !== undefined) {
      fields.rules = rules;
    }

    if (!Object.keys(fields).length) {
      throw new Error('Не переданы поля для изменения');
    }

    const updatedPrize = await PrizeModel.findOneAndUpdate(
      { _id: prizeId, organizer: organizerId },
      { $set: fields },
      { new: true }
    ).lean<TPrize>();

    if (!updatedPrize) {
      throw new Error(`Не удалось обновить розыгрыш с _id: "${prizeId}"`);
    }

    return updatedPrize;
  };

  /**
   * Удаление розыгрыша приза.
   *
   * @param params - Данные для удаления розыгрыша.
   * @returns Сообщение об удалении.
   * @throws Ошибку, если розыгрыш не найден, принадлежит другому организатору или уже разыгран.
   */
  public deletePrize = async ({
    organizerId,
    prizeId,
  }: {
    organizerId: Types.ObjectId;
    prizeId: string;
  }): Promise<{ message: string }> => {
    const prizeDB = await PrizeModel.findOne({
      _id: prizeId,
      organizer: organizerId,
    }).lean<TPrize>();

    if (!prizeDB) {
      throw new Error(
        `Розыгрыш с _id: "${prizeId}" не найден или не принадлежит вашему организатору`
      );
    }

    if (prizeDB.status === 'finished') {
      throw new Error('Нельзя удалить завершённый розыгрыш');
    }

    await PrizeModel.deleteOne({ _id: prizeId });

    return { message: `Розыгрыш приза "${prizeDB.prizeName}" удалён` };
  };

  /**
   * Список розыгрышей призов организатора с актуальными данными источников.
   *
   * @param params - Данные запроса.
   * @returns Список розыгрышей.
   */
  public getAll = async ({
    organizerId,
  }: {
    organizerId: Types.ObjectId;
  }): Promise<TPrizeListItem[]> => {
    const prizes = await PrizeModel.find({ organizer: organizerId })
      .sort({ createdAt: -1 })
      .lean<TPrize[]>();

    if (!prizes.length) {
      return [];
    }

    return this.enrichSources(prizes);
  };

  /**
   * Все розыгрыши призов от всех организаторов (публичные данные) с пагинацией.
   *
   * @param params - Параметры пагинации.
   * @returns Розыгрыши, номер страницы и количество страниц.
   */
  public getAllPublic = async ({
    page = 1,
    docsOnPage = 20,
  }: {
    page?: number;
    docsOnPage?: number;
  }): Promise<TPrizePublicListResult> => {
    const pageNumber = Math.max(1, Math.trunc(page));
    const docsPerPage = Math.max(1, Math.trunc(docsOnPage));

    const totalItems = await PrizeModel.countDocuments({});

    const prizesDB = await PrizeModel.find({})
      .sort({ createdAt: -1 })
      .skip((pageNumber - 1) * docsPerPage)
      .limit(docsPerPage)
      .lean<TPrize[]>();

    const prizes = prizesDB.length ? await this.enrichSources(prizesDB) : [];

    return {
      prizes,
      page: pageNumber,
      docsOnPage: docsPerPage,
      quantityPages: Math.ceil(totalItems / docsPerPage),
      totalItems,
    };
  };

  /**
   * Запуск розыгрыша приза (рандомайзер).
   *
   * @param params - Данные запуска.
   * @returns Победители с профилями, номер попытки и дата запуска.
   * @throws Ошибку, если розыгрыш не найден, участников меньше, чем призов, или не передан список участников.
   */
  public start = async ({
    organizerId,
    userId,
    prizeId,
    zwiftIds,
    winnersCount,
  }: {
    organizerId: Types.ObjectId;
    userId: string;
    prizeId: string;
    zwiftIds: number[];
    winnersCount: number;
  }): Promise<TPrizeStartResult> => {
    const prizeDB = await PrizeModel.findOne({
      _id: prizeId,
      organizer: organizerId,
    }).lean<TPrize>();

    if (!prizeDB) {
      throw new Error(
        `Розыгрыш с _id: "${prizeId}" не найден или не принадлежит вашему организатору`
      );
    }

    // Завершённый розыгрыш нельзя перезапускать: победители уже утверждены и уведомлены.
    if (prizeDB.status === 'finished') {
      throw new Error('Нельзя перезапустить завершённый розыгрыш');
    }

    // Дубли из переданного списка не участвуют в розыгрыше.
    const uniqueZwiftIds = [...new Set(zwiftIds)];

    if (uniqueZwiftIds.length < winnersCount) {
      throw new Error(
        `Участников (${uniqueZwiftIds.length}) меньше, чем разыгрываемых призов (${winnersCount})`
      );
    }

    const winnersIds = this.randomizer.selectRandomIds(uniqueZwiftIds, winnersCount);

    const profilesDB = await getRidersProfiles(winnersIds);

    const profilesMap = new Map(profilesDB.map((profile) => [profile.zwiftId, profile]));

    // Номер попытки увеличивается при каждом запуске розыгрыша у этого же приза.
    const attempt = (prizeDB.attempt || 0) + 1;
    const drawnAt = new Date();

    const winners: TPrizeStartWinner[] = winnersIds.map((zwiftId, index) => {
      const profileDB = profilesMap.get(zwiftId);
      const name =
        [profileDB?.firstName, profileDB?.lastName].filter(Boolean).join(' ') ||
        `ZwiftId ${zwiftId}`;

      return {
        place: index + 1,
        zwiftId,
        name,
        sourceRank: null,
        profile: toWinnerProfile(profileDB),
      };
    });

    await PrizeModel.updateOne(
      { _id: prizeId, organizer: organizerId },
      {
        $set: {
          winners: winners.map(({ place, zwiftId, name, sourceRank }) => ({
            place,
            zwiftId,
            name,
            sourceRank,
            notifiedAt: null,
          })),
          attempt,
          status: 'approval',
          drawnAt,
          drawnBy: new Types.ObjectId(userId),
          // Повторный запуск делает прежнее утверждение и рассылку неактуальными.
          approvedAt: null,
          approvedBy: null,
          notificationsSentAt: null,
        },
      }
    );

    return { prizeId, drawnAt, attempt, winners };
  };

  /**
   * Утверждение результатов розыгрыша: статус «на утверждении» → «розыгрыш завершён».
   *
   * @param params - Данные запроса.
   * @returns Обновлённый розыгрыш.
   * @throws Ошибку, если розыгрыш не найден или не находится на утверждении.
   */
  public approve = async ({
    organizerId,
    userId,
    prizeId,
  }: {
    organizerId: Types.ObjectId;
    userId: string;
    prizeId: string;
  }): Promise<TPrize> => {
    const prizeDB = await PrizeModel.findOne({
      _id: prizeId,
      organizer: organizerId,
    }).lean<TPrize>();

    if (!prizeDB) {
      throw new Error(
        `Розыгрыш с _id: "${prizeId}" не найден или не принадлежит вашему организатору`
      );
    }

    if (prizeDB.status !== 'approval') {
      throw new Error('Утвердить можно только розыгрыш, находящийся на утверждении');
    }

    const approvedPrize = await PrizeModel.findOneAndUpdate(
      { _id: prizeId, organizer: organizerId },
      {
        $set: {
          status: 'finished',
          approvedAt: new Date(),
          approvedBy: new Types.ObjectId(userId),
        },
      },
      { new: true }
    ).lean<TPrize>();

    if (!approvedPrize) {
      throw new Error(`Не удалось утвердить розыгрыш с _id: "${prizeId}"`);
    }

    // После утверждения отправляем оповещения победителям: сайт (websocket) и email.
    try {
      await this.prizeNotificationsService.sendWinners({ prizeId });
    } catch (error) {
      handleAndLogError(error);
    }

    return approvedPrize;
  };

  /**
   * Розыгрыши призов по заезду (публичные данные для страницы заезда и розыгрыша).
   *
   * @param params - Данные запроса.
   * @returns Список розыгрышей по заезду.
   */
  public getByEvent = async ({ eventId }: { eventId: number }): Promise<TPrizeListItem[]> => {
    const prizes = await PrizeModel.find({
      'source.type': 'event',
      'source.eventId': eventId,
    })
      .sort({ number: 1 })
      .lean<TPrize[]>();

    if (!prizes.length) {
      return [];
    }

    return this.enrichSources(prizes);
  };

  /**
   * Розыгрыши призов по этапу серии (публичные данные).
   *
   * @param params - Данные запроса.
   * @returns Список розыгрышей по этапу.
   */
  public getByStage = async ({
    urlSlug,
    stageOrder,
  }: {
    urlSlug: string;
    stageOrder: number;
  }): Promise<TPrizeListItem[]> => {
    const prizes = await PrizeModel.find({
      'source.type': 'stage',
      'source.seriesUrlSlug': urlSlug,
      'source.stageOrder': stageOrder,
    })
      .sort({ number: 1 })
      .lean<TPrize[]>();

    if (!prizes.length) {
      return [];
    }

    return this.enrichSources(prizes);
  };

  /**
   * Розыгрыши призов по генеральной классификации серии (публичные данные).
   *
   * @param params - Данные запроса.
   * @returns Список розыгрышей по генеральной классификации.
   */
  public getByGc = async ({ urlSlug }: { urlSlug: string }): Promise<TPrizeListItem[]> => {
    const prizes = await PrizeModel.find({
      'source.type': 'gc',
      'source.seriesUrlSlug': urlSlug,
    })
      .sort({ number: 1 })
      .lean<TPrize[]>();

    if (!prizes.length) {
      return [];
    }

    return this.enrichSources(prizes);
  };

  /**
   * Подстановка актуальных названий, изображений и дат событий из источников.
   * Если источник удалён из БД, остаётся сохранённая подпись.
   */
  private enrichSources = async (prizes: TPrize[]): Promise<TPrizeListItem[]> => {
    const eventIds = prizes
      .filter((prize) => prize.source.zwiftEventId)
      .map((prize) => prize.source.zwiftEventId as Types.ObjectId);

    const seriesIds = prizes
      .filter((prize) => prize.source.type !== 'event' && prize.source.seriesId)
      .map((prize) => prize.source.seriesId as Types.ObjectId);

    const events = eventIds.length
      ? await ZwiftEvent.find({ _id: { $in: eventIds } })
          .select({ name: true, imageUrl: true, eventStart: true })
          .lean<TEventForList[]>()
      : [];

    const seriesList = seriesIds.length
      ? await NSeriesModel.find({ _id: { $in: seriesIds } })
          .select({ name: true, urlSlug: true, posterFileInfo: true, dateEnd: true })
          .lean<TSeriesForList[]>()
      : [];

    const eventsMap = new Map(events.map((event) => [String(event._id), event]));
    const seriesMap = new Map(seriesList.map((series) => [String(series._id), series]));

    // Организаторы розыгрышей: название и страница для обращения за призом.
    const organizerIds = prizes.map((prize) => prize.organizer);
    const organizersDB = organizerIds.length
      ? await Organizer.find({ _id: { $in: organizerIds } })
          .select({ name: true, urlSlug: true, logoFileInfo: true })
          .lean<TOrganizerForList[]>()
      : [];

    const organizersMap = new Map(
      organizersDB.map((organizer) => [String(organizer._id), organizer])
    );

    // Профили победителей для отображения (один запрос на все розыгрыши).
    const winnersIds = prizes.flatMap((prize) =>
      (prize.winners || []).map((winner) => winner.zwiftId)
    );
    const winnersProfiles = await getRidersProfiles(winnersIds);
    const winnersProfilesMap = new Map(
      winnersProfiles.map((profile) => [profile.zwiftId, profile])
    );

    return prizes.map((prize) => {
      // Номер попытки наружу не отдаём: логика повторных розыгрышей — на будущее.
      const { attempt: _attempt, ...prizeRest } = prize;

      // Организатор, к которому обращаются за призом.
      const organizerDB = organizersMap.get(String(prize.organizer));
      const organizerInfo = {
        organizerName: organizerDB?.name || null,
        organizerUrl: organizerDB?.urlSlug ? `/organizers/${organizerDB.urlSlug}` : null,
        organizerLogoUrls: createUrlsToFileCloud(organizerDB?.logoFileInfo) || null,
      };

      const winners: TPrizeWinnerWithProfile[] = (prize.winners || []).map((winner) => ({
        ...winner,
        profile: toWinnerProfile(winnersProfilesMap.get(winner.zwiftId)),
      }));

      const event = prize.source.zwiftEventId
        ? eventsMap.get(String(prize.source.zwiftEventId))
        : undefined;

      if (prize.source.type === 'event') {
        if (!event) {
          return { ...prizeRest, ...organizerInfo, winners, sourceDate: null };
        }

        return {
          ...prizeRest,
          ...organizerInfo,
          winners,
          sourceDate: event.eventStart || null,
          source: {
            ...prize.source,
            name: event.name || prize.source.name,
            imageUrl: event.imageUrl || prize.source.imageUrl,
          },
        };
      }

      const series = prize.source.seriesId
        ? seriesMap.get(String(prize.source.seriesId))
        : undefined;

      if (!series) {
        return { ...prizeRest, ...organizerInfo, winners, sourceDate: null };
      }

      const posterUrls = createUrlsToFileCloud(series.posterFileInfo);
      const name =
        prize.source.type === 'stage'
          ? `${series.name} — этап ${prize.source.stageOrder}`
          : `${series.name} — генеральная классификация`;

      // Для этапа дата — дата заезда этапа, для генеральной классификации — дата окончания серии.
      let sourceDate: string | null = null;

      if (prize.source.type === 'stage') {
        sourceDate = event?.eventStart || null;
      } else if (series.dateEnd) {
        sourceDate = new Date(series.dateEnd).toISOString();
      }

      return {
        ...prizeRest,
        ...organizerInfo,
        winners,
        sourceDate,
        source: {
          ...prize.source,
          name,
          seriesName: series.name,
          imageUrl: posterUrls?.medium || posterUrls?.original || prize.source.imageUrl,
        },
      };
    });
  };

  /**
   * Проверка, что источник участников принадлежит организатору.
   */
  private checkSourceOwnership = async (
    source: TPrizeSource,
    organizerId: Types.ObjectId
  ): Promise<void> => {
    if (source.type === 'event') {
      const eventDB = await ZwiftEvent.exists({ id: source.eventId, organizerId });

      if (!eventDB) {
        throw new Error(
          `Заезд с eventId: "${source.eventId}" не найден у вашего организатора`
        );
      }

      return;
    }

    const seriesDB = await NSeriesModel.exists({
      urlSlug: source.seriesUrlSlug,
      organizer: organizerId,
    });

    if (!seriesDB) {
      throw new Error(`Серия "${source.seriesName}" не найдена у вашего организатора`);
    }
  };

  /**
   * Источник — заезд (серые результаты по eventId).
   */
  private getEventSource = async (eventId: number): Promise<TPrizeSourceDTO> => {
    const event = await ZwiftEvent.findOne({ id: eventId })
      .select({ id: true, name: true, imageUrl: true, eventStart: true, seriesId: true })
      .lean<TEventForSource>();

    if (!event) {
      throw new Error(`Не найден заезд с eventId: ${eventId}`);
    }

    const series = event.seriesId
      ? await NSeriesModel.findById(event.seriesId)
          .select({ name: true, urlSlug: true })
          .lean<TSeriesForSource>()
      : null;

    return {
      type: 'event',
      key: `event:${eventId}`,
      eventId,
      seriesUrlSlug: series?.urlSlug || null,
      stageOrder: null,
      zwiftEventId: event._id,
      seriesId: series?._id || null,
      name: event.name || `Заезд ${eventId}`,
      imageUrl: event.imageUrl || null,
      seriesName: series?.name || null,
      sourceDate: event.eventStart || null,
    };
  };

  /**
   * Источник — протокол этапа серии.
   */
  private getStageSource = async (
    seriesUrlSlug: string,
    stageOrder: number
  ): Promise<TPrizeSourceDTO> => {
    const series = await NSeriesModel.findOne({ urlSlug: seriesUrlSlug })
      .select({ name: true, urlSlug: true, posterFileInfo: true, stages: true })
      .lean<TSeriesForSource>();

    if (!series) {
      throw new Error(`Не найдена серия с urlSlug: ${seriesUrlSlug}`);
    }

    const stages = series.stages?.filter((elm) => elm.order === stageOrder) || [];

    if (!stages.length) {
      throw new Error(`Не найден этап ${stageOrder} в серии "${series.name}"`);
    }

    // Этапов с одинаковым номером может быть несколько (дубли в данных), а заезд этапа мог быть удалён,
    // поэтому берём первый этап, у которого заезд ещё существует в БД.
    let stage = null;
    let event: TEventForSource | null = null;

    for (const elm of stages) {
      const foundEvent = await ZwiftEvent.findById(elm.event)
        .select({ id: true, name: true, imageUrl: true, eventStart: true })
        .lean<TEventForSource>();

      if (foundEvent) {
        stage = elm;
        event = foundEvent;
        break;
      }
    }

    if (!stage || !event) {
      throw new Error(
        `Заезд этапа ${stageOrder} в серии "${series.name}" не найден в БД (возможно, удалён)`
      );
    }

    const posterUrls = createUrlsToFileCloud(series.posterFileInfo);

    return {
      type: 'stage',
      key: `stage:${series.urlSlug}:${stageOrder}`,
      eventId: event.id,
      seriesUrlSlug: series.urlSlug,
      stageOrder,
      zwiftEventId: event._id,
      seriesId: series._id,
      name: stage.label || `${series.name} — этап ${stageOrder}`,
      imageUrl: posterUrls?.medium || posterUrls?.original || event.imageUrl || null,
      seriesName: series.name,
      sourceDate: event.eventStart || null,
    };
  };

  /**
   * Источник — генеральная классификация серии/тура.
   */
  private getGeneralClassificationSource = async (
    seriesUrlSlug: string
  ): Promise<TPrizeSourceDTO> => {
    const series = await NSeriesModel.findOne({ urlSlug: seriesUrlSlug })
      .select({ name: true, urlSlug: true, posterFileInfo: true, dateEnd: true })
      .lean<TSeriesForSource>();

    if (!series) {
      throw new Error(`Не найдена серия с urlSlug: ${seriesUrlSlug}`);
    }

    const posterUrls = createUrlsToFileCloud(series.posterFileInfo);

    return {
      type: 'gc',
      key: `gc:${series.urlSlug}`,
      eventId: null,
      seriesUrlSlug: series.urlSlug,
      stageOrder: null,
      zwiftEventId: null,
      seriesId: series._id,
      name: `${series.name} — генеральная классификация`,
      imageUrl: posterUrls?.medium || posterUrls?.original || null,
      seriesName: series.name,
      sourceDate: series.dateEnd ? new Date(series.dateEnd).toISOString() : null,
    };
  };
}
