import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { forwardRef, useEffect, useState } from 'react';

import { getTimerLocal } from '../../../utils/date-local';
import {
  fetchGetOneSeriesOrganizer,
  fetchUpdateSeriesStage,
} from '../../../redux/features/api/series/fetchSeries';
import { getAlert } from '../../../redux/features/alertMessageSlice';
import {
  closePopupFormContainer,
  setPopupFormCloseGuard,
} from '../../../redux/features/popupFormContainerSlice';
import Button from '../Button/Button';
import CheckboxRFH from '../Checkbox/CheckboxRFH';
import InputAuth from '../InputAuth/InputAuth';
import SelectWithRHF from '../SelectWithRHF/SelectWithRHF';

import styles from './FormStageSeries.module.css';

const raceModeOptions = [
  { id: 'separate', value: 'separate', name: 'Отдельные протоколы заездов' },
  { id: 'combined', value: 'combined', name: 'Общая таблица заездов' },
];

/**
 * Форма изменения параметров Этапа, добавленного в Серию заездов.
 * @param {Object} props - Пропсы компонента.
 * @param {Object} props.stage - Данные этапа серии для редактирования.
 */
const FormStageSeries = forwardRef(
  ({ stage, stages = [], requiredForGeneralRule }, ref) => {
    const dispatch = useDispatch();
    const [loading, setLoading] = useState(false);

    const {
      register,
      handleSubmit,
      formState: { errors, isDirty },
    } = useForm({
      mode: 'all',
      values: {
        ...stage,
        raceMode: stage.raceMode ?? 'combined',
        checkCategoryInName: stage.checkCategoryInName ?? true,
      },
      defaultValues: {
        logoFile: null,
        posterFile: null,
        ...stage,
        requiredForGeneral: stage.requiredForGeneral ?? true,
        raceMode: stage.raceMode ?? 'combined',
        checkCategoryInName: stage.checkCategoryInName ?? true,
      },
    });

    useEffect(() => {
      dispatch(setPopupFormCloseGuard(isDirty));

      return () => dispatch(setPopupFormCloseGuard(false));
    }, [dispatch, isDirty]);

    const sameOrderStages =
      stage.order > 0
        ? [...stages]
            .filter((item) => item.order === stage.order)
            .sort((a, b) => new Date(a.eventStart) - new Date(b.eventStart))
        : [stage];
    const raceNumber =
      sameOrderStages.findIndex(
        (item) => String(item._id) === String(stage.stageId ?? stage._id)
      ) + 1;
    const raceCount = sameOrderStages.length;
    const raceMode = stage.raceMode ?? 'combined';

    const onSubmit = async ({
      stageId,
      order,
      label,
      includeResults,
      seriesId,
      disableTimeGapRule,
      requiredForGeneral,
      raceMode,
      checkCategoryInName,
    }) => {
      // При переносе этапа на существующий номер настройки заменяются настройками этапа,
      // к которому добавляется заезд.
      const isOrderChanged = +order !== +stage.order && +order !== 0;
      const targetStage = isOrderChanged
        ? stages.find(
            (item) =>
              +item.order === +order && String(item._id) !== String(stage.stageId)
          )
        : undefined;

      // При выбранном алгоритме серии обязательность этапов задаёт алгоритм,
      // поэтому значение скрытого поля requiredForGeneral не берём из формы.
      const requiredForGeneralValue = requiredForGeneralRule
        ? stage.requiredForGeneral
        : requiredForGeneral;

      const settings = targetStage
        ? {
            requiredForGeneral:
              targetStage.requiredForGeneral ?? requiredForGeneralValue,
            includeResults: targetStage.includeResults ?? includeResults,
            disableTimeGapRule:
              targetStage.disableTimeGapRule ?? disableTimeGapRule,
            raceMode: targetStage.raceMode ?? 'combined',
            checkCategoryInName: targetStage.checkCategoryInName ?? true,
          }
        : {
            requiredForGeneral: requiredForGeneralValue,
            includeResults,
            disableTimeGapRule,
            raceMode: raceMode ?? 'combined',
            checkCategoryInName: checkCategoryInName ?? true,
          };

      if (targetStage) {
        const boolLabel = (value) => (value ? 'Да' : 'Нет');

        const isConfirmed = window.confirm(
          `Номер этапа изменяется на ${order}, к этому номеру уже добавлен заезд «${targetStage.name}».\n\n` +
            `Настройки текущего этапа будут заменены настройками этапа «${targetStage.name}»:\n` +
            (requiredForGeneralRule
              ? ''
              : `• Обязательный этап для попадания в генеральный зачёт: ${boolLabel(
                  targetStage.requiredForGeneral
                )}\n`) +
            `• Результаты учитываются: ${boolLabel(targetStage.includeResults)}\n` +
            `• Отключено правило одинакового времени для группового финиша: ${boolLabel(
              targetStage.disableTimeGapRule
            )}\n` +
            `• Зачёт заездов этапа: ${
              (targetStage.raceMode ?? 'combined') === 'combined'
                ? 'общая таблица'
                : 'отдельные протоколы'
            }\n` +
            `• Проверка категории в имени райдера: ${boolLabel(
              targetStage.checkCategoryInName ?? true
            )}\n\n` +
            'Продолжить?'
        );

        if (!isConfirmed) {
          return;
        }
      }

      try {
        setLoading(true);

        const stage = {
          event: stageId,
          order: +order,
          label: label,
          includeResults: settings.includeResults,
          disableTimeGapRule: settings.disableTimeGapRule,
          requiredForGeneral: settings.requiredForGeneral,
          raceMode: settings.raceMode,
          checkCategoryInName: settings.checkCategoryInName,
        };
        const res = await dispatch(fetchUpdateSeriesStage({ stage, seriesId })).unwrap();

        dispatch(getAlert({ message: res.message, type: 'success', isOpened: true }));

        dispatch(closePopupFormContainer());
        dispatch(fetchGetOneSeriesOrganizer({ seriesId }));
      } catch (error) {
        console.log(error); // eslint-disable-line
      } finally {
        setLoading(false);
      }
    };

    return (
      <form ref={ref} className={styles.wrapper} onSubmit={handleSubmit(onSubmit)}>
        <h3 className={styles.title}>{stage.name}</h3>
        <h3 className={styles.subtitle}>{getTimerLocal(stage.eventStart, 'DDMMYYHm')}</h3>
        <div className={styles.stageInfo}>
          Этап {stage.order}
          {raceCount > 1 ? ` · Заезд ${raceNumber} из ${raceCount}` : ''}
          {' · '}
          {raceMode === 'separate' ? 'отдельные протоколы' : 'общая таблица'}
        </div>

        <div className={styles.box__field}>
          <InputAuth
            label={'Номер этапа (0 не отображается)*'}
            register={register('order', { required: 'Обязательное поле' })}
            validationText={errors.order?.message || ''}
            input={{ id: 'order-StageSeriesCard', type: 'number' }}
            placeholder="Введите 0-100"
            loading={loading}
          />
        </div>

        <div className={styles.box__field}>
          <InputAuth
            label={'Название этапа'}
            register={register('label')}
            validationText={errors.label?.message || ''}
            input={{ id: 'label-StageSeriesCard', type: 'text' }}
            loading={loading}
          />
        </div>

        <div className={styles.box__field}>
          <SelectWithRHF
            label={'Зачёт заездов этапа'}
            register={register('raceMode')}
            validationText={errors.raceMode?.message || ''}
            id={'raceMode-StageSeriesCard'}
            closeEmptyOption={true}
            options={raceModeOptions}
            loading={loading}
          />
        </div>

        <div className={styles.box__checkbox}>
          {!requiredForGeneralRule && (
            <>
              <span>Обязательный этап для попадания в генеральный зачёт:</span>
              <CheckboxRFH
                register={register('requiredForGeneral')}
                id={'requiredForGeneral-StageSeriesCard'}
                loading={loading}
                tooltip={
                  'Обязательно финишировать на этапе для попадания в генеральный зачёт. Очки/время могут не учитываться в ГК'
                }
              />
            </>
          )}

          <span>Учитывать результаты заезда в генеральном зачёте:</span>
          <CheckboxRFH
            register={register('includeResults')}
            id={'includeResults-StageSeriesCard'}
            loading={loading}
            tooltip={'Учитывать результаты заезда в генеральном зачёте'}
          />

          <span className={styles.checkbox__text}>
            Отключить правило разрыва времени для этого этапа:
          </span>
          <CheckboxRFH
            id="disableTimeGapRule-StageSeriesCard"
            register={register('disableTimeGapRule')}
            loading={loading}
            tooltip="Отключить применение правила одинакового времени для группового финиша на этапе"
          />

          <span className={styles.checkbox__text}>
            Проверка категории в имени райдера:
          </span>
          <CheckboxRFH
            id="checkCategoryInName-StageSeriesCard"
            register={register('checkCategoryInName')}
            loading={loading}
            tooltip="Проверять соответствие категории в имени райдера категории заезда"
          />
        </div>

        <div className={styles.spacer__btn}>
          <Button disabled={loading}>Сохранить</Button>
        </div>
      </form>
    );
  }
);

// Устанавливаем displayName для компонента
FormStageSeries.displayName = 'FormStageSeries';

export default FormStageSeries;
