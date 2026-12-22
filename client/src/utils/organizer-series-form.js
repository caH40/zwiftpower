import {
  finishTimeLimitOnStageOptions,
  riderCategoryRuleOptions,
  seriesTypes,
} from '../assets/options';

import { getTimerLocal } from './date-local';

export const ORGANIZER_SERIES_SECTION_KEY = '__zp_organizer-series-section';
export const UNSAVED_SERIES_CHANGES_MESSAGE =
  'В форме есть несохранённые изменения. Покинуть страницу?';

export const ADDITIONAL_SERIES_FIELDS = new Set([
  'riderCategoryRule',
  'requiredForGeneralRule',
  'finishTimeLimitOnStage',
  'timeGapThresholdSeconds',
]);

export const MEDIA_SERIES_FIELDS = new Set([
  'logoFile',
  'posterFile',
  'mission',
  'description',
  'rules',
  'prizes',
]);

const FIELD_DEFINITIONS = [
  { key: 'name', label: 'Название', type: 'text' },
  { key: 'dateStart', label: 'Дата старта', type: 'date' },
  { key: 'dateEnd', label: 'Дата завершения', type: 'date' },
  { key: 'type', label: 'Тип серии заездов', type: 'option', options: seriesTypes },
  { key: 'hasGeneral', label: 'Отображение итоговых таблиц', type: 'boolean' },
  { key: 'hasTeams', label: 'Наличие команд', type: 'boolean' },
  { key: 'isFinished', label: 'Серия завершена', type: 'boolean' },
  { key: 'racePointsTable', label: 'Таблица очков личного зачёта', type: 'pointsTable' },
  {
    key: 'riderCategoryRule',
    label: 'Правило пересчёта ГК при изменении категории',
    type: 'option',
    options: riderCategoryRuleOptions,
  },
  {
    key: 'requiredForGeneralRule',
    label: 'Алгоритм выбора обязательных этапов',
    type: 'requiredRule',
  },
  {
    key: 'finishTimeLimitOnStage.percentageFromLeader',
    label: 'Лимит финишного времени от лидера',
    type: 'number',
    unit: ' %',
  },
  {
    key: 'finishTimeLimitOnStage.enforcement',
    label: 'Метод установки дисквалификации при лимите времени',
    type: 'option',
    options: finishTimeLimitOnStageOptions,
  },
  {
    key: 'timeGapThresholdSeconds',
    label: 'Порог разрыва для правила одинакового времени',
    type: 'number',
    unit: ' с',
  },
  { key: 'logoFile', label: 'Логотип', type: 'file' },
  { key: 'posterFile', label: 'Постер', type: 'file' },
  { key: 'mission', label: 'Короткое описание', type: 'text' },
  { key: 'description', label: 'Описание', type: 'text' },
  { key: 'rules', label: 'Правила', type: 'text' },
  { key: 'prizes', label: 'Призы', type: 'text' },
];

/**
 * Получение сохранённой группы полей (Основные/Дополнительные/Изображения и описания).
 * @returns {'main' | 'additional' | 'media'}
 */
export const getStoredSeriesSection = () => {
  const section = localStorage.getItem(ORGANIZER_SERIES_SECTION_KEY);

  return ['main', 'additional', 'media'].includes(section) ? section : 'main';
};

/**
 * Сохранение выбранной группы полей.
 * @param {'main' | 'additional' | 'media'} section
 */
export const setStoredSeriesSection = (section) => {
  localStorage.setItem(ORGANIZER_SERIES_SECTION_KEY, section);
};

/**
 * Определение группы поля для переключения вкладки при ошибке валидации.
 * @param {string} fieldName
 * @returns {'main' | 'additional' | 'media'}
 */
export const getSeriesFieldSection = (fieldName) => {
  const [rootField] = String(fieldName).split('.');

  if (MEDIA_SERIES_FIELDS.has(rootField)) {
    return 'media';
  }

  return ADDITIONAL_SERIES_FIELDS.has(rootField) ? 'additional' : 'main';
};

const getValueByPath = (values, path) =>
  path.split('.').reduce((value, key) => value?.[key], values);

const normalizeValue = (value) => {
  if (value === null || value === undefined) {
    return '';
  }

  return typeof value === 'boolean' ? String(value) : String(value).trim();
};

const formatText = (value, maxLength = 90) => {
  const text = value === null || value === undefined ? '' : String(value);
  if (!text) {
    return '—';
  }

  return text.length > maxLength ? `${text.slice(0, maxLength - 3)}...` : text;
};

const getOptionName = (options, value) =>
  options.find((option) => option.value === value)?.name || value || '—';

/**
 * Описание изменений полей формы для подтверждения сохранения.
 * @param {{
 *   initialValues: Object,
 *   currentValues: Object,
 *   pointsTables?: Array,
 *   requiredForGeneralRules?: Array,
 * }} params
 * @returns {Array<{ key: string, label: string, oldValue: string, newValue: string }>}
 */
export const getSeriesFormChanges = ({
  initialValues,
  currentValues,
  pointsTables = [],
  requiredForGeneralRules = [],
}) => {
  const changes = [];

  for (const field of FIELD_DEFINITIONS) {
    const oldRawValue = getValueByPath(initialValues, field.key);
    const newRawValue = getValueByPath(currentValues, field.key);

    if (field.type === 'file') {
      if (newRawValue) {
        changes.push({
          key: field.key,
          label: field.label,
          oldValue: '—',
          newValue: 'Новый файл',
        });
      }
      continue;
    }

    if (normalizeValue(oldRawValue) === normalizeValue(newRawValue)) {
      continue;
    }

    const formatValue = (value) => {
      switch (field.type) {
        case 'boolean':
          return value ? 'Да' : 'Нет';
        case 'date':
          return value ? getTimerLocal(value) : '—';
        case 'option':
          return getOptionName(field.options, value);
        case 'pointsTable':
          return (
            pointsTables.find((table) => String(table._id) === String(value))?.name ||
            value ||
            '—'
          );
        case 'requiredRule':
          return (
            requiredForGeneralRules.find((rule) => rule.id === value)?.name ||
            value ||
            'По карточкам этапов'
          );
        case 'number':
          return value === null || value === undefined || value === ''
            ? '—'
            : `${value}${field.unit || ''}`;
        default:
          return formatText(value);
      }
    };

    changes.push({
      key: field.key,
      label: field.label,
      oldValue: formatValue(oldRawValue),
      newValue: formatValue(newRawValue),
    });
  }

  return changes;
};

/**
 * Пересчёты, которые запускаются на сервере после сохранения изменений.
 * @param {Array<{ key: string }>} changes
 * @returns {string[]}
 */
export const getSeriesRecalculationMessages = (changes) => {
  const changedKeys = new Set(changes.map(({ key }) => key));
  const messages = [];

  if (changedKeys.has('riderCategoryRule')) {
    messages.push(
      'Пересчёт категорий участников, протоколов этапов, генеральной классификации и рейтинга команд.'
    );
  }

  if (changedKeys.has('requiredForGeneralRule')) {
    messages.push('Пересчёт генеральной классификации.');
  }

  return messages;
};
