import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getZwiftIdAndStageOrder: vi.fn(),
  getIdAndStageOrderFromSeries: vi.fn(),
  changeRiderCategoryInStages: vi.fn(),
  setExcludedFromGC: vi.fn(),
}));

vi.mock('../../../repositories/StageResult.js', () => ({
  StageResultRepository: class {
    getZwiftIdAndStageOrder = mocks.getZwiftIdAndStageOrder;
    getIdAndStageOrderFromSeries = mocks.getIdAndStageOrderFromSeries;
    changeRiderCategoryInStages = mocks.changeRiderCategoryInStages;
    setExcludedFromGC = mocks.setExcludedFromGC;
  },
}));

import { RiderCategoryRuleProcessor } from './RiderCategoryRuleProcessor.js';

const createProcessor = () =>
  new RiderCategoryRuleProcessor('series-1', {
    stageResultId: 'r2',
    moderator: 'moderator-1',
    value: 'B',
    reason: 'Решение модератора',
  });

describe('RiderCategoryRuleProcessor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getZwiftIdAndStageOrder.mockResolvedValue({
      profileId: 777,
      order: 2,
      category: 'A',
      categoryInRace: 'BPlus',
    });
    mocks.getIdAndStageOrderFromSeries.mockResolvedValue([
      { _id: 'r1', order: 1, category: 'BPlus', categoryInRace: 'E' },
      { _id: 'r2', order: 2, category: 'A', categoryInRace: 'BPlus' },
      { _id: 'r3', order: 3, category: 'A', categoryInRace: 'BPlus' },
    ]);
  });

  it('stepChange: меняет категорию на текущем и последующих этапах, предыдущие исключает из ГК', async () => {
    await createProcessor().execute('stepChange');

    expect(mocks.getIdAndStageOrderFromSeries).toHaveBeenCalledWith(777, 'series-1');
    expect(mocks.changeRiderCategoryInStages).toHaveBeenCalledTimes(2);
    expect(mocks.changeRiderCategoryInStages).toHaveBeenNthCalledWith(
      1,
      ['r2'],
      expect.objectContaining({
        value: 'B',
        previousCategory: 'BPlus',
        stageOrder: 2,
        moderator: 'moderator-1',
        reason: 'Решение модератора',
      }),
      'BPlus'
    );
    expect(mocks.changeRiderCategoryInStages).toHaveBeenNthCalledWith(
      2,
      ['r3'],
      expect.objectContaining({ value: 'B', previousCategory: 'BPlus' }),
      'B'
    );
    expect(mocks.setExcludedFromGC).toHaveBeenCalledTimes(1);
    expect(mocks.setExcludedFromGC).toHaveBeenCalledWith(['r1'], true);
  });

  it('stepChange: на первом этапе райдера предыдущих результатов нет', async () => {
    mocks.getZwiftIdAndStageOrder.mockResolvedValue({
      profileId: 777,
      order: 1,
      category: 'BPlus',
      categoryInRace: 'E',
    });
    mocks.getIdAndStageOrderFromSeries.mockResolvedValue([
      { _id: 'r1', order: 1, category: 'BPlus', categoryInRace: 'E' },
      { _id: 'r2', order: 2, category: 'A', categoryInRace: 'BPlus' },
    ]);

    await createProcessor().execute('stepChange');

    expect(mocks.changeRiderCategoryInStages).toHaveBeenCalledTimes(2);
    expect(mocks.changeRiderCategoryInStages).toHaveBeenNthCalledWith(
      1,
      ['r1'],
      expect.objectContaining({ previousCategory: 'E', stageOrder: 1 }),
      'E'
    );
    expect(mocks.changeRiderCategoryInStages).toHaveBeenNthCalledWith(
      2,
      ['r2'],
      expect.objectContaining({ value: 'B', previousCategory: 'E' }),
      'B'
    );
    expect(mocks.setExcludedFromGC).not.toHaveBeenCalled();
  });

  it('recalculationAll: меняет категорию на всех этапах только текущей серии', async () => {
    await createProcessor().execute('recalculationAll');

    expect(mocks.getIdAndStageOrderFromSeries).toHaveBeenCalledWith(777, 'series-1');
    expect(mocks.changeRiderCategoryInStages).toHaveBeenCalledTimes(1);
    expect(mocks.changeRiderCategoryInStages).toHaveBeenCalledWith(
      ['r1', 'r2', 'r3'],
      expect.objectContaining({ value: 'B', previousCategory: 'BPlus', stageOrder: 2 })
    );
    expect(mocks.setExcludedFromGC).not.toHaveBeenCalled();
  });

  it('stepChange: повторное изменение на том же этапе сохраняет категорию прошлого этапа', async () => {
    mocks.getIdAndStageOrderFromSeries.mockResolvedValue([
      { _id: 'r1', order: 1, category: 'BPlus', categoryInRace: 'E' },
      {
        _id: 'r2',
        order: 2,
        category: 'A',
        categoryInRace: 'BPlus',
        modifiedCategory: { previousCategory: 'BPlus', stageOrder: 2 },
      },
      { _id: 'r3', order: 3, category: 'A', categoryInRace: 'BPlus' },
    ]);

    await createProcessor().execute('stepChange');

    expect(mocks.changeRiderCategoryInStages).toHaveBeenNthCalledWith(
      1,
      ['r2'],
      expect.objectContaining({ previousCategory: 'BPlus', stageOrder: 2 }),
      'BPlus'
    );
    expect(mocks.changeRiderCategoryInStages).toHaveBeenNthCalledWith(
      2,
      ['r3'],
      expect.objectContaining({ value: 'B' }),
      'B'
    );
  });

  it('stepChange: райдер начал серию с 3-го этапа — берётся категория в заезде', async () => {
    mocks.getZwiftIdAndStageOrder.mockResolvedValue({
      profileId: 777,
      order: 3,
      category: 'E',
      categoryInRace: 'E',
    });
    mocks.getIdAndStageOrderFromSeries.mockResolvedValue([
      { _id: 'r3', order: 3, category: 'E', categoryInRace: 'E' },
      { _id: 'r4', order: 4, category: 'E', categoryInRace: 'E' },
    ]);

    await createProcessor().execute('stepChange');

    expect(mocks.changeRiderCategoryInStages).toHaveBeenNthCalledWith(
      1,
      ['r3'],
      expect.objectContaining({ previousCategory: 'E', stageOrder: 3 }),
      'E'
    );
    expect(mocks.changeRiderCategoryInStages).toHaveBeenNthCalledWith(
      2,
      ['r4'],
      expect.objectContaining({ value: 'B', previousCategory: 'E' }),
      'B'
    );
    expect(mocks.setExcludedFromGC).not.toHaveBeenCalled();
  });
});
