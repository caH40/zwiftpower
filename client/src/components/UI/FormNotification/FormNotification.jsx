import { useEffect, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';

import { getTranslation } from '../../../utils/translation';
import {
  getNotificationLetterPreview,
  sendNotification,
  uploadNotificationImage,
} from '../../../redux/features/api/notifications/sendNotification';
import { getAlert } from '../../../redux/features/alertMessageSlice';
import { createHtml } from '../../../utils/html';
import { resetNotification } from '../../../redux/features/api/notifications/notificationSlice';
import TextAreaRFH from '../TextArea/TextAreaRFH';
import CheckboxRFH from '../Checkbox/CheckboxRFH';
import Button from '../Button/Button';

import styles from './FormNotification.module.css';

const notificationsTypesInit = {
  news: false,
  events: false,
  development: false,
};

// Задаем фиксированный порядок для отображения.
const orderedKeys = ['news', 'events', 'development'];

const TEXTAREA_TEXT_ID = 'text-FormNotification';
const maxSizeImageInMBytes = 5;

/**
 * Форма создания и отправки оповещения на email пользователей.
 */
export default function FormNotification({ loading }) {
  const [errorCheckboxes, setErrorCheckboxes] = useState('');
  const [images, setImages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const inputFileRef = useRef(null);
  const dispatch = useDispatch();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    getValues,
    setValue,
    formState: { errors },
  } = useForm({
    mode: 'all',
    defaultValues: {
      subject: '',
      text: '',
      title: '',
      notificationsTypes: notificationsTypesInit,
    },
  });

  const notificationsTypes = watch('notificationsTypes');
  const subject = watch('subject');
  const title = watch('title');
  const text = watch('text');

  useEffect(() => {
    if (errorCheckboxes) {
      setErrorCheckboxes(''); // Сбрасываем ошибку при изменении чекбоксов.
    }
  }, [JSON.stringify(notificationsTypes)]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectedTypesCount = orderedKeys.filter((key) => notificationsTypes?.[key]).length;
  const busy = loading || uploading;
  const isFormInvalid = Object.keys(errors).length > 0;

  /**
   * Вставка разметки изображения в текст письма в позицию курсора.
   * Разметка вставляется отдельной строкой: ![подпись](url).
   */
  const insertImageMarkup = (url, alt = '') => {
    const markup = `![${alt}](${url})`;
    const textarea = document.getElementById(TEXTAREA_TEXT_ID);
    const currentText = getValues('text') || '';
    const selectionStart = textarea?.selectionStart ?? currentText.length;
    const selectionEnd = textarea?.selectionEnd ?? currentText.length;

    const textBefore = currentText.slice(0, selectionStart);
    const textAfter = currentText.slice(selectionEnd);
    const prefix = textBefore && !textBefore.endsWith('\n') ? '\n' : '';
    const suffix = textAfter && !textAfter.startsWith('\n') ? '\n' : '';
    const inserted = `${prefix}${markup}${suffix}`;
    const caretPosition = textBefore.length + inserted.length;

    setValue('text', `${textBefore}${inserted}${textAfter}`, {
      shouldDirty: true,
      shouldValidate: true,
    });

    requestAnimationFrame(() => {
      if (!textarea) {
        return;
      }
      textarea.focus();
      textarea.setSelectionRange(caretPosition, caretPosition);
    });
  };

  // Выбор файла изображения для загрузки в облако.
  const handlePickImage = () => {
    inputFileRef.current?.click();
  };

  // Загрузка выбранного изображения в облако и вставка его в текст письма.
  const handleImageChange = async (event) => {
    const imageFile = event.target.files?.[0];
    event.target.value = '';

    if (!imageFile) {
      return;
    }

    if (!imageFile.type.startsWith('image/')) {
      dispatch(
        getAlert({
          message: 'Можно загружать только файлы изображений!',
          type: 'error',
          isOpened: true,
        })
      );
      return;
    }

    if (imageFile.size > maxSizeImageInMBytes * 1024 * 1024) {
      dispatch(
        getAlert({
          message: `Размер файла не должен превышать ${maxSizeImageInMBytes} МБайт!`,
          type: 'error',
          isOpened: true,
        })
      );
      return;
    }

    setUploading(true);
    const result = await dispatch(uploadNotificationImage({ imageFile }));
    setUploading(false);

    if (result.meta.requestStatus !== 'fulfilled') {
      return; // Ошибка обрабатывается в uploadNotificationImage.
    }

    const { url } = result.payload.data;
    const alt = imageFile.name.replace(/\.[^.]+$/, '');

    setImages((prevImages) => [...prevImages, { url, alt, fileName: imageFile.name }]);
    insertImageMarkup(url, alt);
  };

  // Удаление изображения из списка загруженных (разметка в тексте остается).
  const handleRemoveImage = (index) => {
    setImages((prevImages) => prevImages.filter((_, imageIndex) => imageIndex !== index));
  };

  // Отправка запроса на получение письма для проверки содержания перед отправкой.
  const handleRefreshPreview = () => {
    const { notificationsTypes: types, subject, title, text } = getValues();
    const textFormatted = createHtml.description(text);
    dispatch(
      getNotificationLetterPreview({
        notificationsTypes: types,
        subject,
        title,
        text: textFormatted,
      })
    );
  };

  // Обработчик отправки данных на сервер.
  const onSubmit = ({ notificationsTypes, subject, title, text }) => {
    // Проверка, что выбран хотя бы один тип оповещения.
    if (
      !notificationsTypes.development &&
      !notificationsTypes.events &&
      !notificationsTypes.news
    ) {
      const message = 'Необходимо выбрать хотя бы один тип оповещения!';
      setErrorCheckboxes(message);

      return;
    }

    const textFormatted = createHtml.description(text);

    dispatch(
      sendNotification({ notificationsTypes, text: textFormatted, title, subject })
    ).then((data) => {
      if (data.meta.requestStatus === 'fulfilled') {
        dispatch(resetNotification());
        dispatch(getAlert({ message: data.payload.message, type: 'success', isOpened: true }));
        reset(); // Очистка полей формы.
        setImages([]);
      } else {
        return; // Ошибка обрабатывается в sendNotification
      }
    });
  };

  return (
    <form className={styles.wrapper} onSubmit={handleSubmit(onSubmit)}>
      <section className={styles.section}>
        <div className={styles.section__head}>
          <h3 className={styles.title}>1. Тип оповещения на e-mail</h3>
          <span className={styles.badge}>
            Выбрано: {selectedTypesCount} из {orderedKeys.length}
          </span>
        </div>

        <p className={styles.hint}>
          Письмо получат пользователи, у которых в настройках включен хотя бы один из выбранных
          разделов.
        </p>

        <ul className={styles.list}>
          {orderedKeys.map((key) => (
            <li className={styles.item} key={key}>
              <label
                className={styles.item__label}
                htmlFor={`notificationsTypes.${key}-FormNotification`}
              >
                {getTranslation(key)}
              </label>
              <CheckboxRFH
                register={register(`notificationsTypes.${key}`)}
                id={`notificationsTypes.${key}-FormNotification`}
                loading={busy}
              />
            </li>
          ))}
        </ul>

        {errorCheckboxes && <span className={styles.error}>{errorCheckboxes}</span>}
      </section>

      <section className={styles.section}>
        <h3 className={styles.title}>2. Содержание письма</h3>

        <div className={styles.field}>
          <TextAreaRFH
            id={'subject-FormNotification'}
            register={register('subject', { required: 'Обязательное поле' })}
            label={'Тема письма'}
            validationText={errors.subject ? errors.subject.message : ''}
            loading={busy}
          />
          <span className={styles.counter}>Символов: {subject?.length || 0}</span>
        </div>

        <div className={styles.field}>
          <TextAreaRFH
            id={'title-FormNotification'}
            register={register('title', { required: 'Обязательное поле' })}
            label={'Заголовок сообщения'}
            validationText={errors.title ? errors.title.message : ''}
            loading={busy}
          />
          <span className={styles.counter}>Символов: {title?.length || 0}</span>
        </div>

        <div className={styles.field}>
          <TextAreaRFH
            id={TEXTAREA_TEXT_ID}
            register={register('text', { required: 'Обязательное поле' })}
            label={'Текст сообщения'}
            validationText={errors.text ? errors.text.message : ''}
            loading={busy}
          />
          <span className={styles.counter}>Символов: {text?.length || 0}</span>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.section__head}>
          <h3 className={styles.title}>3. Изображения в письме</h3>
          <Button getClick={handlePickImage} disabled={busy} type="button">
            {uploading ? 'Загрузка...' : 'Добавить картинку'}
          </Button>
        </div>

        <p className={styles.hint}>
          JPG, PNG или WebP до {maxSizeImageInMBytes} МБ. Картинка вставляется в текст отдельной
          строкой в формате <code className={styles.code}>![подпись](адрес)</code> — такую
          строку можно удалить или перенести как обычный текст.
        </p>

        <input
          ref={inputFileRef}
          className={styles.input__file}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleImageChange}
          disabled={busy}
        />

        {images.length > 0 && (
          <ul className={styles.images}>
            {images.map((image, index) => (
              <li className={styles.images__item} key={`${image.url}-${index}`}>
                <img className={styles.images__preview} src={image.url} alt={image.alt} />
                <div className={styles.images__info}>
                  <span className={styles.images__name} title={image.fileName}>
                    {image.fileName}
                  </span>
                  <div className={styles.images__actions}>
                    <Button
                      getClick={() => insertImageMarkup(image.url, image.alt)}
                      disabled={busy}
                      type="button"
                    >
                      Вставить в текст
                    </Button>
                    <Button
                      getClick={() => handleRemoveImage(index)}
                      disabled={busy}
                      type="button"
                      addCls="danger"
                    >
                      Убрать
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className={styles.box__btn}>
        <span className={styles.box__btn_hint}>
          {isFormInvalid
            ? 'Заполните обязательные поля'
            : '«Проверить» собирает письмо для предпросмотра, «Отправить» — рассылает его'}
        </span>

        <div className={styles.box__btn_buttons}>
          <div className={styles.btn__secondary}>
            <Button
              getClick={handleRefreshPreview}
              disabled={isFormInvalid || busy}
              type="button"
            >
              Проверить
            </Button>
          </div>

          <Button disabled={isFormInvalid || busy || selectedTypesCount === 0}>
            Отправить
          </Button>
        </div>
      </div>
    </form>
  );
}
