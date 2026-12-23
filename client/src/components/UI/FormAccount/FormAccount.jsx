import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';

import CommonInput from '../SimpleInput/CommonInput';
import IconEdit from '../../icons/IconEdit';
import { validateUsername } from '../../../utils/validatorService';
import Button from '../Button/Button';
import { putUsername } from '../../../redux/features/api/user-settings/putUsername';
import { checkAuth } from '../../../api/auth-check';
import { getAuth } from '../../../redux/features/authSlice';
import { getAlert } from '../../../redux/features/alertMessageSlice';
import { lsAccessToken } from '../../../constants/localstorage';
import InputAuth from '../InputAuth/InputAuth';

import styles from './FormAccount.module.css';

/**
 * Форма для изменения данных аккаунта.
 */
function FormAccount({ role, username, email }) {
  const dispatch = useDispatch();
  const [isEditing, setIsEditing] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ defaultValues: { username }, mode: 'all' });

  const handleStartEditing = () => {
    reset({ username });
    setIsEditing(true);
  };

  const handleCancelEditing = () => {
    reset({ username });
    setIsEditing(false);
  };

  // отправка запроса создания Эвента на сервер
  const onSubmit = (dataForm) => {
    dispatch(putUsername({ username: dataForm.username })).then((dataUpdatedUsername) => {
      if (dataUpdatedUsername.meta.requestStatus === 'fulfilled') {
        // Запрос обновленных данных профиля и обновление стора на клиенте.
        checkAuth().then((response) => {
          if (!response || response.data.success !== true) {
            return;
          }

          // Обновление данных пользователя в хранилище.
          dispatch(getAuth({ status: true, user: response.data.user }));

          // Обновление accessToken в локальном хранилище.
          localStorage.setItem(lsAccessToken, response.data.accessToken);
          setIsEditing(false);
          dispatch(
            getAlert({
              message: dataUpdatedUsername.payload.message,
              type: 'success',
              isOpened: true,
            })
          );
        });
      }
    });
  };

  return (
    <div className={styles.wrapper}>
      {isEditing ? (
        <form onSubmit={handleSubmit(onSubmit)}>
          <InputAuth
            label={'Логин'}
            register={validateUsername(register)}
            validationText={errors.username?.message || ''}
            input={{ id: 'username', type: 'text' }}
          />

          <div className={styles.button__right}>
            <Button type={'button'} addCls="back" getClick={handleCancelEditing}>
              Отменить
            </Button>
            <Button type={'submit'} disabled={Boolean(errors.username)}>
              Сохранить
            </Button>
          </div>
        </form>
      ) : (
        <div className={styles.infoRow}>
          <span className={styles.infoLabel}>Логин:</span>
          <span className={styles.infoValue}>{username}</span>
          <IconEdit
            squareSize={18}
            getClick={handleStartEditing}
            tooltip="Изменить логин"
          />
        </div>
      )}

      <div className={styles.infoRow}>
        <span className={styles.infoLabel}>Основной email:</span>
        <span className={styles.infoValue}>{email || '—'}</span>
      </div>
    </div>
  );
}

export default FormAccount;
