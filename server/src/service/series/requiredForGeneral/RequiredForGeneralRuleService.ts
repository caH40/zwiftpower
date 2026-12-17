import type { Types } from 'mongoose';

import {
  REQUIRED_FOR_GENERAL_RULES,
  TRequiredForGeneralRule,
  TRequiredForGeneralRuleType,
} from '../../../assets/requiredForGeneralRules.js';

export type TRequiredForGeneralRuleOption = {
  id: TRequiredForGeneralRuleType;
  name: string;
  description: string;
};

export type TRequiredStageGroupsParams = {
  rule?: TRequiredForGeneralRuleType | null; // Выбранный в серии алгоритм; не задан — по карточкам этапов.
  organizerId: Types.ObjectId | string;
  heldStageOrders: number[]; // Номера этапов, по которым уже есть результаты (этапы состоялись).
  defaultRequiredStageOrders: number[]; // Обязательные этапы из карточек этапов.
};

/**
 * Сервис проверки и расчета алгоритмов выбора обязательных этапов серии.
 */
export class RequiredForGeneralRuleService {
  /**
   * Алгоритмы выбора обязательных этапов, закреплённые за организатором.
   */
  public getAvailableRules(organizerId: Types.ObjectId | string): TRequiredForGeneralRuleOption[] {
    return REQUIRED_FOR_GENERAL_RULES.filter(({ organizerIds }) =>
      organizerIds.includes(String(organizerId))
    ).map(({ id, name, description }) => ({ id, name, description }));
  }

  /**
   * Проверка выбранного алгоритма: существует и закреплён за организатором серии.
   */
  public validate(
    rule: TRequiredForGeneralRuleType | null | undefined,
    organizerId: Types.ObjectId | string
  ): void {
    if (!rule) {
      return;
    }

    const ruleDefinition = this.getRuleDefinition(rule);

    if (!ruleDefinition.organizerIds.includes(String(organizerId))) {
      throw new Error(
        `Алгоритм выбора обязательных этапов "${ruleDefinition.name}" не закреплён за организатором серии.`
      );
    }
  }

  /**
   * Расчет обязательных этапов по выбранному алгоритму.
   * Возвращает группы номеров этапов, хотя бы один из которых должен быть завершён райдером.
   * Если алгоритм не выбран, каждый обязательный этап из карточки этапа — отдельная группа.
   */
  public getRequiredStageGroups({
    rule,
    organizerId,
    heldStageOrders,
    defaultRequiredStageOrders,
  }: TRequiredStageGroupsParams): number[][] {
    if (!rule) {
      return defaultRequiredStageOrders.map((order) => [order]);
    }

    this.validate(rule, organizerId);
    const ruleDefinition = this.getRuleDefinition(rule);

    // Пара становится обязательной только после того, как состоялись все её этапы.
    // Пока альтернативный этап ещё не проходил, пропуск уже прошедшего этапа не наказывается.
    return ruleDefinition.pairs.filter((pair) =>
      pair.every((order) => heldStageOrders.includes(order))
    );
  }

  /**
   * Группы обязательных этапов, которые райдер не завершил ни одним этапом.
   */
  public getUnfinishedRequiredStageGroups(
    requiredStageGroups: number[][],
    completedStageOrders: number[]
  ): number[][] {
    return requiredStageGroups.filter(
      (group) => !group.some((order) => completedStageOrders.includes(order))
    );
  }

  /**
   * Определение алгоритма по его коду.
   */
  private getRuleDefinition(rule: TRequiredForGeneralRuleType): TRequiredForGeneralRule {
    const ruleDefinition = REQUIRED_FOR_GENERAL_RULES.find(({ id }) => id === rule);

    if (!ruleDefinition) {
      throw new Error(`Неизвестный алгоритм выбора обязательных этапов: "${rule}".`);
    }

    return ruleDefinition;
  }
}
