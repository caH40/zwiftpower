import { StageResultRepository } from '../../../repositories/StageResult.js';
import { SeriesGCManager } from '../SeriesGCManager.js';

// types
import { TResponseService } from '../../../types/http.interface.js';

/**
 * Корректировка финишного времени результата этапа серии.
 */
export class SeriesFinishTimeCorrection {
  private stageResultRepository = new StageResultRepository();

  /**
   * Установка, изменение или снятие корректировки финишного времени.
   * @param params.seriesId - _id серии заездов.
   * @param params.stageResultId - _id результата этапа.
   * @param params.timeInMilliseconds - Знаковая дельта времени в миллисекундах.
   * @param params.reason - Причина корректировки.
   * @param params.moderatorId - _id модератора.
   */
  public async modify({
    seriesId,
    stageResultId,
    timeInMilliseconds,
    reason,
    moderatorId,
  }: {
    seriesId: string;
    stageResultId: string;
    timeInMilliseconds: number;
    reason: string;
    moderatorId: string;
  }): Promise<TResponseService<null>> {
    const stageResult = await this.stageResultRepository.getStageResultById(stageResultId);

    if (!stageResult) {
      throw new Error('Результат этапа серии не найден');
    }

    if (String(stageResult.series) !== String(seriesId)) {
      throw new Error('Результат этапа не принадлежит указанной серии');
    }

    if (!Number.isInteger(timeInMilliseconds)) {
      throw new Error('Корректировка времени должна быть целым числом миллисекунд');
    }

    const previousCorrection = stageResult.finishTimeCorrection?.timeInMilliseconds ?? 0;
    const originalDuration =
      stageResult.activityData.durationInMilliseconds - previousCorrection;
    const correctedDuration = originalDuration + timeInMilliseconds;

    if (!Number.isFinite(originalDuration) || originalDuration <= 0) {
      throw new Error('Исходное финишное время результата некорректно');
    }

    if (correctedDuration <= 0) {
      throw new Error('Итоговое финишное время должно быть больше нуля');
    }

    const isRemoving = timeInMilliseconds === 0;
    const finishTimeCorrection = isRemoving
      ? null
      : {
          timeInMilliseconds,
          reason: reason.trim(),
          moderator: moderatorId,
          modifiedAt: new Date(),
        };

    await this.stageResultRepository.changeFinishTimeCorrection(
      stageResultId,
      finishTimeCorrection,
      correctedDuration
    );

    // Пересчёт протоколов этапов и генеральной классификации с новым временем райдера.
    const seriesGCManager = new SeriesGCManager(seriesId);
    await seriesGCManager.recalculateGCWithAllStages();

    return {
      data: null,
      message: isRemoving
        ? 'Корректировка финишного времени снята'
        : 'Корректировка финишного времени сохранена',
    };
  }
}
