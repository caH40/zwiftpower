import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';

import { fetchPrizeSource } from '../../../redux/features/api/prizes/fetchPrizeSource';
import { fetchPrizePost } from '../../../redux/features/api/prizes/fetchPrizePost';
import { fetchPrizeUpdate } from '../../../redux/features/api/prizes/fetchPrizeUpdate';
import { resetPrizeSource } from '../../../redux/features/api/prizes/prizeSlice';
import { parsePrizeSourceLink } from '../../../utils/prizeSource';
import { getTimerLocal } from '../../../utils/date-local';
import Button from '../Button/Button';
import InputAuth from '../InputAuth/InputAuth';
import TextAreaRFH from '../TextArea/TextAreaRFH';

import styles from './FormPrizes.module.css';

// Задержка перед запросом на разбор ссылки при вводе.
const parseSourceDelay = 600;

// Правила розыгрыша по умолчанию для формы создания.
const defaultRules = 'Розыгрыш призов осуществляется среди всех финишировавших участников.';

/**
 * Отображаемый идентификатор источника розыгрыша.
 *
 * @param {Object|null} source - Данные источника.
 * @returns {string} Идентификатор для поля формы.
 */
const getSourceId = (source) => {
  if (!source) {
    return '';
  }

  if (source.type === 'event') {
    return String(source.eventId);
  }

  if (source.type === 'stage') {
    return `${source.seriesUrlSlug} / этап ${source.stageOrder}`;
  }

  return source.seriesUrlSlug;
};

/**
 * Форма создания/редактирования розыгрыша приза.
 *
 * Источник розыгрыша (заезд, этап, генеральная классификация) задаётся ссылкой: после ввода ссылка
 * отправляется на сервер, который находит сущность и возвращает данные для полей источника.
 * При редактировании ссылка и связанные с ней поля недоступны, меняются только приз и количество призов.
 *
 * @param {Object} props - Пропсы компонента.
 * @param {boolean} props.isCreating - Форма создания (true) или редактирования (false).
 * @param {Object} [props.draw] - Данные редактируемого розыгрыша.
 * @param {string} [props.prizeId] - _id редактируемого розыгрыша.
 * @param {string} [props.initialSourceLink] - Ссылка на источник, с которой открыта страница создания.
 */
export default function FormPrizes({ isCreating, draw, prizeId, initialSourceLink }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { source: sourceParsed, error: sourceError, status: sourceStatus } = useSelector(
    (state) => state.prize
  );

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    mode: 'all',
    defaultValues: {
      sourceLink: draw?.sourceLink || initialSourceLink || '',
      prizeName: draw?.prizeName || '',
      prizeUrl: draw?.prizeUrl || '',
      prizeQuantity: draw?.prizeQuantity || 1,
      rules: draw?.rules || (isCreating ? defaultRules : ''),
    },
  });

  const sourceLink = watch('sourceLink');
  const source = isCreating ? sourceParsed : draw.source;

  // Разбор ссылки на источник при её вводе.
  useEffect(() => {
    let timer;

    if (isCreating) {
      // Предварительная проверка формата на клиенте, чтобы не отправлять заведомо неверные ссылки.
      if (parsePrizeSourceLink(sourceLink)) {
        timer = setTimeout(() => {
          dispatch(fetchPrizeSource({ link: sourceLink.trim() }));
        }, parseSourceDelay);
      } else {
        dispatch(resetPrizeSource());
      }
    }

    return () => {
      clearTimeout(timer);
    };
  }, [sourceLink, isCreating, dispatch]);

  // Сброс данных источника при уходе со страницы.
  useEffect(() => {
    return () => dispatch(resetPrizeSource());
  }, [dispatch]);

  const onSubmit = async (data) => {
    const payload = {
      prizeName: data.prizeName,
      prizeUrl: data.prizeUrl || null,
      quantity: data.prizeQuantity,
      rules: data.rules || null,
    };

    try {
      if (isCreating) {
        await dispatch(
          fetchPrizePost({ link: data.sourceLink.trim(), ...payload })
        ).unwrap();
      } else {
        await dispatch(fetchPrizeUpdate({ prizeId, ...payload })).unwrap();
      }

      navigate('/organizer/prizes/list');
    } catch {
      // Текст ошибки уже показан в алерте из thunk.
    }
  };

  const sourceId = getSourceId(source);
  const sourceSeriesName = source?.seriesName || '—';
  const sourceStage = source?.type === 'stage' ? source.stageOrder : '—';
  const sourceGeneral = source?.type === 'gc' ? 'Генеральная классификация' : '—';

  // Текст ошибки под полем ссылки: неверный формат, ошибка сервера или ошибка заполнения.
  let sourceValidationText = errors.sourceLink?.message || '';

  if (!sourceValidationText && isCreating) {
    if (sourceLink && !parsePrizeSourceLink(sourceLink)) {
      sourceValidationText =
        'Ссылка не распознана. Поддерживаются: /race/results/:eventId, /race/schedule/:eventId, /series/:urlSlug/results/stage/:order, /series/:urlSlug/results';
    } else if (sourceError) {
      sourceValidationText = sourceError;
    }
  }

  return (
    <form className={styles.wrapper} onSubmit={handleSubmit(onSubmit)}>
      <div className={styles.wrapper__fields}>
        <div className={styles.wrapper__input}>
          <InputAuth
            label={'Ссылка на заезд, этап или генеральную классификацию*'}
            register={register('sourceLink', {
              required: 'Обязательное поле',
            })}
            validationText={sourceValidationText}
            input={{ id: 'sourceLink-FormPrizes', type: 'text' }}
            placeholder="http://localhost/race/results/5325771"
            readOnly={!isCreating}
          />
        </div>

        <div className={styles.wrapper__input}>
          <InputAuth
            label={'Название'}
            input={{
              id: 'sourceName-FormPrizes',
              type: 'text',
              value: source?.name || '',
            }}
            readOnly
          />
        </div>

        <div className={styles.wrapper__input}>
          <InputAuth
            label={'ID'}
            input={{ id: 'sourceId-FormPrizes', type: 'text', value: sourceId }}
            readOnly
          />
        </div>

        <div className={styles.wrapper__input}>
          <InputAuth
            label={'Дата и время события'}
            input={{
              id: 'sourceDate-FormPrizes',
              type: 'text',
              value: source?.sourceDate
                ? getTimerLocal(source.sourceDate, 'DDMMYYHm')
                : '—',
            }}
            readOnly
          />
        </div>

        <div className={styles.wrapper__input}>
          <InputAuth
            label={'Название серии'}
            input={{
              id: 'sourceSeries-FormPrizes',
              type: 'text',
              value: sourceSeriesName,
            }}
            readOnly
          />
        </div>

        <div className={styles.wrapper__input}>
          <InputAuth
            label={'Этап'}
            input={{ id: 'sourceStage-FormPrizes', type: 'text', value: sourceStage }}
            readOnly
          />
        </div>

        <div className={styles.wrapper__input}>
          <InputAuth
            label={'Генеральная классификация'}
            input={{ id: 'sourceGeneral-FormPrizes', type: 'text', value: sourceGeneral }}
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

        <div className={styles.wrapper__textarea}>
          <TextAreaRFH
            id={'rules-FormPrizes'}
            register={register('rules', {
              maxLength: { value: 500, message: 'Не больше 500 символов' },
            })}
            label={'Правила розыгрыша (среди кого и как проводится)'}
            validationText={errors.rules?.message || ''}
          />
        </div>
      </div>

      <div className={styles.box__btn}>
        <Button
          disabled={
            Object.keys(errors).length > 0 ||
            sourceStatus === 'loading' ||
            (isCreating && !source)
          }
        >
          {isCreating ? 'Создать' : 'Сохранить'}
        </Button>
      </div>
    </form>
  );
}
