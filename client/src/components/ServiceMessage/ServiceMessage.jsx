import { useCallback, useState } from 'react';
import { useDispatch } from 'react-redux';

import { IconBell } from '../icons/IconBell';
import { useWebSocket } from '../../hook/useWebSocket';
import ServiceMessagePopup from '../ServiceMessagePopup/ServiceMessagePopup';
import { fetchPutServiceMessages } from '../../redux/features/api/service-message/fetchServiceMessage';

import styles from './ServiceMessage.module.css';

export default function ServiceMessage() {
  const [serverData, setServerData] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isHover, setIsHover] = useState(false);

  const dispatch = useDispatch();

  const countNotReadMessages = serverData.filter((m) => !m.isRead).length;

  // Работа с вебсокетом.
  useWebSocket(setServerData);

  /**
   * Отметка всех непрочитанных сообщений как прочитанных (при закрытии попапа).
   */
  const markUnreadAsRead = useCallback(() => {
    const unreadIds = serverData.filter((m) => !m.isRead).map((m) => m._id);

    if (!unreadIds.length) {
      return;
    }

    // Оптимистичное обновление, чтобы счётчик уменьшился сразу.
    setServerData((prev) =>
      prev.map((message) =>
        unreadIds.includes(message._id) ? { ...message, isRead: true } : message
      )
    );

    dispatch(fetchPutServiceMessages({ messageId: unreadIds }));
  }, [dispatch, serverData]);

  const closePopup = () => {
    markUnreadAsRead();
    setIsOpen(false);
  };

  const togglePopup = () => {
    if (isOpen) {
      markUnreadAsRead();
      setIsOpen(false);
      return;
    }

    setIsOpen(true);
  };

  return (
    <div
      className={styles.wrapper}
      onClick={togglePopup}
      onMouseDown={(e) => e.stopPropagation()}
      onMouseEnter={() => setIsHover(true)}
      onMouseLeave={() => setIsHover(false)}
    >
      <div
        className={styles.bellContainer}
        aria-label={`У вас ${countNotReadMessages} непрочитанных сообщений`}
      >
        <IconBell squareSize={20} isActive={isOpen} isHover={isHover} />
      </div>

      {countNotReadMessages > 0 && (
        <div className={styles.messageContainer}>
          <span className={styles.messages}>{countNotReadMessages}</span>
        </div>
      )}

      <ServiceMessagePopup
        messages={serverData}
        isOpen={isOpen}
        onClose={closePopup}
        setIsHover={setIsHover}
      />
    </div>
  );
}
