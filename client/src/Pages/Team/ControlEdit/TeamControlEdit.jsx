import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';

import FormCreateTeam from '../../../components/UI/FormTeam/FormCreateTeam';
import ButtonSimple from '../../../components/UI/ButtonSimple/ButtonSimple';
import { fetchGetTeam, fetchPostCloseTeam } from '../../../redux/features/api/team/fetchTeam';
import { getAlert } from '../../../redux/features/alertMessageSlice';
import { checkAuth } from '../../../redux/features/authSlice';

import styles from './TeamControlEdit.module.css';

/**
 * Страница редактирования настроек команды. (Описание, изображения.)
 */
export default function TeamControlEditPage() {
  const { urlSlug } = useParams();

  const { team } = useSelector((state) => state.team);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Статус отправки запроса на расформирование команды.
  const [loadingClose, setLoadingClose] = useState(false);

  const onSuccessUpdate = () => dispatch(fetchGetTeam({ urlSlug }));

  /**
   * Расформирование команды: все участники, включая капитана, удаляются из команды.
   */
  const closeTeam = async () => {
    const confirm = window.confirm(
      `Расформировать команду "${team?.name}"? Все участники, включая вас, покинут команду. Данные и страницы команды сохранятся.`
    );

    if (!confirm) {
      dispatch(
        getAlert({ message: 'Отмена расформирования команды', type: 'warning', isOpened: true })
      );
      return;
    }

    try {
      setLoadingClose(true);

      const data = await dispatch(fetchPostCloseTeam()).unwrap();

      dispatch(getAlert({ message: data.message, type: 'success', isOpened: true }));

      // Обновление данных авторизации (пользователь больше не состоит в команде).
      dispatch(checkAuth());
      navigate(`/teams/${urlSlug}/members`);
    } catch (error) {
      dispatch(getAlert({ message: error, type: 'error', isOpened: true }));
    } finally {
      setLoadingClose(false);
    }
  };

  return (
    <div className={styles.wrapper}>
      <FormCreateTeam team={team} onSuccessUpdate={onSuccessUpdate} />

      <div className={styles.danger}>
        <h4 className={styles.danger__title}>Расформирование команды</h4>
        <p className={styles.danger__text}>
          После расформирования все участники, включая капитана, удаляются из состава команды.
          Страница команды и её данные сохраняются, вступление в команду становится недоступным.
        </p>
        <ButtonSimple theme="orange" onClick={closeTeam} disabled={loadingClose}>
          {loadingClose ? 'Расформирование...' : 'Расформировать команду'}
        </ButtonSimple>
      </div>
    </div>
  );
}
