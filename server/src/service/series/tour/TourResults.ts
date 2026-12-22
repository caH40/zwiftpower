import { HandlerSeries } from '../HandlerSeries.js';
import { stageResultsDto } from '../../../dto/series.js';
import { NSeriesModel } from '../../../Model/NSeries.js';

// types
import { StageResultsDto } from '../../../types/dto.interface.js';
import { GetStageResultDB } from '../../../types/mongodb-response.types.js';
import { StageResultRepository } from '../../../repositories/StageResult.js';
import { addTeamAppearance } from '../../preparation/teamAppearance.js';
import { SeriesTimePenalty } from '../edit-result/SeriesTimePenalty.js';
import { SeriesCategoryHistory } from '../category/SeriesCategoryHistory.js';

/**
 * Класс работы с результатами Тура TSeriesType = 'tour' для запросов от пользователей
 * при отображении таблиц протоколов.
 */
export class TourResults extends HandlerSeries {
  private stageResultRepository = new StageResultRepository();
  private categoryHistory = new SeriesCategoryHistory();
  constructor(public seriesId: string) {
    super(seriesId); // Вызов конструктора базового класса.
  }

  /**
   * Результаты этапа серии заездов.
   */
  public getStageResults = async (
    stageOrder: number,
    eventId?: number
  ): Promise<StageResultsDto> => {
    const resultsDB = await this.stageResultRepository.getAllStageResultsByEventIdFull(
      this.seriesId,
      stageOrder,
      eventId
    );

    const seriesDB = await NSeriesModel.findOne(
      { _id: this.seriesId },
      { stages: true, riderCategoryRule: true }
    ).lean();

    const resultsUpdatedAt = seriesDB!.stages.find(
      (s) => s.order === stageOrder
    )?.resultsUpdatedAt;

    await this.categoryHistory.fillPreviousCategory({
      seriesId: this.seriesId,
      stageOrder,
      rule: seriesDB?.riderCategoryRule,
      results: resultsDB,
    });

    // Добавление данных стилизации иконки команды в результаты.
    const resultsWithTeamAppearance = await addTeamAppearance(resultsDB);

    const sortedResults = this.sortAndFilterResultsToutGroups(resultsWithTeamAppearance);

    const resultsAfterDto = stageResultsDto(sortedResults, resultsUpdatedAt);

    return resultsAfterDto;
  };

  /**
   * Разделяет результаты на нормальные и дисквалифицированные, сохраняя сортировку по времени.
   * Дисквалификация может быть из-за нарушений, отсутствия финиша или невыполнения условий тура.
   */
  private sortAndFilterResultsToutGroups = (
    results: GetStageResultDB[]
  ): GetStageResultDB[] => {
    const seriesTimePenalty = new SeriesTimePenalty();

    // Сортируем все результаты по времени.
    const sortedResults = results.toSorted((a, b) => {
      // При сортировке учитывается временной штраф.
      const aResult =
        seriesTimePenalty.getSumTimePenalty(a.timePenalty) +
        a.activityData.durationInMilliseconds;

      const bResult =
        seriesTimePenalty.getSumTimePenalty(b.timePenalty) +
        b.activityData.durationInMilliseconds;

      return aResult - bResult;
    });

    // Разделяем на две группы.
    const validResults = sortedResults.filter((result) => !result.disqualification);
    const disqualifiedResults = sortedResults.filter((result) => result.disqualification);

    // Возвращаем: сначала валидные, потом дисквалифицированные.
    return [...validResults, ...disqualifiedResults];
  };
}
