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
    mocks.getZwiftIdAndStageOrder.mockResolvedValue({ profileId: 777, order: 2 });
    mocks.getIdAndStageOrderFromSeries.mockResolvedValue([
      { _id: 'r1', order: 1 },
      { _id: 'r2', order: 2 },
      { _id: 'r3', order: 3 },
    ]);
  });

  it('stepChange: меняет категорию на текущем и последующих этапах, предыдущие исключает из ГК', async () => {
    await createProcessor().execute('stepChange');

    expect(mocks.getIdAndStageOrderFromSeries).toHaveBeenCalledWith(777, 'series-1');
    expect(mocks.changeRiderCategoryInStages).toHaveBeenCalledTimes(1);
    expect(mocks.changeRiderCategoryInStages).toHaveBeenCalledWith(
      ['r2', 'r3'],
      expect.objectContaining({
        value: 'B',
        moderator: 'moderator-1',
        reason: 'Решение модератора',
      })
    );
    expect(mocks.setExcludedFromGC).toHaveBeenCalledTimes(1);
    expect(mocks.setExcludedFromGC).toHaveBeenCalledWith(['r1'], true);
  });

  it('stepChange: на первом этапе райдера предыдущих результатов нет', async () => {
    mocks.getZwiftIdAndStageOrder.mockResolvedValue({ profileId: 777, order: 1 });
    mocks.getIdAndStageOrderFromSeries.mockResolvedValue([
      { _id: 'r1', order: 1 },
      { _id: 'r2', order: 2 },
    ]);

    await createProcessor().execute('stepChange');

    expect(mocks.changeRiderCategoryInStages).toHaveBeenCalledWith(
      ['r1', 'r2'],
      expect.any(Object)
    );
    expect(mocks.setExcludedFromGC).not.toHaveBeenCalled();
  });

  it('recalculationAll: меняет категорию на всех этапах только текущей серии', async () => {
    await createProcessor().execute('recalculationAll');

    expect(mocks.getIdAndStageOrderFromSeries).toHaveBeenCalledWith(777, 'series-1');
    expect(mocks.changeRiderCategoryInStages).toHaveBeenCalledTimes(1);
    expect(mocks.changeRiderCategoryInStages).toHaveBeenCalledWith(
      ['r1', 'r2', 'r3'],
      expect.objectContaining({ value: 'B' })
    );
    expect(mocks.setExcludedFromGC).not.toHaveBeenCalled();
  });
});
