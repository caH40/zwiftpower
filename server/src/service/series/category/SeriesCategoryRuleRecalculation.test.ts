import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getCategoryChangeLogs: vi.fn(),
  getAllStageResultsBySeriesId: vi.fn(),
  applyCategoryRuleUpdates: vi.fn(),
  clearExcludedFromGCForSeries: vi.fn(),
  recalculateStageProtocol: vi.fn(),
  gcUpdate: vi.fn(),
}));

vi.mock('../../../repositories/Series.js', () => ({
  SeriesRepository: class {
    getCategoryChangeLogs = mocks.getCategoryChangeLogs;
  },
}));
vi.mock('../../../repositories/StageResult.js', () => ({
  StageResultRepository: class {
    getAllStageResultsBySeriesId = mocks.getAllStageResultsBySeriesId;
    applyCategoryRuleUpdates = mocks.applyCategoryRuleUpdates;
    clearExcludedFromGCForSeries = mocks.clearExcludedFromGCForSeries;
  },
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

import { TStageResult } from '../../../types/model.interface.js';
import { SeriesCategoryRuleRecalculationService } from './SeriesCategoryRuleRecalculation.js';

const createResult = ({
  id,
  order,
  category,
  categoryInRace = category,
  modifiedCategoryReason,
  modifiedCategory = true,
}: {
  id: string;
  order: number;
  category: string;
  categoryInRace?: string;
  modifiedCategoryReason?: string;
  modifiedCategory?: boolean;
}) =>
  ({
    _id: id,
    profileId: 777,
    order,
    category,
    categoryInRace,
    excludedFromGC: false,
    modifiedCategory: modifiedCategory
      ? {
          value: category,
          modifiedAt: new Date('2026-01-01T00:00:00Z'),
          ...(modifiedCategoryReason ? { reason: modifiedCategoryReason } : {}),
        }
      : null,
  }) as unknown as TStageResult;

const createRecalculation = () =>
  new SeriesCategoryRuleRecalculationService('series-1');

describe('SeriesCategoryRuleRecalculationService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getAllStageResultsBySeriesId.mockResolvedValue([
      createResult({ id: 'r1', order: 1, category: 'B' }),
      createResult({ id: 'r2', order: 2, category: 'A' }),
      createResult({ id: 'r3', order: 3, category: 'A' }),
    ]);
    mocks.getCategoryChangeLogs.mockResolvedValue([
      {
        date: 1,
        details: {
          profileId: 777,
          stageOrder: 2,
          oldCategory: 'B',
          value: 'A',
        },
      },
    ]);
  });

  it('stepChange: восстанавливает старую категорию на предыдущих этапах и исключает их из ГК', async () => {
    await createRecalculation().recalculate({ rule: 'stepChange' });

    expect(mocks.applyCategoryRuleUpdates).toHaveBeenCalledWith([
      {
        resultId: 'r1',
        category: 'B',
        excludedFromGC: true,
        modifiedCategoryValue: 'B',
        hasModifiedCategory: true,
      },
      {
        resultId: 'r2',
        category: 'A',
        excludedFromGC: false,
        modifiedCategoryValue: 'A',
        hasModifiedCategory: true,
      },
      {
        resultId: 'r3',
        category: 'A',
        excludedFromGC: false,
        modifiedCategoryValue: 'A',
        hasModifiedCategory: true,
      },
    ]);
    expect(mocks.clearExcludedFromGCForSeries).not.toHaveBeenCalled();
    expect(mocks.recalculateStageProtocol).toHaveBeenCalledWith('series-1');
    expect(mocks.gcUpdate).toHaveBeenCalledTimes(1);
  });

  it('recalculationAll: проставляет новую категорию на всех этапах и возвращает всех в ГК', async () => {
    await createRecalculation().recalculate({ rule: 'recalculationAll' });

    expect(mocks.applyCategoryRuleUpdates).toHaveBeenCalledWith([
      {
        resultId: 'r1',
        category: 'A',
        excludedFromGC: false,
        modifiedCategoryValue: 'A',
        hasModifiedCategory: true,
      },
      {
        resultId: 'r2',
        category: 'A',
        excludedFromGC: false,
        modifiedCategoryValue: 'A',
        hasModifiedCategory: true,
      },
      {
        resultId: 'r3',
        category: 'A',
        excludedFromGC: false,
        modifiedCategoryValue: 'A',
        hasModifiedCategory: true,
      },
    ]);
    expect(mocks.clearExcludedFromGCForSeries).toHaveBeenCalledWith('series-1');
    expect(mocks.recalculateStageProtocol).toHaveBeenCalledWith('series-1');
    expect(mocks.gcUpdate).toHaveBeenCalledTimes(1);
  });

  it('stepChange: при нескольких изменениях сохраняет категории по этапам', async () => {
    mocks.getAllStageResultsBySeriesId.mockResolvedValue([
      createResult({ id: 'r1', order: 1, category: 'B' }),
      createResult({ id: 'r2', order: 2, category: 'A' }),
      createResult({ id: 'r3', order: 3, category: 'A' }),
      createResult({ id: 'r4', order: 4, category: 'C' }),
    ]);
    mocks.getCategoryChangeLogs.mockResolvedValue([
      {
        date: 1,
        details: { profileId: 777, stageOrder: 2, oldCategory: 'B', value: 'A' },
      },
      {
        date: 2,
        details: { profileId: 777, stageOrder: 4, oldCategory: 'A', value: 'C' },
      },
    ]);

    await createRecalculation().recalculate({ rule: 'stepChange' });

    expect(mocks.applyCategoryRuleUpdates).toHaveBeenCalledWith([
      {
        resultId: 'r1',
        category: 'B',
        excludedFromGC: true,
        modifiedCategoryValue: 'B',
        hasModifiedCategory: true,
      },
      {
        resultId: 'r2',
        category: 'A',
        excludedFromGC: true,
        modifiedCategoryValue: 'A',
        hasModifiedCategory: true,
      },
      {
        resultId: 'r3',
        category: 'A',
        excludedFromGC: true,
        modifiedCategoryValue: 'A',
        hasModifiedCategory: true,
      },
      {
        resultId: 'r4',
        category: 'C',
        excludedFromGC: false,
        modifiedCategoryValue: 'C',
        hasModifiedCategory: true,
      },
    ]);
  });

  it('stepChange без журнала: восстанавливает категории предыдущих этапов по категории в заезде', async () => {
    mocks.getCategoryChangeLogs.mockResolvedValue([]);
    mocks.getAllStageResultsBySeriesId.mockResolvedValue([
      createResult({
        id: 'r1',
        order: 1,
        category: 'A',
        categoryInRace: 'B',
        modifiedCategoryReason: 'Категория райдера была изменена на этапе №2.',
      }),
      createResult({
        id: 'r2',
        order: 2,
        category: 'A',
        categoryInRace: 'B',
        modifiedCategoryReason: 'Категория райдера была изменена на этапе №2.',
      }),
      createResult({
        id: 'r3',
        order: 3,
        category: 'A',
        categoryInRace: 'B',
        modifiedCategoryReason: 'Категория райдера была изменена на этапе №2.',
      }),
    ]);

    await createRecalculation().recalculate({
      rule: 'stepChange',
      previousRule: 'recalculationAll',
    });

    expect(mocks.applyCategoryRuleUpdates).toHaveBeenCalledWith([
      {
        resultId: 'r1',
        category: 'B',
        excludedFromGC: true,
        modifiedCategoryValue: 'B',
        hasModifiedCategory: true,
      },
      {
        resultId: 'r2',
        category: 'A',
        excludedFromGC: false,
        modifiedCategoryValue: 'A',
        hasModifiedCategory: true,
      },
      {
        resultId: 'r3',
        category: 'A',
        excludedFromGC: false,
        modifiedCategoryValue: 'A',
        hasModifiedCategory: true,
      },
    ]);
  });
});
