import cn from 'classnames';

import {
  finishTimeLimitOnStageOptions,
  riderCategoryRuleOptions,
  seriesTypes,
} from '../../assets/options';

import styles from './SeriesSettings.module.css';

/**
 * Получение названия значения из списка options.
 */
const getOptionName = (options, value) =>
  options.find((option) => option.value === value)?.name ?? null;

/**
 * Признак наличия загруженного изображения.
 */
const hasImage = (urls) => Boolean(urls && Object.keys(urls).length);

/**
 * Признак заполнения текстового поля.
 */
const hasText = (value) => typeof value === 'string' && value.trim().length > 0;

/**
 * Краткая сводка всех настроек серии.
 * @param {Object} props - Пропсы компонента.
 * @param {Object} props.series - Данные серии организатора или публичной серии.
 * @param {'header' | 'page'} [props.variant] - Вариант оформления.
 */
function SeriesSettings({ series, variant = 'page' }) {
  if (!series) {
    return null;
  }

  const stagesCount = new Set((series.stages ?? []).map(({ order }) => order)).size;
  const typeLabel = getOptionName(seriesTypes, series.type) ?? series.type ?? 'Не указан';
  const categoryRuleLabel = getOptionName(
    riderCategoryRuleOptions,
    series.riderCategoryRule
  );
  const requiredRuleLabel = series.requiredForGeneralRule
    ? series.requiredForGeneralRuleName ?? series.requiredForGeneralRule
    : 'По карточкам этапов';

  const limitPercent = Number(series.finishTimeLimitOnStage?.percentageFromLeader) || 0;
  const hasLimit = limitPercent > 0;
  const limitEnforcementLabel = getOptionName(
    finishTimeLimitOnStageOptions,
    series.finishTimeLimitOnStage?.enforcement
  );
  const timeGap = Number(series.timeGapThresholdSeconds) || 0;

  const isPointsSeries = series.type === 'series';
  const pointsTableLabel = series.racePointsTableName
    ? series.racePointsTableName
    : series.racePointsTable
      ? 'Назначена'
      : null;

  const groups = [
    {
      id: 'main',
      title: 'Основные',
      items: [
        { label: 'Тип серии', value: typeLabel },
        { label: 'Этапов', value: stagesCount },
        {
          label: 'Генеральная классификация',
          value: series.hasGeneral ? 'Включена' : 'Отключена',
          muted: !series.hasGeneral,
        },
        {
          label: 'Командный зачёт',
          value: series.hasTeams ? 'Включён' : 'Отключён',
          muted: !series.hasTeams,
        },
        {
          label: 'Серия завершена',
          value: series.isFinished ? 'Да' : 'Нет',
          muted: !series.isFinished,
        },
        {
          label: 'Таблица очков личного зачёта',
          value: isPointsSeries ? pointsTableLabel ?? 'Не выбрана' : 'Не используется',
          muted: !isPointsSeries || !pointsTableLabel,
        },
      ],
    },
    {
      id: 'categories',
      title: 'Категории и обязательные этапы',
      items: [
        {
          label: 'Правило пересчёта ГК при изменении категории',
          value: categoryRuleLabel ?? 'Не задано',
          muted: !categoryRuleLabel,
        },
        { label: 'Обязательные этапы', value: requiredRuleLabel },
      ],
    },
    {
      id: 'limits',
      title: 'Лимиты на этапах',
      items: [
        {
          label: 'Лимит финишного времени',
          value: hasLimit ? `${limitPercent}% от времени лидера` : 'Не установлен',
          muted: !hasLimit,
        },
        {
          label: 'Дисквалификация при превышении лимита',
          value: hasLimit ? limitEnforcementLabel ?? 'Не задано' : 'Не применяется',
          muted: !hasLimit || !limitEnforcementLabel,
        },
        {
          label: 'Разрыв для одинакового времени',
          value: timeGap > 0 ? `${timeGap} сек` : 'Не применяется',
          muted: timeGap <= 0,
        },
      ],
    },
    {
      id: 'materials',
      title: 'Материалы и описания',
      items: [
        {
          label: 'Логотип',
          value: hasImage(series.logoUrls) ? 'Загружен' : 'Не загружен',
          muted: !hasImage(series.logoUrls),
        },
        {
          label: 'Постер',
          value: hasImage(series.posterUrls) ? 'Загружен' : 'Не загружен',
          muted: !hasImage(series.posterUrls),
        },
        {
          label: 'Короткое описание',
          value: hasText(series.mission) ? 'Заполнено' : 'Не заполнено',
          muted: !hasText(series.mission),
        },
        {
          label: 'Описание',
          value: hasText(series.description) ? 'Заполнено' : 'Не заполнено',
          muted: !hasText(series.description),
        },
        {
          label: 'Правила',
          value: hasText(series.rules) ? 'Заполнено' : 'Не заполнено',
          muted: !hasText(series.rules),
        },
        {
          label: 'Призы',
          value: hasText(series.prizes) ? 'Заполнено' : 'Не заполнено',
          muted: !hasText(series.prizes),
        },
      ],
    },
  ];

  // Материалы и описания нужны в шапке редактирования, но не на публичной странице.
  const visibleGroups =
    variant === 'page' ? groups.filter((group) => group.id !== 'materials') : groups;

  return (
    <div className={cn(styles.settings, styles[variant])}>
      {visibleGroups.map((group) => (
        <section className={styles.group} key={group.id}>
          <h4 className={styles.groupTitle}>{group.title}</h4>
          <dl className={styles.list}>
            {group.items.map((item) => (
              <div className={styles.item} key={item.label}>
                <dt className={styles.label}>{item.label}</dt>
                <dd
                  className={cn(styles.value, {
                    [styles.muted]: item.muted,
                  })}
                >
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

export default SeriesSettings;
