import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { useState } from 'react';

import { fetchPatchFinishTimeCorrectionInSeriesResult } from '../../../redux/features/api/series/fetchEditSeriesResults';
import { fetchGetStageResults } from '../../../redux/features/api/series/fetchSeries';
import { getAlert } from '../../../redux/features/alertMessageSlice';
import { closePopupFormContainer } from '../../../redux/features/popupFormContainerSlice';
import { formatFinishTimeCorrection } from '../../../utils/finishTimeCorrection';
import Button from '../Button/Button';
import InputAuth from '../InputAuth/InputAuth';
import LogoRider from '../../LogoRider/LogoRider';
import FinishTime from '../../FinishTime/FinishTime';

import styles from './FormFinishTimeCorrection.module.css';

/**
 * Форма корректировки финишного времени результата этапа серии.
 */
export default function FormFinishTimeCorrection({
  profile,
  seriesId,
  stageResultId,
  urlSlug,
  stageOrder,
  eventId,
  finishTimeCorrection,
  currentTime,
}) {
  const [isLoading, setIsLoading] = useState(false);
  const dispatch = useDispatch();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    mode: 'all',
    values: {
      correctionSeconds: finishTimeCorrection
        ? String(finishTimeCorrection.timeInMilliseconds / 1000)
        : '',
      reason: finishTimeCorrection?.reason ?? '',
    },
  });

  const onSubmit = async (formData) => {
    setIsLoading(true);

    try {
      const response = await dispatch(
        fetchPatchFinishTimeCorrectionInSeriesResult({
          seriesId,
          stageResultId,
          timeInMilliseconds: Math.round(Number(formData.correctionSeconds) * 1000),
          reason: formData.reason.trim(),
        })
      ).unwrap();

      dispatch(getAlert({ message: response.message, type: 'success', isOpened: true }));
      dispatch(fetchGetStageResults({ urlSlug, stageOrder, raceId: eventId }));
      dispatch(closePopupFormContainer());
    } catch (error) {
      console.error(error); // eslint-disable-line
    } finally {
      setIsLoading(false);
    }
  };

  const riderName = `${profile.firstName} ${profile.lastName}`;

  return (
    <form className={styles.wrapper} onSubmit={handleSubmit(onSubmit)}>
      <h3 className={styles.title}>Корректировка финишного времени</h3>

      <div className={styles.riderContainer}>
        <div className={styles.logoContainer}>
          <LogoRider
            source={profile.imageSrc}
            firstName={profile.firstName}
            lastName={profile.lastName}
          />
        </div>
        <span>{riderName}</span>
      </div>

      <div className={styles.currentTime}>
        <span>Текущее финишное время:</span>
        <FinishTime time={currentTime} />
      </div>

      {finishTimeCorrection && (
        <p className={styles.existing}>
          Текущая корректировка: {formatFinishTimeCorrection(finishTimeCorrection.timeInMilliseconds)}.
          Причина: {finishTimeCorrection.reason}
        </p>
      )}

      <div className={styles.wrapper__fields}>
        <InputAuth
          label={'Корректировка времени, секунды'}
          register={register('correctionSeconds', {
            required: 'Укажите корректировку времени',
            pattern: {
              value: /^-?\d+(\.\d{1,3})?$/,
              message: 'Укажите число секунд, не более 3 знаков после точки',
            },
            validate: (value) =>
              Number(value) !== 0 ||
              Boolean(finishTimeCorrection) ||
              'Укажите ненулевую корректировку',
          })}
          validationText={errors.correctionSeconds?.message || ''}
          input={{
            id: 'correctionSeconds-FormFinishTimeCorrection',
            type: 'number',
            step: '0.001',
          }}
          placeholder="Например: -12.5"
          loading={isLoading}
        />

        <InputAuth
          label={'Причина корректировки'}
          register={register('reason', {
            required: 'Укажите причину корректировки',
            validate: (value) =>
              value.trim().length > 0 || 'Укажите причину корректировки',
            maxLength: { value: 200, message: 'Не больше 200 символов' },
          })}
          validationText={errors.reason?.message || ''}
          input={{ id: 'reason-FormFinishTimeCorrection', type: 'text' }}
          placeholder="Что послужило причиной корректировки"
          loading={isLoading}
        />
      </div>

      <p className={styles.hint}>
        Положительное значение увеличивает время, отрицательное — уменьшает. Значение 0 снимает
        корректировку.
      </p>

      <div className={styles.box__btn}>
        <Button disabled={isLoading || Object.keys(errors).length > 0}>Сохранить</Button>
      </div>
    </form>
  );
}
