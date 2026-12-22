import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getCategoryChangeLogs: vi.fn(),
  getPreviousStageCategories: vi.fn(),
}));

vi.mock('../../../repositories/Series.js', () => ({
  SeriesRepository: class {
    getCategoryChangeLogs = mocks.getCategoryChangeLogs;
  },
}));

vi.mock('../../../repositories/StageResult.js', () => ({
  StageResultRepository: class {
    getPreviousStageCategories = mocks.getPreviousStageCategories;
  },
}));

import { GetStageResultDB } from '../../../types/mongodb-response.types.js';
import { SeriesCategoryHistory } from './SeriesCategoryHistory.js';

const createResult = (
  profileId: number,
  {
    previousCategory,
    stageOrder,
  }: { previousCategory?: string; stageOrder?: number } = {}
) =>
  ({
    profileId,
    modifiedCategory: {
      value: 'APlus',
      ...(previousCategory !== undefined ? { previousCategory } : {}),
      ...(stageOrder !== undefined ? { stageOrder } : {}),
      modifiedAt: new Date('2026-12-22T08:01:15.338Z'),
      reason: 'Категория изменена',
    },
  }) as unknown as GetStageResultDB;

describe('SeriesCategoryHistory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getPreviousStageCategories.mockResolvedValue(new Map());
    mocks.getCategoryChangeLogs.mockResolvedValue([
      {
        date: 1,
        details: { profileId: 777, stageOrder: 2, oldCategory: 'BPlus', value: 'A' },
      },
      {
        date: 2,
        details: { profileId: 777, stageOrder: 2, oldCategory: 'A', value: 'APlus' },
      },
      {
        date: 3,
        details: { profileId: 777, stageOrder: 3, oldCategory: 'A', value: 'APlus' },
      },
    ]);
  });

  it('stepChange: подставляет предыдущую категорию перевода, действующего на этапе', async () => {
    const results = [createResult(777)];

    await new SeriesCategoryHistory().fillPreviousCategory({
      seriesId: 'series-1',
      stageOrder: 3,
      rule: 'stepChange',
      results,
    });

    expect(results[0].modifiedCategory.previousCategory).toBe('A');
    expect(results[0].modifiedCategory.stageOrder).toBe(3);
  });

  it('recalculationAll: подставляет предыдущую категорию последнего перевода', async () => {
    const results = [createResult(777)];

    await new SeriesCategoryHistory().fillPreviousCategory({
      seriesId: 'series-1',
      stageOrder: 1,
      rule: 'recalculationAll',
      results,
    });

    expect(results[0].modifiedCategory.previousCategory).toBe('A');
  });

  it('stepChange: схлопывает несколько изменений на одном этапе в одну запись', async () => {
    const results = [createResult(777)];

    await new SeriesCategoryHistory().fillPreviousCategory({
      seriesId: 'series-1',
      stageOrder: 2,
      rule: 'stepChange',
      results,
    });

    expect(results[0].modifiedCategory.previousCategory).toBe('BPlus');
    expect(results[0].modifiedCategory.stageOrder).toBe(2);
  });

  it('перезаписывает старую предыдущую категорию, если у метаданных нет этапа', async () => {
    const results = [createResult(777, { previousCategory: 'A' })];

    await new SeriesCategoryHistory().fillPreviousCategory({
      seriesId: 'series-1',
      stageOrder: 2,
      rule: 'stepChange',
      results,
    });

    expect(results[0].modifiedCategory.previousCategory).toBe('BPlus');
    expect(results[0].modifiedCategory.stageOrder).toBe(2);
  });

  it('не перезаписывает уже сохранённые метаданные перевода', async () => {
    const results = [
      createResult(777, { previousCategory: 'BPlus', stageOrder: 2 }),
    ];

    await new SeriesCategoryHistory().fillPreviousCategory({
      seriesId: 'series-1',
      stageOrder: 3,
      rule: 'stepChange',
      results,
    });

    expect(results[0].modifiedCategory.previousCategory).toBe('BPlus');
    expect(results[0].modifiedCategory.stageOrder).toBe(2);
    expect(mocks.getCategoryChangeLogs).not.toHaveBeenCalled();
  });

  it('stepChange: берёт категорию с прошлого этапа, даже если она отличается от истории перевода', async () => {
    mocks.getPreviousStageCategories.mockResolvedValue(new Map([[777, 'APlus']]));
    const results = [
      createResult(777, { previousCategory: 'A', stageOrder: 3 }),
    ];

    await new SeriesCategoryHistory().fillPreviousCategory({
      seriesId: 'series-1',
      stageOrder: 3,
      rule: 'stepChange',
      results,
    });

    expect(results[0].modifiedCategory.previousCategory).toBe('APlus');
    expect(results[0].categoryInRace).toBe('APlus');
    expect(mocks.getCategoryChangeLogs).not.toHaveBeenCalled();
  });

  it('stepChange: подставляет серийную категорию прошлого этапа даже без записи перевода', async () => {
    mocks.getPreviousStageCategories.mockResolvedValue(new Map([[777, 'A']]));
    const results = [
      { profileId: 777, categoryInRace: 'BPlus' } as unknown as GetStageResultDB,
    ];

    await new SeriesCategoryHistory().fillPreviousCategory({
      seriesId: 'series-1',
      stageOrder: 3,
      rule: 'stepChange',
      results,
    });

    expect(results[0].categoryInRace).toBe('A');
    expect(mocks.getCategoryChangeLogs).not.toHaveBeenCalled();
  });

  it('stepChange: у райдера нет результатов прошлых этапов — категория в заезде не меняется', async () => {
    mocks.getPreviousStageCategories.mockResolvedValue(new Map());
    const results = [
      { profileId: 777, categoryInRace: 'E' } as unknown as GetStageResultDB,
    ];

    await new SeriesCategoryHistory().fillPreviousCategory({
      seriesId: 'series-1',
      stageOrder: 3,
      rule: 'stepChange',
      results,
    });

    expect(results[0].categoryInRace).toBe('E');
    expect(mocks.getCategoryChangeLogs).not.toHaveBeenCalled();
  });
});
