import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, useNavigate } from 'react-router-dom';

import { fetchPostOrganizerCreate } from '../../../redux/features/api/organizer/fetchOrganizerCreate';
import { getAlert } from '../../../redux/features/alertMessageSlice';
import { checkAuth } from '../../../redux/features/authSlice';
import Button from '../../../components/UI/Button/Button';
import InputSimple from '../../../components/UI/Input/InputSimple';
import OrganizerDocsLink from '../../../components/UI/OrganizerDocsLink/OrganizerDocsLink';
import useTitle from '../../../hook/useTitle';

import styles from './OrganizerCreate.module.css';

/**
 * Страница самостоятельного создания Организатора заездов.
 * После создания управление переносится в кабинет организатора (/organizer/*).
 */
export default function OrganizerCreate() {
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const { user } = useSelector((state) => state.checkAuth.value);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useTitle('Создание организатора');

  // Организатор уже создан, поэтому открывается кабинет организатора.
  if (user.organizer) {
    return <Navigate to="/organizer/main" replace />;
  }

  // Создание организатора доступно только пользователям с подтвержденным email.
  if (!user.emailConfirm) {
    return (
      <section className={styles.wrapper}>
        <h1 className={styles.title}>Создание организатора</h1>

        <OrganizerDocsLink
          to={'/documentation/organizer/create?extension=md'}
          tooltip={'Открыть инструкцию по созданию организатора'}
        />

        <p className={styles.description}>
          Создание организатора доступно только пользователям с подтвержденным email.
        </p>
        <p className={styles.description}>
          Подтвердите email по ссылке из письма, отправленного при регистрации, после чего
          обновите страницу.
        </p>
      </section>
    );
  }

  // Создание Организатора заездов.
  const submit = () => {
    dispatch(fetchPostOrganizerCreate({ name, shortName })).then((res) => {
      if (res.meta.requestStatus !== 'fulfilled') {
        return;
      }

      dispatch(getAlert({ message: res.payload.message, type: 'success', isOpened: true }));

      // Обновление данных пользователя, чтобы появился доступ к кабинету организатора.
      dispatch(checkAuth()).then(() => navigate('/organizer/main'));
    });
  };

  return (
    <section className={styles.wrapper}>
      <h1 className={styles.title}>Создание организатора</h1>

      <OrganizerDocsLink
        to={'/documentation/organizer/create?extension=md'}
        tooltip={'Открыть инструкцию по созданию организатора'}
      />

      <p className={styles.description}>
        Организатор заездов — это ваш профиль на сайте: через него вы управляете клубами в
        Звифте, создаёте заезды, серии и призы.
      </p>
      <p className={styles.description}>
        Название и короткое название после создания не изменяются: они используются в запросах
        и таблицах сайта.
      </p>

      <div className={styles.group}>
        <InputSimple
          label={'Название организатора'}
          id={'organizerName'}
          type={'text'}
          value={name}
          setValue={setName}
          autoComplete={'off'}
        />
      </div>

      <div className={styles.group}>
        <InputSimple
          label={'Короткое название (аббревиатура, до 6 знаков)'}
          id={'organizerShortName'}
          type={'text'}
          value={shortName}
          setValue={setShortName}
          autoComplete={'off'}
          maxLength={6}
        />
      </div>

      <div className={styles.button__right}>
        <Button getClick={submit} disabled={!name || !shortName}>
          Создать организатора
        </Button>
      </div>
    </section>
  );
}
