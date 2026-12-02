import { useState } from 'react';
import { useSelector } from 'react-redux';

import FormNotification from '../../../components/UI/FormNotification/FormNotification';
import useTitle from '../../../hook/useTitle';

import styles from './AdminCreateEmail.module.css';

/**
 * Страница создания/отправки оповещений на email.
 */
export default function AdminCreateEmailPage() {
  useTitle('Оповещения пользователей');
  const { letterPreview, status } = useSelector((state) => state.notification);
  const [previewHeight, setPreviewHeight] = useState(0);

  // Подгон высоты предпросмотра под высоту собранного письма.
  const handlePreviewLoad = (event) => {
    const frameDocument = event.currentTarget.contentDocument;

    if (!frameDocument) {
      return;
    }

    const height = Math.max(
      frameDocument.documentElement?.scrollHeight || 0,
      frameDocument.body?.scrollHeight || 0
    );

    if (height) {
      setPreviewHeight(height);
    }
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.wrapper__form}>
        <FormNotification loading={status === 'loading'} />
      </div>

      <aside className={styles.preview}>
        <div className={styles.preview__head}>
          <h2 className={styles.preview__title}>Предпросмотр письма</h2>
          {letterPreview && (
            <span className={styles.preview__hint}>Так письмо увидят получатели</span>
          )}
        </div>

        <div className={styles.preview__body}>
          {letterPreview ? (
            <iframe
              className={styles.preview__frame}
              style={previewHeight ? { height: `${previewHeight}px` } : undefined}
              title="Предпросмотр письма"
              srcDoc={letterPreview}
              sandbox="allow-same-origin"
              onLoad={handlePreviewLoad}
            />
          ) : (
            <p className={styles.preview__placeholder}>
              Заполните поля и нажмите «Проверить» — здесь появится готовое письмо с картинками,
              тегами и подписью.
            </p>
          )}

          {status === 'loading' && (
            <span className={styles.preview__loading}>Формируем предпросмотр...</span>
          )}
        </div>
      </aside>
    </div>
  );
}
