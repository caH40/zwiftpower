import { StageResultRepository } from '../../../repositories/StageResult.js';

// types
import { TRiderCategoryRuleType } from '../../../types/series.types.js';
import { TRaceSeriesCategories } from '../../../types/types.interface.js';

type Params = {
  stageResultId: string;
  moderator?: string;
  value: TRaceSeriesCategories | null;
  reason?: string;
};

export class RiderCategoryRuleProcessor {
  private handlers: Map<TRiderCategoryRuleType, () => Promise<void>>;
  private stageResultRepository: StageResultRepository;

  constructor(
    private readonly seriesId: string,
    private readonly dataForModifyCategory: Params
  ) {
    this.handlers = new Map();
    this.initHandlers();
    this.stageResultRepository = new StageResultRepository();
  }

  /**
   * Инициализация обработчиков правил.
   */
  private initHandlers = (): void => {
    this.handlers.set('recalculationAll', this.handleRecalculationAll);
    this.handlers.set('stepChange', this.handleStepChange);
  };

  /**
   * Запуск обработчика по типу правила.
   */
  public async execute(ruleType: TRiderCategoryRuleType): Promise<void> {
    const handler = this.handlers.get(ruleType);

    if (!handler) {
      throw new Error(`Нет обработчика для правила riderCategoryRule: "${ruleType}"`);
    }

    await handler();
  }

  /**
   * Найти все результаты этапов данного райдера в текущей серии seriesId.
   * Изменить во всех результатах категорию на новую.
   */
  private handleRecalculationAll = async (): Promise<void> => {
    const { results, modifiedStageOrder, previousCategory } =
      await this.getAllRiderResults();

    const reason = `Категория райдера была изменена на этапе №${modifiedStageOrder}. Согласно правилам серии, обновление категории распространено на все завершённые этапы.`;

    const modifiedCategory = {
      value: this.dataForModifyCategory.value,
      previousCategory: previousCategory ?? null,
      stageOrder: modifiedStageOrder,
      moderator: this.dataForModifyCategory.moderator,
      modifiedAt: new Date(),
      reason: this.dataForModifyCategory.reason || reason,
    };

    // Изменение категории у райдера во всех завершенных этапах.
    await this.stageResultRepository.changeRiderCategoryInStages(
      results.map(({ id }) => id),
      modifiedCategory
    );
  };

  /**
   * Категория изменяется на текущем и последующих этапах.
   * Предыдущие этапы не меняются, их результаты исключаются из ГК, но остаются в командном рейтинге.
   */
  private handleStepChange = async (): Promise<void> => {
    const { results, modifiedStageOrder, previousCategory } =
      await this.getAllRiderResults();

    const currentResultIds = results
      .filter(({ stageOrder }) => stageOrder === modifiedStageOrder)
      .map(({ id }) => id);
    const nextResultIds = results
      .filter(({ stageOrder }) => stageOrder > modifiedStageOrder)
      .map(({ id }) => id);
    const previousResultIds = results
      .filter(({ stageOrder }) => stageOrder < modifiedStageOrder)
      .map(({ id }) => id);

    const reason = `Категория райдера была изменена на этапе №${modifiedStageOrder}. Согласно правилам серии, с текущего этапа результаты учитываются в ГК, предыдущие результаты не учитываются в ГК.`;

    const modifiedCategory = {
      value: this.dataForModifyCategory.value,
      previousCategory: previousCategory ?? null,
      stageOrder: modifiedStageOrder,
      moderator: this.dataForModifyCategory.moderator,
      modifiedAt: new Date(),
      reason: this.dataForModifyCategory.reason || reason,
    };

    // Текущий этап: новая категория для классификации, но в заезде райдер выступал
    // в категории предыдущего этапа.
    // Последующие этапы: райдер будет классифицирован по новой категории.
    // Протоколы этапов пересчитываются после изменения категории.
    if (currentResultIds.length) {
      await this.stageResultRepository.changeRiderCategoryInStages(
        currentResultIds,
        modifiedCategory,
        previousCategory ?? null
      );
    }

    if (nextResultIds.length) {
      await this.stageResultRepository.changeRiderCategoryInStages(
        nextResultIds,
        modifiedCategory,
        this.dataForModifyCategory.value
      );
    }

    // Предыдущие этапы: очки остаются в протоколах и командном рейтинге, но не идут в личную ГК.
    if (previousResultIds.length) {
      await this.stageResultRepository.setExcludedFromGC(previousResultIds, true);
    }
  };

  /**
   * Получение всех результатов райдера, у которого изменяется категория.
   * Возвращает список всех этапов (с id результатов и их порядковыми номерами)
   * и номер этапа, в котором модератор вносит исходное изменение.
   */
  public async getAllRiderResults(): Promise<{
    results: { id: string; stageOrder: number }[];
    modifiedStageOrder: number;
    previousCategory: TRaceSeriesCategories | null;
  }> {
    const stageResultId = this.dataForModifyCategory.stageResultId;

    // Получем zwiftId и номер этапа в котором производиться первоначальное изменение категории.
    const resultDB = await this.stageResultRepository.getZwiftIdAndStageOrder(stageResultId);

    if (!resultDB) {
      throw new Error(
        `Не найден результат "${stageResultId}", в котором изменяется категория у райдера`
      );
    }

    const resultsDB = await this.stageResultRepository.getIdAndStageOrderFromSeries(
      resultDB.profileId,
      this.seriesId
    );

    const results = resultsDB.map(({ _id, order }) => ({
      id: _id.toString(),
      stageOrder: order,
    }));

    const sameStageResult = resultsDB.find(
      ({ order, modifiedCategory }) =>
        order === resultDB.order && modifiedCategory?.stageOrder === resultDB.order
    );
    const previousStageResult = resultsDB
      .filter(({ order }) => order < resultDB.order)
      .sort((a, b) => b.order - a.order)[0];
    const previousCategory =
      sameStageResult?.modifiedCategory?.previousCategory !== undefined
        ? sameStageResult.modifiedCategory.previousCategory
        : (previousStageResult?.category ??
          resultDB.categoryInRace ??
          resultDB.category ??
          null);

    return {
      results,
      modifiedStageOrder: resultDB.order,
      previousCategory,
    };
  }
}
