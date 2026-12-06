import { worlds } from '../../assets/zwift/lib/cjs/worlds.js';

import { handleAndLogError } from '../../errors/error.js';
import { SegmentRepository, TSegmentForSave } from '../../repositories/Segment.js';
import {
  getGameDictionary,
  getGameInfo,
  TSegmentDictionaryEntry,
} from './zwift-segments-api.js';

// types
import { TSegment } from '../../types/model.interface.js';
import {
  TSegmentBestParams,
  TSegmentCatalogItem,
  TSegmentsCatalog,
  TSegmentWorldGroup,
} from '../../types/segments.types.js';

// Время жизни справочника сегментов в БД: сегменты меняются редко (раз в сутки достаточно).
const CATALOG_TTL_MS = 24 * 60 * 60 * 1000;

/** Мир Zwift из локального справочника. */
type TWorldDB = {
  id: number;
  name: string;
  slug?: string | null;
  imageUrl?: string | null;
};

/**
 * Сервис справочника сегментов Zwift.
 * Данные хранятся в БД (коллекция Segment) и обновляются из API Zwift не чаще раза в сутки.
 * Если API Zwift недоступен, используется последняя сохранённая версия справочника.
 */
export class SegmentsCatalogService {
  private repository: SegmentRepository;

  constructor() {
    this.repository = new SegmentRepository();
  }

  /**
   * Все именованные сегменты, сгруппированные по мирам.
   *
   * @returns {Promise<TSegmentsCatalog>} Справочник сегментов по мирам.
   */
  async getByWorlds(): Promise<TSegmentsCatalog> {
    const segmentsDB = await this.getSegments();

    const worldsMap = new Map<number, TWorldDB>(
      (worlds as TWorldDB[]).map((world) => [world.id, world])
    );

    const groups = new Map<number, TSegmentCatalogItem[]>();

    for (const segment of segmentsDB) {
      if (!segment.name) {
        continue;
      }

      // Сегмент может встречаться в нескольких мирах Zwift.
      const worldIds = segment.worlds?.length ? segment.worlds : [0];

      for (const worldId of worldIds) {
        const group = groups.get(worldId) ?? [];

        if (group.every((item) => item.segmentId !== segment.id)) {
          group.push({
            segmentId: segment.id,
            name: segment.name,
            direction: segment.direction ?? null,
          });
        }

        groups.set(worldId, group);
      }
    }

    const result: TSegmentWorldGroup[] = [...groups.entries()]
      .map(([worldId, segments]) => {
        const world = worldsMap.get(worldId);

        return {
          worldId,
          worldName: world?.name ?? `Мир ${worldId}`,
          worldSlug: world?.slug ?? null,
          imageUrl: world?.imageUrl ?? null,
          segments: segments.sort((a, b) => a.name.localeCompare(b.name, 'en')),
        };
      })
      .sort((a, b) => a.worldId - b.worldId);

    return { worlds: result };
  }

  /**
   * Сегменты, встречающиеся на указанных маршрутах (для сохранения результатов заезда).
   *
   * @param {number[]} routeIds - Id маршрутов Zwift.
   * @returns {Promise<TSegment[]>} Сегменты маршрутов.
   */
  async getForRoutes(routeIds: number[]): Promise<TSegment[]> {
    const segmentsDB = await this.getSegments();

    return segmentsDB.filter(
      (segment) => segment.onRoutes?.some((routeId) => routeIds.includes(routeId))
    );
  }

  /**
   * Справочник сегментов: из БД, при истечении срока — обновление из API Zwift.
   * При ошибке API возвращаются сохранённые данные (если они есть).
   *
   * @returns {Promise<TSegment[]>} Сегменты справочника.
   */
  private async getSegments(): Promise<TSegment[]> {
    const lastUpdatedAt = await this.repository.getLastUpdatedAt();
    const isFresh = lastUpdatedAt !== null && Date.now() - lastUpdatedAt < CATALOG_TTL_MS;

    // Справочник мог быть сохранён до появления деталей сегментов — обновляем его.
    if (isFresh && !(await this.repository.hasMissingDetails())) {
      return this.repository.getAll();
    }

    try {
      const gameInfo = await getGameInfo();

      // Детали сегментов (дистанция, набор высоты, тип) — из GameDictionary.xml.
      const dictionary: Map<string, TSegmentDictionaryEntry> =
        gameInfo.gameDictionaryUrl != null
          ? await getGameDictionary(gameInfo.gameDictionaryUrl).catch((error) => {
              handleAndLogError(error);
              return new Map<string, TSegmentDictionaryEntry>();
            })
          : new Map<string, TSegmentDictionaryEntry>();

      // Один и тот же сегмент может встречаться в нескольких мирах — объединяем миры и маршруты.
      const segmentsMap = new Map<string, TSegmentForSave>();

      gameInfo.segments.forEach((segment, order) => {
        // Сегменты без названия — внутренние участки дорог (road segments), не сохраняем.
        if (!segment.name) {
          return;
        }

        const details = dictionary.get(segment.id);
        const distance = details?.distanceInKilometers ?? null;
        const elevation = details?.elevationGainInMeters ?? null;

        // Средний уклон: набор высоты (м) / дистанция (км) с переводом в проценты.
        const avgInclineInPercent =
          distance != null && distance > 0 && elevation != null
            ? Math.round((elevation / (distance * 10)) * 100) / 100
            : null;

        const existing = segmentsMap.get(segment.id);

        if (existing) {
          if (segment.world != null && !existing.worlds.includes(segment.world)) {
            existing.worlds.push(segment.world);
          }

          for (const routeId of segment.onRoutes) {
            if (!existing.onRoutes.includes(routeId)) {
              existing.onRoutes.push(routeId);
            }
          }

          return;
        }

        segmentsMap.set(segment.id, {
          id: segment.id,
          name: segment.name,
          direction: segment.direction,
          worlds: segment.world != null ? [segment.world] : [],
          order,
          onRoutes: [...segment.onRoutes],
          distanceInKilometers: distance,
          elevationGainInMeters: elevation,
          avgInclineInPercent,
          type: details?.type ?? null,
          jerseyName: details?.jerseyName ?? null,
        });
      });

      await this.repository.replaceAll([...segmentsMap.values()]);

      return this.repository.getAll();
    } catch (error) {
      const storedSegments = await this.repository.getAll();

      // Работаем на сохранённом справочнике, если API Zwift недоступен.
      if (storedSegments.length) {
        handleAndLogError(error);
        return storedSegments;
      }

      throw error;
    }
  }

  /**
   * Параметры сегментов по их id (для строки параметров в таблицах заезда).
   *
   * @param {string[]} segmentIds - Id сегментов (signed int64 строкой).
   * @returns {Promise<Map<string, TSegmentBestParams>>} Параметры по id сегмента.
   */
  async getParamsByIds(segmentIds: string[]): Promise<Map<string, TSegmentBestParams>> {
    const segmentsDB = await this.repository.getByIds(segmentIds);

    return new Map(
      segmentsDB.map((segment) => [
        segment.id,
        {
          type: segment.type ?? null,
          distanceInKilometers: segment.distanceInKilometers ?? null,
          elevationGainInMeters: segment.elevationGainInMeters ?? null,
          avgInclineInPercent: segment.avgInclineInPercent ?? null,
        },
      ])
    );
  }
}
