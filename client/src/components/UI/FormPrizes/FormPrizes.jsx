import { useForm } from 'react-hook-form';

import { parsePrizeSourceLink } from '../../../utils/prizeSource';
import Button from '../Button/Button';
import InputAuth from '../InputAuth/InputAuth';

import styles from './FormPrizes.module.css';

/**
 * Форма создания/редактирования розыгрыша приза.
 *
 * Источник розыгрыша (заезд, этап, генеральная классификация) задаётся ссылкой, после обработки
 * которой заполняются поля источника. При редактировании ссылка и связанные с ней поля недоступны,
 * меняются только приз и количество призов.
 *
 * @param {Object} props - Пропсы компонента.
 * @param {boolean} props.isCreating - Форма создания (true) или редактирования (false).
 * @param {Object} [props.draw] - Данные редактируемого розыгрыша.
 */
export default function FormPrizes({ isCreating, draw }) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    mode: 'all',
    defaultValues: {
      sourceLink: draw?.sourceLink || '',
      prizeName: draw?.prizeName || '',
      prizeUrl: draw?.prizeUrl || '',
      prizeQuantity: draw?.prizeQuantity || 1,
    },
  });

  const sourceLink = watch('sourceLink');
  const source = isCreating ? parsePrizeSourceLink(sourceLink) : draw.source;

  const onSubmit = () => {
    // Отправка данных на сервер будет добавлена вместе с API розыгрышей.
  };

  return (
    <form className={styles.wrapper} onSubmit={handleSubmit(onSubmit)}>
      <div className={styles.wrapper__fields}>
        <div className={styles.wrapper__input}>
          <InputAuth
            label={'Ссылка на заезд, этап или генеральную классификацию*'}
            register={register('sourceLink', {
              required: 'Обязательное поле',
              validate: (value) =>
                Boolean(parsePrizeSourceLink(value)) || 'Ссылка не распознана',
            })}
            validationText={errors.sourceLink?.message || ''}
            input={{ id: 'sourceLink-FormPrizes', type: 'text' }}
            placeholder="http://localhost/race/results/5325771"
            readOnly={!isCreating}
          />
        </div>

        <div className={styles.wrapper__input}>
          <InputAuth
            label={'Название'}
            input={{ id: 'sourceName-FormPrizes', type: 'text', value: source?.name || '' }}
            readOnly
          />
        </div>

        <div className={styles.wrapper__input}>
          <InputAuth
            label={'ID'}
            input={{ id: 'sourceId-FormPrizes', type: 'text', value: source?.id || '' }}
            readOnly
          />
        </div>

        <div className={styles.wrapper__input}>
          <InputAuth
            label={'Название серии'}
            input={{ id: 'sourceSeries-FormPrizes', type: 'text', value: source?.seriesName || '' }}
            readOnly
          />
        </div>

        <div className={styles.wrapper__input}>
          <InputAuth
            label={'Этап'}
            input={{ id: 'sourceStage-FormPrizes', type: 'text', value: source?.stage || '' }}
            readOnly
          />
        </div>

        <div className={styles.wrapper__input}>
          <InputAuth
            label={'Генеральная классификация'}
            input={{ id: 'sourceGeneral-FormPrizes', type: 'text', value: source?.general || '' }}
            readOnly
          />
        </div>

        <div className={styles.wrapper__input}>
          <InputAuth
            label={'Название приза*'}
            register={register('prizeName', {
              required: 'Обязательное поле',
              minLength: { value: 2, message: 'Больше 1го символа' },
              maxLength: { value: 100, message: 'Не больше 100 символов' },
            })}
            validationText={errors.prizeName?.message || ''}
            input={{ id: 'prizeName-FormPrizes', type: 'text' }}
            placeholder="Название разыгрываемого приза"
          />
        </div>

        <div className={styles.wrapper__input}>
          <InputAuth
            label={'Ссылка на приз'}
            register={register('prizeUrl', {
              validate: (value) =>
                !value ||
                /^https?:\/\/\S+$/.test(value) ||
                'Ссылка должна начинаться с http:// или https://',
            })}
            validationText={errors.prizeUrl?.message || ''}
            input={{ id: 'prizeUrl-FormPrizes', type: 'text' }}
            placeholder="https://example.com/prizes/jersey"
          />
        </div>

        <div className={styles.wrapper__input}>
          <InputAuth
            label={'Количество призов*'}
            register={register('prizeQuantity', {
              valueAsNumber: true,
              required: 'Обязательное поле',
              min: { value: 1, message: 'Минимальное значение: 1' },
              validate: (value) =>
                Number.isInteger(value) || 'Только целые числа без точки',
            })}
            validationText={errors.prizeQuantity?.message || ''}
            input={{ id: 'prizeQuantity-FormPrizes', type: 'number', min: 1, step: 1 }}
            placeholder="Количество разыгрываемых призов"
          />
        </div>
      </div>

      <div className={styles.box__btn}>
        <Button disabled={Object.keys(errors).length > 0}>
          {isCreating ? 'Создать' : 'Сохранить'}
        </Button>
      </div>
    </form>
  );
}
