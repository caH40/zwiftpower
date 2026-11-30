import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';

import FormCreateTeam from '../../../components/UI/FormTeam/FormCreateTeam';
import ButtonSimple from '../../../components/UI/ButtonSimple/ButtonSimple';
import PopupTeamClose from '../../../components/UI/PopupTeamClose/PopupTeamClose';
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

  // Отображение модального окна расформирования команды.
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  // Статус отправки запроса на расформирование команды.
  const [loadingClose, setLoadingClose] = useState(false);

  const onSuccessUpdate = () => dispatch(fetchGetTeam({ urlSlug }));

  /**
   * Расформирование команды: все участники, включая капитана, удаляются из команды.
   */
  const closeTeam = async () => {
    try {
      setLoadingClose(true);

      const data = await dispatch(fetchPostCloseTeam()).unwrap();

      dispatch(getAlert({ message: data.message, type: 'success', isOpened: true }));

      setIsPopupOpen(false);

      // Обновление данных авторизации (пользователь больше не состоит в команде).
      dispatch(checkAuth());
      navigate(`/teams/${urlSlug}/members`);
    } catch (error) {
      dispatch(getAlert({ message: error, type: 'error', isOpened: true }));
    } finally {
      setLoadingClose(false);
    }
  };

  /**
   * Закрытие модального окна без расформирования команды.
   */
  const cancelClose = () => {
    setIsPopupOpen(false);
    dispatch(
      getAlert({ message: 'Отмена расформирования команды', type: 'warning', isOpened: true })
    );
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
        <ButtonSimple type="button" theme="red" onClick={() => setIsPopupOpen(true)}>
          Расформировать команду
        </ButtonSimple>
      </div>

      {isPopupOpen && (
        <PopupTeamClose
          teamName={team?.name}
          loading={loadingClose}
          onClose={cancelClose}
          onConfirm={closeTeam}
        />
      )}
    </div>
  );
}
