import { Award } from '../../Model/Award.js';

// types
import { TAward, TProfileAward, TProfileAwards } from '../../types/awards.types.js';

const GENDER_ORDER: Record<string, number> = { all: 0, male: 1, female: 2 };

/**
 * Награды профиля райдера: все области, в которых он занимает место.
 */
export class ProfileAwardsService {
  /**
   * Награды райдера, сгруппированные по разделам профиля.
   *
   * @param {Object} params - Параметры запроса.
   * @param {number} params.zwiftId - ZwiftId райдера.
   * @returns {Promise<TProfileAwards>} Награды по разделам.
   */
  async get({ zwiftId }: { zwiftId: number }): Promise<TProfileAwards> {
    const awardsDB = await Award.find({ 'entries.zwiftId': zwiftId }).lean<TAward[]>();

    const power: TProfileAward[] = [];
    const powerPerKg: TProfileAward[] = [];
    const segments: TProfileAward[] = [];
    const catchup: TProfileAward[] = [];

    for (const award of awardsDB) {
      const entry = award.entries?.find((item) => item.zwiftId === zwiftId);

      if (!entry) {
        continue;
      }

      const item: TProfileAward = {
        kind: award.kind,
        gender: award.gender ?? null,
        interval: award.interval ?? null,
        segmentId: award.segmentId ?? null,
        title: award.title ?? null,
        urlSlug: award.urlSlug ?? null,
        place: entry.place,
        value: entry.value,
        eventId: entry.eventId ?? null,
        achievedAt: entry.achievedAt ? new Date(entry.achievedAt).toISOString() : null,
      };

      switch (award.kind) {
        case 'power':
          power.push(item);
          break;
        case 'powerPerKg':
          powerPerKg.push(item);
          break;
        case 'segment':
          segments.push(item);
          break;
        case 'catchup':
          catchup.push(item);
          break;
        default:
          break;
      }
    }

    power.sort((a, b) => (a.interval ?? 0) - (b.interval ?? 0));
    powerPerKg.sort((a, b) => (a.interval ?? 0) - (b.interval ?? 0));
    segments.sort(
      (a, b) =>
        (a.title ?? '').localeCompare(b.title ?? '', 'en') ||
        (GENDER_ORDER[a.gender ?? ''] ?? 9) - (GENDER_ORDER[b.gender ?? ''] ?? 9)
    );
    catchup.sort((a, b) => (a.title ?? '').localeCompare(b.title ?? '', 'en'));

    const computedAtMs = awardsDB.reduce(
      (max, award) => Math.max(max, award.computedAt ? new Date(award.computedAt).getTime() : 0),
      0
    );

    return {
      power,
      powerPerKg,
      segments,
      catchup,
      computedAt: computedAtMs ? new Date(computedAtMs).toISOString() : null,
    };
  }
}
