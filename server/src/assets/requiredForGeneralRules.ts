/**
 * Алгоритмы выбора обязательных этапов серии для генеральной классификации.
 * organizerIds — _id организаторов, за которыми закреплён алгоритм.
 */

export const REQUIRED_FOR_GENERAL_RULE_TYPES = ['oneOfPairs'] as const;

export type TRequiredForGeneralRuleType = (typeof REQUIRED_FOR_GENERAL_RULE_TYPES)[number];

export type TRequiredForGeneralRule = {
  id: TRequiredForGeneralRuleType;
  name: string; // Название для выбора в настройках серии.
  description: string;
  organizerIds: string[];
  pairs: number[][]; // Пары номеров этапов: для классификации достаточно завершить один этап каждой пары.
};

// _id организатора KOM-on.
const KOM_ON_ORGANIZER_ID = '65c716852b59c0bbe21b392d';

/**
 * Каталог алгоритмов выбора обязательных этапов.
 */
export const REQUIRED_FOR_GENERAL_RULES: TRequiredForGeneralRule[] = [
  {
    id: 'oneOfPairs',
    name: 'Один из пары этапов: 1/4, 2/5, 3/6',
    description:
      'Обязательны три этапа: один из пары 1 и 4, один из пары 2 и 5, один из пары 3 и 6.',
    organizerIds: [KOM_ON_ORGANIZER_ID],
    pairs: [
      [1, 4],
      [2, 5],
      [3, 6],
    ],
  },
];
