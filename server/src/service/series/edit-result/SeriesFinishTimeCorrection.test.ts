import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getStageResultById: vi.fn(),
  changeFinishTimeCorrection: vi.fn(),
  recalculateGCWithAllStages: vi.fn(),
}));

vi.mock('../../../repositories/StageResult.js', () => ({
  StageResultRepository: class {
    getStageResultById = mocks.getStageResultById;
    changeFinishTimeCorrection = mocks.changeFinishTimeCorrection;
  },
}));

vi.mock('../SeriesGCManager.js', () => ({
  SeriesGCManager: class {
    recalculateGCWithAllStages = mocks.recalculateGCWithAllStages;
  },
}));

import { SeriesFinishTimeCorrection } from './SeriesFinishTimeCorrection.js';

const createResult = ({
  durationInMilliseconds = 60000,
  finishTimeCorrection = null,
  seriesId = 'series-1',
}: {
  durationInMilliseconds?: number;
  finishTimeCorrection?: { timeInMilliseconds: number } | null;
  seriesId?: string;
}) => ({
  _id: 'result-1',
  series: seriesId,
  activityData: { durationInMilliseconds },
  finishTimeCorrection,
});

const modify = (service: SeriesFinishTimeCorrection, timeInMilliseconds: number) =>
  service.modify({
    seriesId: 'series-1',
    stageResultId: 'result-1',
    timeInMilliseconds,
    reason: ' Сбой записи финиша ',
    moderatorId: 'moderator-1',
  });

describe('SeriesFinishTimeCorrection', () => {
  beforeEach(() => {
    mocks.getStageResultById.mockReset();
    mocks.changeFinishTimeCorrection.mockReset();
    mocks.recalculateGCWithAllStages.mockReset();
  });

  it('увеличивает финишное время на положительную корректировку', async () => {
    mocks.getStageResultById.mockResolvedValue(createResult({}));
    const service = new SeriesFinishTimeCorrection();

    const response = await modify(service, 5000);

    expect(mocks.changeFinishTimeCorrection).toHaveBeenCalledWith(
      'result-1',
      expect.objectContaining({
        timeInMilliseconds: 5000,
        reason: 'Сбой записи финиша',
        moderator: 'moderator-1',
      }),
      65000
    );
    expect(mocks.recalculateGCWithAllStages).toHaveBeenCalled();
    expect(response.message).toBe('Корректировка финишного времени сохранена');
  });

  it('меняет ранее установленную корректировку относительно исходного времени', async () => {
    mocks.getStageResultById.mockResolvedValue(
      createResult({
        durationInMilliseconds: 65000,
        finishTimeCorrection: { timeInMilliseconds: 5000 },
      })
    );
    const service = new SeriesFinishTimeCorrection();

    await modify(service, -3000);

    expect(mocks.changeFinishTimeCorrection).toHaveBeenCalledWith(
      'result-1',
      expect.objectContaining({ timeInMilliseconds: -3000 }),
      57000
    );
  });

  it('снимает корректировку нулевым значением и восстанавливает исходное время', async () => {
    mocks.getStageResultById.mockResolvedValue(
      createResult({
        durationInMilliseconds: 55000,
        finishTimeCorrection: { timeInMilliseconds: -5000 },
      })
    );
    const service = new SeriesFinishTimeCorrection();

    const response = await modify(service, 0);

    expect(mocks.changeFinishTimeCorrection).toHaveBeenCalledWith('result-1', null, 60000);
    expect(response.message).toBe('Корректировка финишного времени снята');
  });

  it('не допускает нулевое или отрицательное итоговое время', async () => {
    mocks.getStageResultById.mockResolvedValue(createResult({ durationInMilliseconds: 1000 }));
    const service = new SeriesFinishTimeCorrection();

    await expect(modify(service, -1000)).rejects.toThrow(
      'Итоговое финишное время должно быть больше нуля'
    );
    expect(mocks.changeFinishTimeCorrection).not.toHaveBeenCalled();
    expect(mocks.recalculateGCWithAllStages).not.toHaveBeenCalled();
  });

  it('не изменяет результат из другой серии', async () => {
    mocks.getStageResultById.mockResolvedValue(createResult({ seriesId: 'series-2' }));
    const service = new SeriesFinishTimeCorrection();

    await expect(modify(service, 5000)).rejects.toThrow(
      'Результат этапа не принадлежит указанной серии'
    );
    expect(mocks.changeFinishTimeCorrection).not.toHaveBeenCalled();
  });
});
