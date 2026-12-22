import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  seriesLean: vi.fn(),
  execute: vi.fn(),
  recalculateStageProtocol: vi.fn(),
  gcUpdate: vi.fn(),
  getStageResultById: vi.fn(),
}));

vi.mock('../../../Model/NSeries.js', () => ({
  NSeriesModel: {
    findOne: vi.fn(() => ({ lean: mocks.seriesLean })),
  },
}));
vi.mock('../../../Model/StageResult.js', () => ({
  StageResultModel: {},
}));
vi.mock('../../../utils/calculateRiderCategory.js', () => ({
  calculateRiderCategory: vi.fn(),
}));
vi.mock('../SeriesStageProtocolManager.js', () => ({
  SeriesStageProtocolManager: class {
    recalculateStageProtocol = mocks.recalculateStageProtocol;
  },
}));
vi.mock('../SeriesGCManager.js', () => ({
  SeriesGCManager: class {
    update = mocks.gcUpdate;
  },
}));
vi.mock('./RiderCategoryRuleProcessor.js', () => ({
  RiderCategoryRuleProcessor: class {
    execute = mocks.execute;
  },
}));
vi.mock('../series/SeriesPointsGCManager.js', () => ({
  SeriesPointsGCManager: class {},
}));
vi.mock('../../../repositories/StageResult.js', () => ({
  StageResultRepository: class {
    getStageResultById = mocks.getStageResultById;
  },
}));

import { SeriesCategoryService } from './SeriesCategory.js';

const createService = () => new SeriesCategoryService('series-1');

const modifyCategory = () =>
  createService().modifyCategory({
    moderator: 'moderator-1',
    stageResultId: 'result-2',
    value: 'A',
    reason: 'Решение организатора',
  });

describe('SeriesCategoryService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.seriesLean.mockResolvedValue({ riderCategoryRule: 'stepChange' });
    mocks.getStageResultById.mockResolvedValue({
      profileData: { firstName: 'Иван', lastName: 'Иванов' },
      category: 'B',
    });
  });

  it('stepChange: протоколы этапов не пересчитываются, ГК и командный рейтинг обновляются', async () => {
    await modifyCategory();

    expect(mocks.execute).toHaveBeenCalledWith('stepChange');
    expect(mocks.recalculateStageProtocol).not.toHaveBeenCalled();
    expect(mocks.gcUpdate).toHaveBeenCalledTimes(1);
  });

  it('recalculationAll: протоколы этапов пересчитываются', async () => {
    mocks.seriesLean.mockResolvedValue({ riderCategoryRule: 'recalculationAll' });

    await modifyCategory();

    expect(mocks.execute).toHaveBeenCalledWith('recalculationAll');
    expect(mocks.recalculateStageProtocol).toHaveBeenCalledWith('series-1');
    expect(mocks.gcUpdate).toHaveBeenCalledTimes(1);
  });

  it('без правила изменения категории ГК не обновляется', async () => {
    mocks.seriesLean.mockResolvedValue({ riderCategoryRule: undefined });

    await expect(modifyCategory()).rejects.toThrow(
      'В Серии не установлено правило пересчета ГК при изменении категории райдера!'
    );
    expect(mocks.execute).not.toHaveBeenCalled();
    expect(mocks.recalculateStageProtocol).not.toHaveBeenCalled();
    expect(mocks.gcUpdate).not.toHaveBeenCalled();
  });
});
