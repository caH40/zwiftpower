import { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useParams, useSearchParams } from 'react-router-dom';

import {
  getUnsubscribeNotifications,
  updateUnsubscribeNotifications,
} from '../../api/unsubscribeNotifications';
import Button from '../../components/UI/Button/Button';
import CheckboxSimple from '../../components/UI/Checkbox/CheckboxSimple';
import IconEmail from '../../components/icons/IconEmail';
import useTitle from '../../hook/useTitle';

import styles from './UnsubscribeNotifications.module.css';

// Порядок и описания рассылок соответствуют настройкам в профиле.
const NOTIFICATION_OPTIONS = [
  {
    key: 'news',
    title: 'Новости',
    description: 'Новости проекта и важные объявления сайта.',
  },
  {
    key: 'events',
    title: 'Заезды',
    description: 'Письма с предстоящими заездами и событиями Zwift.',
  },
  {
    key: 'development',
    title: 'Разработка сайта',
    description: 'Сообщения об обновлениях и изменениях на сайте.',
  },
];

const normalizeNotifications = (values) => ({
  news: Boolean(values?.news),
  events: Boolean(values?.events),
  development: Boolean(values?.development),
});

const isSameNotifications = (first, second) =>
  NOTIFICATION_OPTIONS.every(({ key }) => first?.[key] === second?.[key]);

/**
 * Публичная страница управления рассылками по токену из письма.
 */
export default function UnsubscribeNotifications() {
  useTitle('Управление рассылками');

  const { token: tokenFromPath } = useParams();
  const [searchParams] = useSearchParams();
  const token = tokenFromPath || searchParams.get('token') || '';
  const [status, setStatus] = useState('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [email, setEmail] = useState('');
  const [saved, setSaved] = useState(null);
  const [selected, setSelected] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    let isCancelled = false;

    async function load() {
      setStatus('loading');
      setErrorMessage('');
      setSaveMessage('');
      setSaveError('');

      if (!token) {
        setStatus('error');
        setErrorMessage('В ссылке отсутствует токен. Откройте ссылку из письма полностью.');
        return;
      }

      try {
        const response = await getUnsubscribeNotifications(token);

        if (isCancelled) {
          return;
        }

        const notifications = normalizeNotifications(response.data?.notifications);
        setEmail(response.data?.email ?? '');
        setSaved(notifications);
        setSelected(notifications);
        setStatus('ready');
      } catch (error) {
        if (isCancelled) {
          return;
        }

        setStatus('error');
        setErrorMessage(
          error?.response?.data?.message ||
            'Не удалось загрузить настройки рассылок. Попробуйте открыть ссылку ещё раз.'
        );
      }
    }

    load();

    return () => {
      isCancelled = true;
    };
  }, [token]);

  const isDirty = useMemo(
    () => Boolean(saved && selected) && !isSameNotifications(saved, selected),
    [saved, selected]
  );

  const hasSubscriptions = useMemo(
    () => Boolean(selected) && Object.values(selected).some(Boolean),
    [selected]
  );

  const handleCheckboxChange = (event) => {
    const { name, checked } = event.target;

    setSelected((prev) => ({ ...prev, [name]: checked }));
    setSaveMessage('');
    setSaveError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!selected || !isDirty || isSaving) {
      return;
    }

    setIsSaving(true);
    setSaveMessage('');
    setSaveError('');

    try {
      const response = await updateUnsubscribeNotifications(token, selected);
      const notifications = normalizeNotifications(response.data?.notifications);

      setSaved(notifications);
      setSelected(notifications);
      setSaveMessage(response.message || 'Настройки рассылок сохранены.');
    } catch (error) {
      setSaveError(
        error?.response?.data?.message ||
          'Не удалось сохранить настройки рассылок. Попробуйте ещё раз.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className={styles.wrapper}>
      <Helmet>
        <meta name="robots" content="noindex, nofollow" />
        <meta name="referrer" content="no-referrer" />
      </Helmet>

      <div className={styles.card}>
        <header className={styles.header}>
          <div className={styles.icon}>
            <IconEmail squareSize={26} color="#ffffff" />
          </div>
          <div>
            <h1 className={styles.title}>Управление рассылками</h1>
            <p className={styles.subtitle}>Выберите, какие письма хотите получать от ZwiftPower.ru</p>
          </div>
        </header>

        {status === 'loading' && (
          <div className={styles.content} role="status">
            <p className={styles.loading}>Загружаем настройки рассылок…</p>
          </div>
        )}

        {status === 'error' && (
          <div className={styles.content}>
            <div className={styles.errorBox} role="alert">
              {errorMessage}
            </div>
            <p className={styles.note}>
              Если ссылка устарела, войдите в личный кабинет и откройте настройки уведомлений
              в профиле.
            </p>
            <Link className={styles.link} to="/">
              Вернуться на главную
            </Link>
          </div>
        )}

        {status === 'ready' && selected && (
          <form className={styles.content} onSubmit={handleSubmit}>
            <p className={styles.email}>
              Письма отправляются на <strong>{email}</strong>
            </p>

            <fieldset className={styles.fieldset} disabled={isSaving}>
              <legend className={styles.legend}>Я хочу получать письма:</legend>

              <div className={styles.options}>
                {NOTIFICATION_OPTIONS.map((option) => (
                  <label key={option.key} className={styles.option} htmlFor={option.key}>
                    <CheckboxSimple
                      id={option.key}
                      name={option.key}
                      checked={selected[option.key]}
                      handleCheckboxChange={handleCheckboxChange}
                      disabled={isSaving}
                    />
                    <span>
                      <span className={styles.optionTitle}>{option.title}</span>
                      <span className={styles.optionDescription}>{option.description}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            {!hasSubscriptions && (
              <p className={styles.notice}>
                Сейчас вы не получаете ни одной рассылки. Отметьте нужные пункты, чтобы снова
                подписаться.
              </p>
            )}

            <div className={styles.actions}>
              <p className={styles.hint}>
                Снимите галочку, чтобы отписаться от выбранной рассылки. Остальные настройки
                не изменятся.
              </p>
              <Button type="submit" disabled={isSaving || !isDirty}>
                {isSaving ? 'Сохраняем…' : 'Сохранить настройки'}
              </Button>
            </div>

            {saveMessage && (
              <p className={styles.success} role="status">
                {saveMessage}
              </p>
            )}

            {saveError && (
              <p className={styles.error} role="alert">
                {saveError}
              </p>
            )}

            <p className={styles.note}>
              Ссылка персональная и действует 30 дней. Не пересылайте её другим людям. Для
              отписки не нужен вход в аккаунт.
            </p>
          </form>
        )}
      </div>
    </section>
  );
}
