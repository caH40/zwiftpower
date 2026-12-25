import { categoriesForRankings as rankings } from '../../../assets/category.js';
import type { TRequiredForGeneralRuleType } from '../../../assets/requiredForGeneralRules.js';
import { FinishGaps } from '../../../utils/FinishGaps.js';
import { SeriesRepository } from '../../../repositories/Series.js';
import { AbstractBaseGCManager } from '../AbstractBaseGC.js';
import { createRidersResults, createStagesForRider } from '../utils.js';
import { getOrThrow } from '../../../utils/getOrThrow.js';
import { SeriesClassificationRepository } from '../../../repositories/SeriesClassification.js';
import { RequiredForGeneralRuleService } from '../requiredForGeneral/RequiredForGeneralRuleService.js';
import { getExcludedStageOrdersByBestResults } from '../requiredForGeneral/bestResults.js';

// types
import {
  TDisqualification,
  TSeriesStage,
  TSeriesType,
} from '../../../types/model.interface.js';
import {
  TAllStageOrders,
  TRaceSeriesCategories,
  TGCForSave,
} from '../../../types/types.interface.js';
import { TResponseService } from '../../../types/http.interface.js';
import { TGCRiderStage, TRidersResults } from '../../../types/series.types.js';

/**
 * Класс управления/создания генеральной классификации тура.
 */
export class TourGCManager extends AbstractBaseGCManager {
  private seriesRepository: SeriesRepository;
  private gcRepository: SeriesClassificationRepository = new SeriesClassificationRepository();
  private requiredForGeneralRuleService = new RequiredForGeneralRuleService();

  constructor(public seriesId: string) {
    super(seriesId);
    this.seriesRepository = new SeriesRepository();
  }

  /**
   * Пересчет всех итоговых таблиц.
   */
  public update = async (): Promise<TResponseService<null>> => {
    const seriesDB = await getOrThrow(
      this.seriesRepository.getStageIds(this.seriesId),
      `Серия с ID ${this.seriesId} не найдена.`
    );

    // Список обязательных этапов для расчета генеральной классификации, отфильтрованный от дублей.
    const stageOrders = this.getStageOrders(seriesDB.stages);

    // Группы обязательных этапов: по алгоритму серии или по карточкам этапов.
    const requiredStageGroups = this.requiredForGeneralRuleService.getRequiredStageGroups({
      rule: seriesDB.requiredForGeneralRule,
      organizerId: String(seriesDB.organizer),
      heldStageOrders: stageOrders.heldStageOrders,
      defaultRequiredStageOrders: stageOrders.requiredStageOrders,
    });

    // Для типа «Серия заездов» классификация строится по сумме очков.
    const isPoints = this.isPointsClassification(seriesDB.type);
    const requiredForGeneralRule = seriesDB.requiredForGeneralRule;

    // Группировка результатов по райдерам.
    const riderResults = await createRidersResults(this.seriesId);

    // Создание генеральной классификации серии заездов.
    const gc = this.createGC(
      riderResults,
      stageOrders,
      isPoints,
      requiredStageGroups,
      requiredForGeneralRule
    );

    // Установка финишных гэпов (разрывов между участниками).
    const finishGaps = new FinishGaps();
    finishGaps.setGaps(gc, {
      getDuration: (r) => r.totalTimeInMilliseconds,
      getCategory: (r) => r.finalCategory,
      setGaps: (r, gaps) => {
        r.gapsInCategories = gaps;
      },
    });

    // Удаление предыдущих данных по этой серии.
    await this.gcRepository.deleteMany(this.seriesId);

    // Сохранение в БД.
    await this.gcRepository.create(gc);

    // Изменение даты когда обновлялись результаты серии.
    await this.seriesRepository.updateResultModificationDate(this.seriesId);

    return {
      data: null,
      message: `Обновлена (создана) генеральная классификация серии заездов "${seriesDB.name}"`,
    };
  };

  /**
   * Создаёт генеральную классификацию серии заездов.
   * 1. Инициализация счетчиков.
   */
  private createGC = (
    ridersResults: TRidersResults,
    stageOrders: TAllStageOrders,
    isPoints: boolean,
    requiredStageGroups: number[][],
    requiredForGeneralRule?: TRequiredForGeneralRuleType | null
  ): TGCForSave[] => {
    // Преобразуем Map в массив и обрабатываем каждого райдера.
    const gc = [...ridersResults].map(([profileId, { results }]) => {
      // 1. Инициализация счетчиков.
      let totalFinishPoints = 0;
      let totalTimeInMilliseconds = 0;
      let totalElevationInMeters = 0;
      let totalDistanceInMeters = 0;
      let totalCalories = 0;
      const disqualification: Partial<TDisqualification> | null = {};

      // Номера этапов, которые райдер завершил (или по которым есть результат вне зачета ГК).
      const completedStageOrders: number[] = [];

      // В обязательной паре этапов при завершении обоих в зачёт идёт только лучший результат.
      const excludedStageOrders = getExcludedStageOrdersByBestResults({
        rule: requiredForGeneralRule,
        requiredStageGroups,
        scoringStageOrders: stageOrders.scoringStageOrders,
        results,
        isPoints,
      });

      // Расчет данных totalFinishPoints, totalTimeInMilliseconds и определение пропущенных обязательных этапов.
      for (const result of results) {
        const stageOrder = result.order;

        // Если результаты этапа не учитываются в генеральной классификации.
        const needCount = stageOrders.scoringStageOrders.includes(stageOrder);

        if (!needCount) {
          // Этап засчитывается как пройденный для обязательных этапов, даже если его результаты не в ГК.
          completedStageOrders.push(stageOrder);

          continue;
        }

        // Результат исключён из ГК (например, предыдущий этап после смены категории с текущего).
        if (!result.excludedFromGC && !excludedStageOrders.includes(stageOrder)) {
          // Суммируем очки за финиш.
          totalFinishPoints +=
            result.points?.personalPoints ?? result.points?.finishPoints ?? 0;

          // Суммируем общее время.
          totalTimeInMilliseconds += result.activityData.durationInMilliseconds || 0;
          totalDistanceInMeters += result.activityData.segmentDistanceInMeters || 0;
          totalElevationInMeters += result.activityData.elevationInMeters || 0;
          totalCalories += result.activityData.calories || 0;
        }

        // Учитываем только завершённые этапы.
        if (!result.disqualification) {
          completedStageOrders.push(stageOrder);
        } else {
          disqualification.label = result.disqualification.label;
          disqualification.reason = `${result.disqualification.reason}. Установлена на ${result.order} этапе`;
          disqualification.modifiedAt = result.disqualification.modifiedAt;
        }
      }

      // Создание списка этапов из серии заездов в которых участвовал райдер.
      const riderParticipationStages = createStagesForRider({
        allStageOrders: stageOrders.allStageOrders,
        results,
        excludedStageOrders,
      });

      // Группы обязательных этапов, которые райдер не завершил ни одним этапом из группы.
      const missedGroups = this.requiredForGeneralRuleService.getUnfinishedRequiredStageGroups(
        requiredStageGroups,
        completedStageOrders
      );

      // Если остались обязательные этапы, в которых не участвовали — дисквалификация.
      if (missedGroups.length > 0 && !disqualification?.label) {
        const sortedGroups = missedGroups
          .map((group) => [...group].sort((a, b) => a - b))
          .sort((a, b) => a[0] - b[0]);
        const isEveryGroupSingle = sortedGroups.every((group) => group.length === 1);
        disqualification.reason = isEveryGroupSingle
          ? `Не завершены обязательные этапы: ${sortedGroups.flat().join(', ')}.`
          : `Не завершены обязательные этапы: ${sortedGroups
              .map((group) => group.join(' или '))
              .join('; ')}.`;
        disqualification.label = 'MRS';
      }

      // const lastStageOrder = stageOrders.requiredStageOrders.sort((a, b) => b - a)[0];

      // Если нет — это ошибка в расчётах, и райдеру присваивается дисквалификация для дальнейшего разбирательства.
      const finalCategory = this.getFinalCategory(riderParticipationStages);

      // Если уже была дисквалификация по другой причине — не назначаем финальную категорию.
      // if (disqualification.status) {
      //   finalCategory = null;
      // }

      return {
        seriesId: this.seriesId,
        rank: null,
        profileId,
        finalCategory,
        totalFinishPoints,
        totalTimeInMilliseconds,
        stagesCompleted: new Set(completedStageOrders).size,
        totalDistanceInMeters,
        disqualification: disqualification?.label
          ? (disqualification as TDisqualification)
          : null,
        totalElevationInMeters,
        totalCalories,
        teamSquadAtRace: null,
        gapsInCategories: {
          category: null,
          absolute: null,
        },
        stages: riderParticipationStages,
      };
    });

    // Разделение результатов на не дисквалифицированные и дисквалифицированные.
    const { validResults, dsqResults } = gc.reduce(
      (acc, cur) => {
        if (cur.disqualification) {
          acc.dsqResults.push(cur);
        } else {
          acc.validResults.push(cur);
        }

        return acc;
      },
      { validResults: [] as TGCForSave[], dsqResults: [] as TGCForSave[] }
    );

    // Присвоение ранкинга для каждого участника;
    const resultsWithRanks = this.setCategoryRanks(validResults, isPoints);

    return [...resultsWithRanks, ...dsqResults];
  };

  /**
   * Сортировка результатов и установка ранкинга в результатах для каждой категории.
   */
  private setCategoryRanks(results: TGCForSave[], isPoints = false): TGCForSave[] {
    if (!results.length) {
      return [];
    }

    const resultsSorted = results.toSorted((a, b) =>
      isPoints
        ? b.totalFinishPoints - a.totalFinishPoints ||
          a.totalTimeInMilliseconds - b.totalTimeInMilliseconds
        : a.totalTimeInMilliseconds - b.totalTimeInMilliseconds
    );

    const categoriesForRankings = { ...rankings };

    return resultsSorted.map((result) => {
      // Если по какой то причине не определена категория райдера, то есть показал результат, не дисквалифицирован, но нет категории.
      if (!result.finalCategory) {
        result.rank = null;

        if (!result.disqualification) {
          result.disqualification = {
            reason: 'Не определена категория в Серии!',
            label: 'UNC',
          };
        }

        return result;
      }

      // Присвоение финишного места в категории и увеличение соответствующего счетчика.
      result.rank = { category: categoriesForRankings[result.finalCategory] ?? 0, absolute: 0 };
      categoriesForRankings[result.finalCategory]++;

      // Присвоение финишного места в абсолюте и увеличение соответствующего счетчика.
      result.rank.absolute = categoriesForRankings['absolute'] ?? 0;
      categoriesForRankings['absolute']++;
      return result;
    });
  }

  /**
   * Происходит перебор завершенных этапов с конца и первая категория не null будет
   * категорией в Главном зачете.
   */
  private getFinalCategory = (
    stages: TGCRiderStage[]
    // lastStageOrder: number
  ): TRaceSeriesCategories | null => {
    // Если этапов нет, возвращаем null.
    if (stages.length === 0) {
      return null;
    }

    // Категория берется из последнего завершенного и обязательного этапа для райдера.
    // const lastStage = stages.find(({ stageOrder }) => stageOrder === lastStageOrder);

    const sortedStages = stages.toSorted((a, b) => b.stageOrder - a.stageOrder);

    for (const stage of sortedStages) {
      if (stage.category !== null) {
        return stage.category;
      }
    }

    // Нет ни одного результата на этапе Серии. FIXME: заранее фильтровать от райдеров, которые не проехали ни одного этапа. Для корректного отображения информации о дисквалификации. Проверка на firstCategory === null временная.
    return null;
  };

  /**
   * Получение всех и обязательных этапов для ГК номеров.
   */
  private getStageOrders = (stages: TSeriesStage[]): TAllStageOrders => {
    // Список всех обязательных этапов, результаты которых учитываются для расчета генеральной классификации, отфильтрованный от дублей.
    const { allStageOrders, scoringStageOrders, requiredStageOrders, heldStageOrders } =
      stages.reduce<TAllStageOrders>(
        (acc, cur) => {
          // Этап состоялся — по нему уже есть результаты.
          if (cur.hasResults && !acc.heldStageOrders.includes(cur.order)) {
            acc.heldStageOrders.push(cur.order);
          }

          // Этап обязательный
          // Если уже не добавлен в scoringStageOrders
          // Уже есть результаты этапа (хотя бы первых участников)
          if (
            cur.includeResults &&
            !acc.scoringStageOrders.includes(cur.order) &&
            cur.hasResults
          ) {
            acc.scoringStageOrders.push(cur.order);
          }

          if (!acc.allStageOrders.includes(cur.order)) {
            acc.allStageOrders.push(cur.order);
          }

          if (
            !acc.requiredStageOrders.includes(cur.order) &&
            cur.requiredForGeneral &&
            cur.hasResults
          ) {
            acc.requiredStageOrders.push(cur.order);
          }

          return acc;
        },
        {
          requiredStageOrders: [],
          allStageOrders: [],
          scoringStageOrders: [],
          heldStageOrders: [],
        }
      );

    allStageOrders.sort((a, b) => a - b);

    return { requiredStageOrders, allStageOrders, scoringStageOrders, heldStageOrders };
  };

  /**
   * Тип классификации: по очкам или по времени.
   */
  protected isPointsClassification(seriesType: TSeriesType): boolean {
    return seriesType === 'series';
  }
}
