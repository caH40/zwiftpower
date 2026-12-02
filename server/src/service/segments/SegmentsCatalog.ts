import { worlds } from '../../assets/zwift/lib/cjs/worlds.js';

import { getGameInfo } from './zwift-segments-api.js';

// types
import {
  TSegmentCatalogItem,
  TSegmentsCatalog,
  TSegmentWorldGroup,
} from '../../types/segments.types.js';

/** Мир Zwift из локального справочника. */
type TWorldDB = {
  id: number;
  name: string;
  slug?: string | null;
  imageUrl?: string | null;
};

/**
 * Сервис справочника сегментов Zwift, сгруппированных по мирам.
 * Источник данных — справочник игры Zwift (`GET /api/game_info`), кэшируется в API-клиенте.
 */
export class SegmentsCatalogService {
  /**
   * Все именованные сегменты, сгруппированные по мирам.
   *
   * @returns {Promise<TSegmentsCatalog>} Справочник сегментов по мирам.
   */
  async getByWorlds(): Promise<TSegmentsCatalog> {
    const gameInfo = await getGameInfo();

    const worldsMap = new Map<number, TWorldDB>(
      (worlds as TWorldDB[]).map((world) => [world.id, world])
    );

    const groups = new Map<number, TSegmentCatalogItem[]>();

    for (const segment of gameInfo.segments) {
      // Сегменты без названия — внутренние участки дорог (road segments), в справочник не входят.
      if (!segment.name) {
        continue;
      }

      const worldId = segment.world ?? 0;
      const group = groups.get(worldId) ?? [];

      group.push({
        segmentId: segment.id,
        name: segment.name,
        direction: segment.direction ?? null,
      });

      groups.set(worldId, group);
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
      .sort((a, b) => (a.worldId === b.worldId ? 0 : a.worldId - b.worldId));

    return { worlds: result };
  }
}
