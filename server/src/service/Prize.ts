import { Types } from 'mongoose';

import { NSeriesModel } from '../Model/NSeries.js';
import { ZwiftEvent } from '../Model/ZwiftEvent.js';
import { parsePrizeSourceLink } from '../utils/prize.js';
import { createUrlsToFileCloud } from '../utils/url.js';

// types
import { TPrizeSource } from '../types/prize.types.js';
import { TFileMetadataForCloud } from '../types/model.interface.js';

type TEventForSource = {
  _id: Types.ObjectId;
  id: number;
  name: string | null;
  imageUrl: string | null;
  seriesId: Types.ObjectId | null;
};

type TSeriesForSource = {
  _id: Types.ObjectId;
  name: string;
  urlSlug: string;
  posterFileInfo?: TFileMetadataForCloud;
  stages: { event: Types.ObjectId; order: number; label?: string }[];
};

/**
 * Сервис розыгрышей призов.
 */
export class PrizeService {
  /**
   * Разбирает ссылку на источник розыгрыша и собирает данные источника:
   * заезд, этап серии или генеральную классификацию.
   *
   * @param link - Ссылка на страницу протокола.
   * @returns Данные источника для заполнения формы.
   * @throws Ошибку, если ссылка не распознана или сущность не найдена.
   */
  public parseSource = async (link: string): Promise<TPrizeSource> => {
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
   * Источник — заезд (серые результаты по eventId).
   */
  private getEventSource = async (eventId: number): Promise<TPrizeSource> => {
    const event = await ZwiftEvent.findOne({ id: eventId })
      .select({ id: true, name: true, imageUrl: true, seriesId: true })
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
    };
  };

  /**
   * Источник — протокол этапа серии.
   */
  private getStageSource = async (
    seriesUrlSlug: string,
    stageOrder: number
  ): Promise<TPrizeSource> => {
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
        .select({ id: true, name: true, imageUrl: true })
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
    };
  };

  /**
   * Источник — генеральная классификация серии/тура.
   */
  private getGeneralClassificationSource = async (
    seriesUrlSlug: string
  ): Promise<TPrizeSource> => {
    const series = await NSeriesModel.findOne({ urlSlug: seriesUrlSlug })
      .select({ name: true, urlSlug: true, posterFileInfo: true })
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
    };
  };
}
