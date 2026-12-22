import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { useFormOrganizerSeries } from '../../../hook/useFormOrganizerSeries';
import { getDateTimeStart } from '../../../utils/date-local';
import { convertToKBytes, convertToMBytes } from '../../../utils/bytes';
import {
  finishTimeLimitOnStageOptions,
  riderCategoryRuleOptions,
  seriesTypes,
} from '../../../assets/options';
import TextAreaRFH from '../TextArea/TextAreaRFH';
import CheckboxRFH from '../Checkbox/CheckboxRFH';
import SelectWithRHF from '../SelectWithRHF/SelectWithRHF';
import Button from '../Button/Button';
import InputAuth from '../InputAuth/InputAuth';
import BlockUploadImage from '../../BlockUploadImage/BlockUploadImage';
import { myAxios } from '../../../api/axios';
import SeriesSaveConfirm from '../SeriesSaveConfirm/SeriesSaveConfirm';
import { getButtonClasses } from '../../../utils/buttonClasses';
import {
  getSeriesFieldSection,
  getSeriesFormChanges,
  getSeriesRecalculationMessages,
  getStoredSeriesSection,
  setStoredSeriesSection,
  UNSAVED_SERIES_CHANGES_MESSAGE,
} from '../../../utils/organizer-series-form';
import buttonStyles from '../Filters/ButtonForFilter/ButtonForFilter.module.css';

import styles from './FormOrganizerSeriesCreate.module.css';

// Сегодняшняя дата для инициализации в формате dd-mm-yyyy.
const dateNow = getDateTimeStart(new Date().toISOString()).date;
const defaultFinishTimeLimitOnStage = {
  percentageFromLeader: 0,
  enforcement: 'manual',
};

const sectionItems = [
  { id: 'main', name: 'Основные' },
  { id: 'additional', name: 'Дополнительные' },
  { id: 'media', name: 'Изображения и описания' },
];

/**
 * Форма изменения данных организатора (описание, лого, изображение и т.д...).
 */
export default function FormOrganizerSeriesCreate({
  isCreating,

  seriesOne: {
    dateStart,
    dateEnd,
    name,
    logoUrls,
    posterUrls,
    mission,
    rules,
    prizes,
    description,
    hasGeneral,
    hasTeams,
    isFinished,
    riderCategoryRule,
    requiredForGeneralRule,
    type,
    finishTimeLimitOnStage,
    timeGapThresholdSeconds,
    racePointsTable,
    _id: seriesId,
  },
  loading,
  setTrigger,
}) {
  const initialFormValues = {
    dateStart: isCreating ? dateNow : getDateTimeStart(dateStart).date,
    dateEnd: isCreating ? dateNow : getDateTimeStart(dateEnd).date,
    name,
    description,
    mission,
    rules,
    prizes,
    hasGeneral,
    hasTeams,
    isFinished,
    type,
    riderCategoryRule,
    requiredForGeneralRule: requiredForGeneralRule ?? '',
    finishTimeLimitOnStage: finishTimeLimitOnStage ?? defaultFinishTimeLimitOnStage,
    timeGapThresholdSeconds: timeGapThresholdSeconds ?? 0,
    racePointsTable: racePointsTable ?? '',
  };

  const {
    register,
    handleSubmit,
    reset,
    control,
    getValues,
    setValue,
    clearErrors,
    watch,
    trigger,
    formState: { errors, isDirty },
  } = useForm({
    mode: 'all',
    values: initialFormValues,
    defaultValues: {
      logoFile: null,
      posterFile: null,
      finishTimeLimitOnStage: defaultFinishTimeLimitOnStage,
      timeGapThresholdSeconds: 0,
    },
  });

  const {
    onSubmit,
    resetImage,
    loadingForm,
    logoSrcState,
    posterSrcState,
    setLogoSrcState,
    setPosterSrcState,
  } = useFormOrganizerSeries({
    isCreating,
    seriesId,
    reset,
    setTrigger,
    logoUrls,
    posterUrls,
  });

  const [pointsTables, setPointsTables] = useState([]);
  const [loadingPointsTables, setLoadingPointsTables] = useState(true);
  const [requiredForGeneralRules, setRequiredForGeneralRules] = useState([]);
  const [loadingRequiredForGeneralRules, setLoadingRequiredForGeneralRules] = useState(true);
  const [activeSection, setActiveSection] = useState(getStoredSeriesSection);
  const [isSaveConfirmOpen, setIsSaveConfirmOpen] = useState(false);
  const [pendingFormData, setPendingFormData] = useState(null);
  const [pendingChanges, setPendingChanges] = useState([]);
  const [pendingRecalculations, setPendingRecalculations] = useState([]);

  // Выбранная группа полей запоминается и открывается по умолчанию.
  useEffect(() => {
    setStoredSeriesSection(activeSection);
  }, [activeSection]);

  // Таблицы начисления очков организатора для выбора в серии.
  useEffect(() => {
    let isMounted = true;

    myAxios({ url: '/api/organizer/points-tables', method: 'get' })
      .then((response) => {
        if (isMounted) {
          setPointsTables(response.data.tables ?? []);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) {
          setLoadingPointsTables(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Алгоритмы выбора обязательных этапов, доступные организатору.
  useEffect(() => {
    let isMounted = true;

    myAxios({ url: '/api/organizer/required-for-general-rules', method: 'get' })
      .then((response) => {
        if (isMounted) {
          setRequiredForGeneralRules(response.data.rules ?? []);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) {
          setLoadingRequiredForGeneralRules(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Варианты выбора алгоритма: пустое значение — обязательные этапы из карточек этапов.
  const requiredForGeneralRuleOptions = [
    { id: 'byStageCards', value: '', name: 'По карточкам этапов' },
    ...requiredForGeneralRules.map((rule) => ({
      id: rule.id,
      value: rule.id,
      name: rule.name,
    })),
  ];

  // Восстановление выбранных значений селектов после загрузки их option:
  // до этого момента браузер не может установить значение из значений формы.
  useEffect(() => {
    if (!loadingPointsTables) {
      setValue('racePointsTable', racePointsTable ?? '');
    }
  }, [loadingPointsTables, racePointsTable, setValue]);

  useEffect(() => {
    if (!loadingRequiredForGeneralRules) {
      setValue('requiredForGeneralRule', requiredForGeneralRule ?? '');
    }
  }, [loadingRequiredForGeneralRules, requiredForGeneralRule, setValue]);

  // Следим за изменениями обеих дат.
  const watchDateStart = watch('dateStart');
  const watchDateEnd = watch('dateEnd');
  const watchType = watch('type');

  // Таблица очков относится только к типу «Серия заездов».
  useEffect(() => {
    if (watchType && watchType !== 'series') {
      setValue('racePointsTable', '');
      clearErrors('racePointsTable');
    }
  }, [watchType, setValue, clearErrors]);

  // Эффект для перепроверки даты окончания при изменении даты начала
  useEffect(() => {
    if (watchDateStart) {
      trigger('dateEnd'); // Принудительно валидируем dateEnd
    }
  }, [watchDateStart, trigger]);

  // Эффект для перепроверки даты начала при изменении даты окончания
  useEffect(() => {
    if (watchDateEnd) {
      trigger('dateStart'); // Принудительно валидируем dateStart
    }
  }, [watchDateEnd, trigger]);

  // При ошибке валидации открываем группу, в которой находится первое проблемное поле.
  useEffect(() => {
    const [firstErrorField] = Object.keys(errors);

    if (firstErrorField) {
      setActiveSection(getSeriesFieldSection(firstErrorField));
    }
  }, [errors]);

  // Предупреждение о несохранённых изменениях при закрытии страницы и переходе по ссылкам.
  useEffect(() => {
    if (!isDirty) {
      return undefined;
    }

    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };

    const handleLinkClick = (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const anchor =
        event.target instanceof Element ? event.target.closest('a[href]') : null;

      if (
        !anchor ||
        (anchor.target && anchor.target !== '_self') ||
        anchor.hasAttribute('download')
      ) {
        return;
      }

      const targetUrl = new URL(anchor.href, window.location.href);
      const isCurrentPage =
        targetUrl.pathname === window.location.pathname &&
        targetUrl.search === window.location.search &&
        targetUrl.hash === window.location.hash;

      if (targetUrl.origin !== window.location.origin || isCurrentPage) {
        return;
      }

      if (!window.confirm(UNSAVED_SERIES_CHANGES_MESSAGE)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('click', handleLinkClick, true);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('click', handleLinkClick, true);
    };
  }, [isDirty]);

  const handleFormSubmitInvalid = (formErrors) => {
    const [firstErrorField] = Object.keys(formErrors);

    if (firstErrorField) {
      setActiveSection(getSeriesFieldSection(firstErrorField));
    }
  };

  const handleCancelSaveConfirm = () => {
    if (loadingForm) {
      return;
    }

    setIsSaveConfirmOpen(false);
    setPendingFormData(null);
    setPendingChanges([]);
    setPendingRecalculations([]);
  };

  const handleConfirmSave = async () => {
    if (!pendingFormData) {
      return;
    }

    const isSuccess = await onSubmit(pendingFormData);

    if (!isSuccess) {
      return;
    }

    setIsSaveConfirmOpen(false);
    setPendingFormData(null);
    setPendingChanges([]);
    setPendingRecalculations([]);
  };

  const handleFormSubmit = (formData) => {
    if (!isCreating) {
      const changes = getSeriesFormChanges({
        initialValues: initialFormValues,
        currentValues: formData,
        pointsTables,
        requiredForGeneralRules,
      });

      if (changes.length) {
        setPendingFormData(formData);
        setPendingChanges(changes);
        setPendingRecalculations(getSeriesRecalculationMessages(changes));
        setIsSaveConfirmOpen(true);

        return;
      }
    }

    onSubmit(formData);
  };

  return (
    <form
      className={styles.wrapper}
      onSubmit={handleSubmit(handleFormSubmit, handleFormSubmitInvalid)}
    >
      <div className={styles.sectionTabs}>
        {sectionItems.map((section, index) => (
          <button
            type="button"
            key={section.id}
            aria-pressed={activeSection === section.id}
            className={getButtonClasses({
              isActive: activeSection === section.id,
              index,
              quantityBtn: sectionItems.length,
              styles: buttonStyles,
            })}
            onClick={() => setActiveSection(section.id)}
          >
            {section.name}
          </button>
        ))}
      </div>

      <div className={styles.wrapper__fields}>
        <div className={activeSection === 'main' ? styles.section : styles.hidden}>
        <div className={styles.box__checkbox}>
          <span>Наличие команд</span>
          <CheckboxRFH
            register={register('hasTeams')}
            id={'hasTeams-FormOrganizerSeriesCreate'}
            loading={loading}
            tooltip={'Расчет/отображение командного расчета'}
          />
        </div>

        <div className={styles.box__checkbox}>
          <span>Отображение итоговых таблиц</span>
          <CheckboxRFH
            register={register('hasGeneral')}
            id={'hasGeneral-FormOrganizerSeriesCreate'}
            loading={loading}
          />
        </div>

        <div className={styles.box__checkbox}>
          <span>Серия завершена</span>
          <CheckboxRFH
            register={register('isFinished')}
            id={'isFinished-FormOrganizerSeriesCreate'}
            loading={loading}
            tooltip={'запрет на обновление итоговых таблиц'}
          />
        </div>

        <div className={styles.wrapper__input}>
          <SelectWithRHF
            label={'Тип серии заездов*'}
            register={register('type', {
              required: 'Обязательное поле',
            })}
            validationText={errors.type?.message || ''}
            id={'name-FormOrganizerSeriesCreate'}
            options={seriesTypes}
            loading={loading || loadingForm}
          />
        </div>

        {watchType === 'series' && (
          <div className={styles.wrapper__input}>
            <SelectWithRHF
              label={'Таблица очков личного зачета'}
              register={register('racePointsTable', {
                validate: (value) =>
                  getValues('type') !== 'series' ||
                  Boolean(value) ||
                  'Выберите таблицу очков личного зачета',
              })}
              validationText={errors.racePointsTable?.message || ''}
              id={'racePointsTable-FormOrganizerSeriesCreate'}
              options={pointsTables.map((table) => ({
                id: table._id,
                value: table._id,
                name: table.name,
              }))}
              loading={loading || loadingForm || loadingPointsTables}
            />
          </div>
        )}

        <div className={styles.wrapper__input}>
          <InputAuth
            label={'Название (добавляйте год для уникальности)*'}
            register={register('name', {
              required: 'Обязательное поле',
              minLength: { value: 6, message: 'Больше 5ти символов' },
              maxLength: { value: 50, message: 'Не больше 50 символов' },
            })}
            validationText={errors.name?.message || ''}
            input={{ id: 'name-FormOrganizerSeriesCreate', type: 'text' }}
            placeholder="Название всей серии заездов"
            loading={loading || loadingForm}
          />
        </div>

        {/* Поле для даты старта серии */}
        <div className={styles.wrapper__input}>
          <InputAuth
            label={'Дата старта Серии*'}
            register={register('dateStart', {
              required: 'Обязательное поле',
              validate: (value) => {
                const startDate = new Date(value);
                const endDate = new Date(getValues('dateEnd')); // Получаем дату окончания.

                if (isNaN(endDate.getTime())) {
                  return 'Некорректная дата';
                }

                if (endDate < startDate) {
                  return 'Дата начала не может быть позже даты окончания';
                }
                return true;
              },
            })}
            validationText={errors.dateStart?.message || ''}
            input={{
              id: 'dateStart-FormOrganizerSeriesCreate',
              type: 'date',
              max: watchDateEnd,
            }}
            loading={loading || loadingForm}
          />
        </div>

        {/* Поле для даты завершения серии */}
        <div className={styles.wrapper__input}>
          <InputAuth
            label="Дата завершения Серии*"
            register={register('dateEnd', {
              required: 'Обязательное поле',
              validate: (value) => {
                const startDate = new Date(getValues('dateStart')); // Получаем дату старта.
                const endDate = new Date(value);

                if (isNaN(endDate.getTime())) {
                  return 'Некорректная дата';
                }

                if (endDate < startDate) {
                  return 'Дата окончания не может быть раньше даты начала';
                }
                return true;
              },
            })}
            validationText={errors.dateEnd?.message || ''}
            input={{
              id: 'dateEnd-FormOrganizerSeriesCreate',
              type: 'date',
              min: watchDateStart,
            }}
            loading={loading || loadingForm}
          />
        </div>

        </div>

        <div
          className={activeSection === 'additional' ? styles.section : styles.hidden}
        >
        <div className={styles.wrapper__input}>
          <SelectWithRHF
            label={'Правила пересчета ГК при изменении категории*'}
            register={register('riderCategoryRule', {
              required: 'Обязательное поле',
            })}
            validationText={errors.riderCategoryRule?.message || ''}
            id={'riderCategoryRule-FormOrganizerSeriesCreate'}
            options={riderCategoryRuleOptions}
            loading={loading || loadingForm}
          />
        </div>

        <div className={styles.wrapper__input}>
          <SelectWithRHF
            label={
              'Алгоритм выбора обязательных этапов (если не выбран — обязательные этапы из карточек этапов)'
            }
            register={register('requiredForGeneralRule')}
            validationText={errors.requiredForGeneralRule?.message || ''}
            id={'requiredForGeneralRule-FormOrganizerSeriesCreate'}
            options={requiredForGeneralRuleOptions}
            loading={loading || loadingForm || loadingRequiredForGeneralRules}
            closeEmptyOption
          />
        </div>

        <div className={styles.wrapper__input}>
          {/* Разрешенный лимит на финише этапов от лидера */}
          <InputAuth
            label="Процент разрешенного лимита финишного времени от лидера, %"
            register={register('finishTimeLimitOnStage.percentageFromLeader', {
              pattern: {
                value: /^\d+$/,
                message: 'Только целые числа без точки',
              },
              min: {
                value: 0,
                message: 'Минимальное значение: 0',
              },
              validate: {
                noDecimal: (value) => {
                  const valueStr = String(value);
                  if (value && (valueStr.includes('.') || valueStr.includes(','))) {
                    return 'Точки и запятые не допускаются';
                  }
                  return true;
                },
              },
            })}
            validationText={errors.finishTimeLimitOnStage?.percentageFromLeader?.message || ''}
            placeholder="Проценты"
            input={{
              id: 'finishTimeLimitOnStage.percentageFromLeader-FormOrganizerSeriesCreate',
              type: 'number',
              min: 0,
              step: 1,
            }}
            loading={loading || loadingForm}
          />
        </div>

        <div className={styles.wrapper__input}>
          <SelectWithRHF
            label={
              'Метод установки дисквалификации при не попадании райдера в лимит финишного времени'
            }
            register={register('finishTimeLimitOnStage.enforcement', {
              required: 'Обязательное поле',
            })}
            validationText={errors.finishTimeLimitOnStage?.enforcement?.message || ''}
            id={'finishTimeLimitOnStage.enforcement-FormOrganizerSeriesCreate'}
            options={finishTimeLimitOnStageOptions}
            loading={loading || loadingForm}
          />
        </div>

        <div className={styles.wrapper__input}>
          {/* Разрешенный лимит на финише этапов от лидера */}
          <InputAuth
            label="Пороговое значение разрыва для применения правила одинакового времени при групповом финише, секунды"
            register={register('timeGapThresholdSeconds', {
              pattern: {
                value: /^\d+$/,
                message: 'Только целые числа без точки',
              },
              min: {
                value: 0,
                message: 'Минимальное значение: 0',
              },
              validate: {
                noDecimal: (value) => {
                  const valueStr = String(value);
                  if (value && (valueStr.includes('.') || valueStr.includes(','))) {
                    return 'Точки и запятые не допускаются';
                  }
                  return true;
                },
              },
            })}
            validationText={errors.timeGapThresholdSeconds?.message || ''}
            placeholder="Секунды"
            input={{
              id: 'timeGapThresholdSeconds-FormOrganizerSeriesCreate',
              type: 'number',
              min: 0,
              step: 1,
            }}
            loading={loading || loadingForm}
          />
        </div>

        </div>

        <div className={activeSection === 'media' ? styles.section : styles.hidden}>

        {/* Блок загрузки логотипа серии */}
        <div className={styles.wrapper__file}>
          <Controller
            name="logoFile"
            control={control}
            defaultValue={null}
            rules={{
              validate: {
                fileSize: (value) => {
                  if (!value) {
                    return true;
                  }
                  const maxSizeInKBytes = 100; // 100 КB
                  return convertToKBytes(value.size) <= maxSizeInKBytes
                    ? true
                    : `Размер файла (${convertToKBytes(value.size)} Кб) превышает 100 Кб.`;
                },
                fileType: (value) => {
                  if (!value) {
                    return true;
                  }

                  return value &&
                    ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'].includes(
                      value.type
                    )
                    ? true
                    : 'Разрешены только JPEG, PNG, WEBP, SVG';
                },
              },
            }}
            render={({ field }) => (
              <BlockUploadImage
                title={'Лого (не более 100Кб)'}
                poster={field.value}
                setPoster={field.onChange}
                posterUrl={logoSrcState}
                setPosterUrl={setLogoSrcState}
                accept={'.jpg, .jpeg, .png, .webp, .svg'}
                validationText={errors.logoFile?.message ? errors.logoFile.message : ''}
                resetTrigger={resetImage}
              />
            )}
          />
        </div>

        {/* Блок загрузки Главного изображения (обложки) */}
        <div className={styles.wrapper__file}>
          <Controller
            name="posterFile"
            control={control}
            defaultValue={null}
            rules={{
              validate: {
                fileSize: (value) => {
                  if (!value) {
                    return true;
                  }
                  const maxSizeInMBytes = 5; // 5 MB
                  return convertToMBytes(value.size) <= maxSizeInMBytes
                    ? true
                    : `Размер файла (${convertToMBytes(value.size)} Мб) превышает 5 MB.`;
                },
                fileType: (value) => {
                  if (!value) {
                    return true;
                  }

                  return value && ['image/jpeg', 'image/png', 'image/webp'].includes(value.type)
                    ? true
                    : 'Разрешены только JPEG, PNG, WEBP';
                },
              },
            }}
            render={({ field }) => (
              <BlockUploadImage
                title={'Постер для страницы Серии (не более 5Мб)*'}
                poster={field.value}
                setPoster={field.onChange}
                posterUrl={posterSrcState}
                setPosterUrl={setPosterSrcState}
                accept={'.jpg, .jpeg, .png, .webp'}
                validationText={errors.posterFile?.message ? errors.posterFile.message : ''}
                resetTrigger={resetImage}
              />
            )}
          />
        </div>

        <div className={styles.wrapper__textarea}>
          <TextAreaRFH
            id={'mission-FormOrganizerSeriesCreate'}
            register={register('mission', {
              maxLength: {
                value: 200,
                message: 'Длина текста не более 300 символов.',
              },
            })}
            label={'Короткое описание (цель, девиз, не более 200 символов)'}
            validationText={errors.mission?.message || ''}
            loading={loading || loadingForm}
          />
        </div>

        <div className={styles.wrapper__textarea}>
          <TextAreaRFH
            id={'description-FormOrganizerSeriesCreate'}
            register={register('description')}
            label={'Описание'}
            validationText={errors.description?.message || ''}
            loading={loading || loadingForm}
          />
        </div>

        <div className={styles.wrapper__textarea}>
          <TextAreaRFH
            id={'rules-FormOrganizerSeriesCreate'}
            register={register('rules')}
            label={'Правила'}
            validationText={errors.rules?.message || ''}
            loading={loading || loadingForm}
          />
        </div>

        <div className={styles.wrapper__textarea}>
          <TextAreaRFH
            id={'prizes-FormOrganizerSeriesCreate'}
            register={register('prizes')}
            label={'Призы'}
            validationText={errors.prizes?.message || ''}
            loading={loading || loadingForm}
          />
        </div>
        </div>
      </div>

      <div className={styles.box__btn}>
        <Button disabled={loading || loadingForm || Object.keys(errors).length > 0}>
          {isCreating ? 'Создать' : 'Сохранить'}
        </Button>
      </div>

      {isSaveConfirmOpen && (
        <SeriesSaveConfirm
          changes={pendingChanges}
          recalculations={pendingRecalculations}
          isLoading={loadingForm}
          onCancel={handleCancelSaveConfirm}
          onConfirm={handleConfirmSave}
        />
      )}
    </form>
  );
}
