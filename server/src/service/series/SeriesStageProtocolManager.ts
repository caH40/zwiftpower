import { HandlerSeries } from './HandlerSeries.js';
import { Types } from 'mongoose';
import { addAgeAndFlagNew } from '../protocol/age-and-flag.js';
import { FinishGaps } from '../../utils/FinishGaps.js';
import { StageResultModel } from '../../Model/StageResult.js';
import { NSeriesModel } from '../../Model/NSeries.js';
import { ZwiftEvent } from '../../Model/ZwiftEvent.js';
import { SeriesCategoryService } from './category/SeriesCategory.js';
import { StageResultRepository } from '../../repositories/StageResult.js';
import { GCProviderFactory } from './GCProviderFactory.js';
import { StageRanker } from './stageRanker/StageRanker.js';
import { countFinishersForStageResults } from '../../utils/countFinishers.js';
import { StageRacePointsService } from './points/StageRacePointsService.js';
import { RacePointsTableService } from '../RacePointsTableService.js';
import { FinishTimeClassification } from './FinishTimeClassification.js';

// types
import { TSeriesType, TStageResult } from '../../types/model.interface.js';
import { TImportanceCoefficientsLevels, TRacePointsTable } from '../../types/points.types.js';
import { TResponseService } from '../../types/http.interface.js';
import { FinalFinishTimeOnStage } from './FinalFinishTimeOnStage.js';
import { SeriesSegmentScoringService } from './segment-scoring/SeriesSegmentScoringService.js';

/**
 * Класс создания (обновления) протоколов серий и туров.
 * -добавление недостающих данных;
 * -перерасчет всех протоколов серии(тура) в зависимости от соответствующих настроек;
 */
export class SeriesStageProtocolManager extends HandlerSeries {
  stageResultRepository = new StageResultRepository();
  stageRanker = new StageRanker();
  finishTimeClassification: FinishTimeClassification;

  constructor(public seriesId: string) {
    super(seriesId);
    this.finishTimeClassification = new FinishTimeClassification(seriesId);
  }

  /**
   * Запуск создания(обновления) протокола этапа stageOrder с последующим пересчетом таблиц ГС.
   */
  async updateStageProtocolAndGC(stageOrder: number): Promise<TResponseService<null>> {
    // Удаление старого и создание нового финишного протокола этапа stageOrder серии seriesId.
    const { seriesType } = await this.buildStageProtocol(stageOrder);

    const gcProvider = new GCProviderFactory(this.seriesId);
    const gcHandler = gcProvider.getHandler(seriesType);

    const response = await gcHandler.update();

    // Пересчёт сегментных зачётов (проезды сегментов этапа могли обновиться).
    await this.recalculateSegmentScoring();

    return response;
  }

  /**
   * Создание финишного протокола Этапа серии или тура на основе данных протокола с ZwiftAPI.
   * Добавление дополнительных данных в результаты райдеров.
   * Запрос приходит от организатора или автоматически по расписанию обновлений результатов этапов.
   *
   * Этапы:
   * 1. Создается массив заездов (eventId) для запрашиваемого этапа stageOrder (На этапе может быть
   * несколько заездов);
   * 2. Из zwiftAPI запрашиваются протоколы для соответствующих заездов;
   * 3. В каждый результат добавляются отсутствующие данные: флаг страны и возраст участника
   * из регистрационных данных соответствующего райдера;
   * 4. Установка категорий райдерам согласно правилам серии;
   * 5. В каждый результат добавляются дополнительные данные: количество финишировавших
   * в категории райдера и в абсолюте на соответствующем этапе.
   * 6. Установка финального финишного времени с учетом правил: "общее время для финишной группы
   * в разрешенном временном интервале";
   * 7. Установка ранкинга участникам в финишном протоколе в группе и абсолюте;
   * 8. Установка классификационного финишного времени с учетом правила "общее время для одной финишной группы";
   * 9. Расчет и установка финального финишного времени finalDurationInMilliseconds
   *
   * @param {number} stageOrder - Номер этапа (order) в серии заездов.
   */
  public async buildStageProtocol(stageOrder: number): Promise<{ seriesType: TSeriesType }> {
    const {
      stages: stagesFromSeries,
      type,
      importanceLevel,
      racePointsTable,
    } = await this.getSeriesData();

    // Один этап может состоять из нескольких независимых заездов (событий).
    const requestedStageEntries = stagesFromSeries.filter((stage) => stage.order === stageOrder);

    if (requestedStageEntries.length === 0) {
      throw new Error(`Этап с порядковым номером ${stageOrder} не найден в серии.`);
    }

    const pointsTable = racePointsTable
      ? await new RacePointsTableService().getById(String(racePointsTable))
      : null;

    const zwiftEvents = await ZwiftEvent.find(
      { _id: { $in: requestedStageEntries.map((stage) => stage.event) } },
      { _id: true, id: true }
    ).lean<{ _id: Types.ObjectId; id: number }[]>();
    const eventIdByRef = new Map(zwiftEvents.map((event) => [String(event._id), event.id]));
    const existingEventRefs = new Set(eventIdByRef.keys());
    const stageEntries = requestedStageEntries.filter((stage) =>
      existingEventRefs.has(String(stage.event))
    );
    const missingStageEntries = requestedStageEntries.filter(
      (stage) => !existingEventRefs.has(String(stage.event))
    );

    // Удаляем из серии устаревшие ссылки на отсутствующие события, чтобы они не блокировали
    // пересчёт остальных заездов этапа.
    if (missingStageEntries.length) {
      await NSeriesModel.updateOne(
        { _id: this.seriesId },
        { $pull: { stages: { event: { $in: missingStageEntries.map((stage) => stage.event) } } } }
      );
    }

    if (!stageEntries.length) {
      throw new Error(
        `Не найден ни один ZwiftEvent для этапа №${stageOrder} серии ${this.seriesId}`
      );
    }

    const allResultsWithPersonalPoints: TStageResult[] = [];
    const resultsCountByEventId = new Map<number, number>(
      zwiftEvents.map((event) => [event.id, 0])
    );
    const isSeparateRaces = stageEntries[0].raceMode === 'separate';

    if (isSeparateRaces) {
      // Создание отдельного протокола для каждого заезда этапа.
      for (const stageEntry of stageEntries) {
        const eventId = eventIdByRef.get(String(stageEntry.event));

        if (eventId === undefined) {
          throw new Error(
            `Не найден ZwiftEvent для этапа №${stageOrder} серии ${this.seriesId}: ${String(stageEntry.event)}`
          );
        }

        const resultsWithPersonalPoints = await this.buildStageResults({
          stages: [stageEntry.event],
          stageOrder,
          type,
          importanceLevel,
          pointsTable,
        });

        resultsCountByEventId.set(eventId, resultsWithPersonalPoints.length);
        allResultsWithPersonalPoints.push(
          ...resultsWithPersonalPoints.map((result) => ({ ...result, eventId }))
        );
      }
    } else {
      // Общая таблица: все участники заездов этапа ранжируются вместе.
      const resultsWithPersonalPoints = await this.buildStageResults({
        stages: stageEntries.map((stage) => stage.event),
        stageOrder,
        type,
        importanceLevel,
        pointsTable,
      });

      for (const result of resultsWithPersonalPoints) {
        allResultsWithPersonalPoints.push(result);
        const eventId = result.eventId;
        resultsCountByEventId.set(eventId, (resultsCountByEventId.get(eventId) ?? 0) + 1);
      }
    }

    // Удаление старых результатов текущего этапа серии и сохранение протоколов всех его заездов.
    await this.deleteOutdatedStageResults(stageOrder);

    if (allResultsWithPersonalPoints.length) {
      await StageResultModel.create(allResultsWithPersonalPoints);
    }

    // Изменение hasResults и resultsUpdatedAt для каждого заезда этапа.
    for (const stageEntry of stageEntries) {
      const eventId = eventIdByRef.get(String(stageEntry.event))!;
      await this.setResultsUpdateDateInSeries(
        stageOrder,
        resultsCountByEventId.get(eventId)! > 0,
        stageEntry.event
      );
    }

    return { seriesType: type };
  }

  /**
   * Пересчёт сегментных зачётов серии по сохранённым проездам сегментов.
   * Вызывается после обновления протокола этапа (результаты этапа обновились).
   */
  public async recalculateSegmentScoring(): Promise<void> {
    await new SeriesSegmentScoringService().recalculateSeries({ seriesId: this.seriesId });
  }

  /**
   * Расчёт одного протокола: для одного заезда или общей таблицы нескольких заездов.
   */
  private buildStageResults = async ({
    stages,
    stageOrder,
    type,
    importanceLevel,
    pointsTable,
  }: {
    stages: Types.ObjectId[];
    stageOrder: number;
    type: TSeriesType;
    importanceLevel?: TImportanceCoefficientsLevels;
    pointsTable: TRacePointsTable | null;
  }): Promise<TStageResult[]> => {
    const { stageResults: protocolsStageFromZwift, subgroupIdsInEvents } =
      await this.createProtocolsStageFromZwift({ stages, stageOrder });

    const resultsWithAgeAndFlag = await addAgeAndFlagNew(
      subgroupIdsInEvents,
      protocolsStageFromZwift
    );

    const categoryService = new SeriesCategoryService(this.seriesId);
    const resultsWithCategories = await categoryService.autoAssignRiderCategories({
      stageResults: resultsWithAgeAndFlag,
      stageOrder,
    });

    countFinishersForStageResults(resultsWithCategories);

    const resultsWithRank = await this.stageRanker.calculateRanking(
      resultsWithCategories,
      type
    );

    const resultsWithTimeClassification =
      await this.finishTimeClassification.set(resultsWithRank);

    const resultsWithFinalTime = FinalFinishTimeOnStage.set(resultsWithTimeClassification);

    const finishGaps = new FinishGaps();
    finishGaps.setGaps(resultsWithFinalTime, {
      getDuration: (r) => r.finalDurationInMilliseconds,
      getCategory: (r) => r.category,
      setGaps: (r, gaps) => {
        r.gapsInCategories = gaps;
      },
    });

    const stageRacePointsService = new StageRacePointsService();
    const resultsWithPoints = stageRacePointsService.calculateAndSetRacePoints({
      results: resultsWithFinalTime,
      importanceLevel,
    });

    return this.addPersonalPoints(resultsWithPoints, pointsTable);
  };

  /**
   * Пересчёт протоколов этапов серии после изменения категории, внесении штрафа,
   * дисквалификации участнику(ам).
   */
  public async recalculateStageProtocol(seriesId: string): Promise<void> {
    const {
      type,
      importanceLevel,
      racePointsTable,
      stages: stagesFromSeries,
    } = await this.getSeriesData();
    const separateOrders = new Set(
      stagesFromSeries
        .filter((stage) => stage.raceMode === 'separate')
        .map((stage) => stage.order)
    );

    const pointsTable = racePointsTable
      ? await new RacePointsTableService().getById(String(racePointsTable))
      : null;

    // Получение всех результатов этапов серии seriesId.
    const allStageResults =
      await this.stageResultRepository.getAllStageResultsBySeriesId(seriesId);

    // Группировка результатов по этапам и независимым заездам внутри этапа.
    const resultsByStageOrderMap = new Map<
      string,
      { order: number; eventId: number | null; isSeparate: boolean; results: TStageResult[] }
    >();

    for (const result of allStageResults) {
      const isSeparate = separateOrders.has(result.order);
      const eventId = isSeparate ? result.eventId ?? null : null;
      const key = isSeparate ? `${result.order}:${eventId ?? 'legacy'}` : `${result.order}:combined`;
      const group = resultsByStageOrderMap.get(key) ?? {
        order: result.order,
        eventId,
        isSeparate,
        results: [],
      };
      group.results.push(result);
      resultsByStageOrderMap.set(key, group);
    }

    const resultsByStageOrder = [...resultsByStageOrderMap.values()].sort(
      (a, b) => a.order - b.order || (a.eventId ?? 0) - (b.eventId ?? 0)
    );

    // Пересчёт протоколов этапов серии.
    for (const { order, eventId, isSeparate, results: resultsInStage } of resultsByStageOrder) {
      // Сортировка результатов и проставления ранкинга в каждой категории для этапа.
      const resultsWithRank = await this.stageRanker.calculateRanking(resultsInStage, type);

      // Добавление классификационного времени с учетом правила общее время на финише в определенном временном разрыве.
      const resultsWithTimeClassification =
        await this.finishTimeClassification.set(resultsWithRank);

      const resultsWithFinalTime = FinalFinishTimeOnStage.set(resultsWithTimeClassification);

      // Установка финишных гэпов (разрывов между участниками).
      const finishGaps = new FinishGaps();
      finishGaps.setGaps(resultsWithFinalTime, {
        getDuration: (r) => r.finalDurationInMilliseconds,
        getCategory: (r) => r.category,
        setGaps: (r, gaps) => {
          r.gapsInCategories = gaps;
        },
      });

      // Добавление очков за этап серии заездов.
      const stageRacePointsService = new StageRacePointsService();
      const resultsWithPoints = stageRacePointsService.calculateAndSetRacePoints({
        results: resultsWithFinalTime,
        importanceLevel,
      });

      const resultsWithPersonalPoints = this.addPersonalPoints(resultsWithPoints, pointsTable);

      // Удаление старых результатов этой группы (этап + заезд).
      if (!isSeparate) {
        await StageResultModel.deleteMany({ series: seriesId, order });
      } else if (eventId === null) {
        await StageResultModel.deleteMany({
          series: seriesId,
          order,
          eventId: { $exists: false },
        });
      } else {
        await StageResultModel.deleteMany({ series: seriesId, order, eventId });
      }

      // Сохранение обновленных результатов этапа серии.
      await StageResultModel.insertMany(resultsWithPersonalPoints);
    }
  }

  /**
   *
   * @param stageOrder - Номер этапа.
   * @param hasResults - Есть результаты на этапе.
   * @param eventRef - Ссылка на событие конкретного заезда этапа.
   */
  public async setResultsUpdateDateInSeries(
    stageOrder: number,
    hasResults: boolean,
    eventRef?: Types.ObjectId | number
  ): Promise<void> {
    const stageEventRef =
      typeof eventRef === 'number'
        ? (
            await ZwiftEvent.findOne({ id: eventRef }, { _id: true }).lean<{
              _id: Types.ObjectId;
            }>()
          )?._id
        : eventRef;

    // Изменение  hasResults и resultsUpdatedAt даты обновления результатов в данных этапа серии.
    await NSeriesModel.findOneAndUpdate(
      stageEventRef
        ? { _id: this.seriesId, 'stages.event': stageEventRef }
        : { _id: this.seriesId, 'stages.order': stageOrder },
      {
        $set: {
          'stages.$.resultsUpdatedAt': new Date(),
          'stages.$.hasResults': hasResults,
        },
      }
    );
  }

  /**
   * Добавление личных очков за место согласно таблице очков серии.
   */
  private addPersonalPoints(
    results: TStageResult[],
    pointsTable: TRacePointsTable | null
  ): TStageResult[] {
    if (!pointsTable) {
      return results;
    }

    const pointsByPlace = new Map(
      pointsTable.rules.map((rule) => [rule.place, rule.points])
    );
    const fallbackPoints = pointsTable.fallbackPoints ?? 0;

    return results.map((result) => {
      const place = result.rank?.category ?? 0;
      const personalPoints =
        !result.disqualification && place > 0
          ? pointsByPlace.get(place) ?? fallbackPoints
          : 0;

      return {
        ...result,
        points: {
          ...(result.points ?? {}),
          personalPoints,
        },
      };
    });
  }
}
