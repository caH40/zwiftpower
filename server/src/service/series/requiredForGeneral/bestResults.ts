import type { TStagesResultsForGC } from '../../../types/mongodb-response.types.js';
import type { TRequiredForGeneralRuleType } from '../../../assets/requiredForGeneralRules.js';

type TStageTotal = {
  finishPoints: number;
  durationInMilliseconds: number;
};

type TBestResultsParams = {
  rule?: TRequiredForGeneralRuleType | null;
  requiredStageGroups: number[][];
  scoringStageOrders: number[];
  results: TStagesResultsForGC[];
  isPoints: boolean;
};

const getFinishPoints = (result: TStagesResultsForGC): number =>
  result.points?.personalPoints ?? result.points?.finishPoints ?? 0;

/**
 * Сравнение итогов этапов для выбора лучшего в паре.
 * В классификации по очкам важнее очки, при равенстве — меньшее время.
 * В классификации по времени важнее время, при равенстве — больше очков.
 */
const isBetterStage = (candidate: TStageTotal, current: TStageTotal, isPoints: boolean): boolean => {
  if (isPoints) {
    if (candidate.finishPoints !== current.finishPoints) {
      return candidate.finishPoints > current.finishPoints;
    }

    return candidate.durationInMilliseconds < current.durationInMilliseconds;
  }

  if (candidate.durationInMilliseconds !== current.durationInMilliseconds) {
    return candidate.durationInMilliseconds < current.durationInMilliseconds;
  }

  return candidate.finishPoints > current.finishPoints;
};

/**
 * Номера этапов, результаты которых не идут в ГК, так как из обязательной группы
 * райдер завершил все этапы и учитывается только лучший результат.
 *
 * Результаты, уже исключённые из ГК (например, после смены категории), не участвуют
 * в выборе лучшего и повторно не исключаются. Если в обязательной группе завершён
 * только один этап, он продолжает идти в зачёт.
 */
export function getExcludedStageOrdersByBestResults({
  rule,
  requiredStageGroups,
  scoringStageOrders,
  results,
  isPoints,
}: TBestResultsParams): number[] {
  // Выбор лучшего результата из пары — часть только алгоритма oneOfPairs.
  if (rule !== 'oneOfPairs') {
    return [];
  }

  const groupedStageOrders = new Set(
    requiredStageGroups.filter((group) => group.length > 1).flat()
  );

  if (!groupedStageOrders.size) {
    return [];
  }

  const completedStageOrders = new Set<number>();
  const stageTotals = new Map<number, TStageTotal>();

  for (const result of results) {
    const stageOrder = result.order;

    if (!groupedStageOrders.has(stageOrder) || result.disqualification) {
      continue;
    }

    completedStageOrders.add(stageOrder);

    if (result.excludedFromGC || !scoringStageOrders.includes(stageOrder)) {
      continue;
    }

    const total = stageTotals.get(stageOrder) ?? {
      finishPoints: 0,
      durationInMilliseconds: 0,
    };

    total.finishPoints += getFinishPoints(result);
    total.durationInMilliseconds += result.activityData.durationInMilliseconds || 0;
    stageTotals.set(stageOrder, total);
  }

  const excludedStageOrders = new Set<number>();

  for (const group of requiredStageGroups) {
    if (group.length < 2 || !group.every((order) => completedStageOrders.has(order))) {
      continue;
    }

    const eligibleStageOrders = group.filter((order) => stageTotals.has(order));

    if (eligibleStageOrders.length < 2) {
      continue;
    }

    const bestStageOrder = eligibleStageOrders.reduce((bestOrder, stageOrder) =>
      isBetterStage(
        stageTotals.get(stageOrder)!,
        stageTotals.get(bestOrder)!,
        isPoints
      )
        ? stageOrder
        : bestOrder
    );

    for (const stageOrder of eligibleStageOrders) {
      if (stageOrder !== bestStageOrder) {
        excludedStageOrders.add(stageOrder);
      }
    }
  }

  return [...excludedStageOrders].sort((a, b) => a - b);
}
