import { describe, expect, it } from 'vitest';

import { RequiredForGeneralRuleService } from './RequiredForGeneralRuleService.js';

const KOM_ON_ORGANIZER_ID = '65c716852b59c0bbe21b392d';
const OTHER_ORGANIZER_ID = '65c716852b59c0bbe21b392e';

const service = new RequiredForGeneralRuleService();

describe('RequiredForGeneralRuleService', () => {
  it('возвращает алгоритм oneOfPairs только закреплённому за ним организатору', () => {
    expect(service.getAvailableRules(KOM_ON_ORGANIZER_ID).map(({ id }) => id)).toEqual([
      'oneOfPairs',
    ]);
    expect(service.getAvailableRules(OTHER_ORGANIZER_ID)).toEqual([]);
  });

  it('validate пропускает пустой алгоритм и алгоритм своего организатора', () => {
    expect(() => service.validate(null, OTHER_ORGANIZER_ID)).not.toThrow();
    expect(() => service.validate(undefined, OTHER_ORGANIZER_ID)).not.toThrow();
    expect(() => service.validate('oneOfPairs', KOM_ON_ORGANIZER_ID)).not.toThrow();
  });

  it('validate отклоняет алгоритм, не закреплённый за организатором', () => {
    expect(() => service.validate('oneOfPairs', OTHER_ORGANIZER_ID)).toThrow(
      'не закреплён за организатором серии'
    );
  });

  it('без алгоритма обязательные этапы берутся из карточек этапов', () => {
    const groups = service.getRequiredStageGroups({
      rule: null,
      organizerId: KOM_ON_ORGANIZER_ID,
      heldStageOrders: [1, 2, 4],
      defaultRequiredStageOrders: [4, 5],
    });

    expect(groups).toEqual([[4], [5]]);
  });

  it('oneOfPairs: по одному обязательному этапу из пар 1/4, 2/5, 3/6', () => {
    const groups = service.getRequiredStageGroups({
      rule: 'oneOfPairs',
      organizerId: KOM_ON_ORGANIZER_ID,
      heldStageOrders: [1, 2, 3, 4, 5, 6, 7],
      defaultRequiredStageOrders: [4, 5, 6, 7],
    });

    // Этап 7 не входит в пары и не становится обязательным.
    expect(groups).toEqual([
      [1, 4],
      [2, 5],
      [3, 6],
    ]);
  });

  it('oneOfPairs: пара обязательна только после того, как состоялись оба её этапа', () => {
    const groups = service.getRequiredStageGroups({
      rule: 'oneOfPairs',
      organizerId: KOM_ON_ORGANIZER_ID,
      heldStageOrders: [1, 2, 4, 5, 7],
      defaultRequiredStageOrders: [4, 5, 6, 7],
    });

    // Пара 3/6 ещё не имеет результатов — требование по ней не предъявляется.
    expect(groups).toEqual([
      [1, 4],
      [2, 5],
    ]);
  });

  it('oneOfPairs: пока альтернативный этап не состоялся, дисквалификации за пропуск этапа нет', () => {
    // Состоялись только этапы 1 и 2: пары 1/4 и 2/5 ещё не применяются.
    expect(
      service.getRequiredStageGroups({
        rule: 'oneOfPairs',
        organizerId: KOM_ON_ORGANIZER_ID,
        heldStageOrders: [1, 2],
        defaultRequiredStageOrders: [4, 5, 6, 7],
      })
    ).toEqual([]);

    // Состоялся этап 4: применяется только полностью состоявшаяся пара 1/4.
    expect(
      service.getRequiredStageGroups({
        rule: 'oneOfPairs',
        organizerId: KOM_ON_ORGANIZER_ID,
        heldStageOrders: [1, 2, 4],
        defaultRequiredStageOrders: [4, 5, 6, 7],
      })
    ).toEqual([[1, 4]]);
  });

  it('oneOfPairs: отклоняет расчёт для чужого организатора', () => {
    expect(() =>
      service.getRequiredStageGroups({
        rule: 'oneOfPairs',
        organizerId: OTHER_ORGANIZER_ID,
        heldStageOrders: [1, 2, 3, 4, 5, 6],
        defaultRequiredStageOrders: [],
      })
    ).toThrow('не закреплён за организатором серии');
  });

  it('getUnfinishedRequiredStageGroups: группа пройдена любым одним этапом из неё', () => {
    expect(service.getUnfinishedRequiredStageGroups([[1, 4], [2, 5], [3, 6]], [4, 5, 3])).toEqual(
      []
    );
    expect(service.getUnfinishedRequiredStageGroups([[1, 4], [2, 5], [3, 6]], [1, 2])).toEqual([
      [3, 6],
    ]);
    expect(service.getUnfinishedRequiredStageGroups([[1, 4], [2, 5], [3, 6]], [7])).toEqual([
      [1, 4],
      [2, 5],
      [3, 6],
    ]);
  });
});
