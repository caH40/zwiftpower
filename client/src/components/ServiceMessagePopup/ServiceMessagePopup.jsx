import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import cn from 'classnames/bind';

import { fetchPutServiceMessages } from '../../redux/features/api/service-message/fetchServiceMessage';
import { getTimerLocal } from '../../utils/date-local';
import { serviceMessagesLimit } from '../../assets/constants';

import styles from './ServiceMessagePopup.module.css';

const cx = cn.bind(styles);

/**
 * @param {Object[]} messages - массив сообщений
 * @param {string} messages._id
 * @param {string} messages.title
 * @param {string} messages.text
 * @param {string} [messages.entityUrl]
 * @param {string} [messages.externalEntityUrl]
 * @param {string} [messages.entityLogo]
 * @param {boolean} messages.isRead
 * @param {string} messages.createdAt
 * @param {boolean} isOpen - состояние открытия попапа
 * @param {Function} onClose - функция для закрытия попапа
 * @param {Function} setIsHover - Функция контроля ховер эффекта на колоколе.
 */
export default function ServiceMessagePopup({ messages, isOpen, onClose, setIsHover }) {
  const popupRef = useRef(null);
  // Сообщения, по которым уже отправлен запрос на отметку о прочтении.
  const markedRef = useRef(new Set());
  const dispatch = useDispatch();

  // Закрытие при клике вне попапа
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (popupRef.current && !popupRef.current.contains(e.target)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  if (!isOpen) return null;

  // Показываем 12 последних сообщений; если непрочитанных больше — только их, полностью.
  const unreadMessages = messages.filter((msg) => !msg.isRead);
  const displayedMessages =
    unreadMessages.length > serviceMessagesLimit
      ? unreadMessages
      : messages.slice(0, serviceMessagesLimit);

  /**
   * Отметка сообщения как прочитанного.
   *
   * @param {string} _id - Id сообщения.
   */
  const markAsRead = async (_id) => {
    if (markedRef.current.has(_id)) {
      return;
    }

    markedRef.current.add(_id);

    try {
      await dispatch(fetchPutServiceMessages({ messageId: _id })).unwrap();
    } catch (error) {
      markedRef.current.delete(_id);
      console.error(error); // eslint-disable-line
    }
  };

  /**
   * Отметка сообщения как прочитанного при наведении курсора.
   *
   * @param {Object} msg - Сообщение.
   */
  const handleMouseEnter = (msg) => {
    if (msg.isRead) {
      return;
    }

    markAsRead(msg._id);
  };

  /**
   * Отметка сообщения как прочитанного при клике (для устройств без наведения).
   *
   * @param {Object} msg - Сообщение.
   */
  const handleClick = (msg) => {
    setIsHover(false);

    if (!msg.isRead) {
      markAsRead(msg._id);
    }
  };

  return (
    <div className={styles.popup} ref={popupRef} onMouseLeave={() => onClose()}>
      {displayedMessages.length === 0 ? (
        <div className={styles.empty}>Нет сообщений</div>
      ) : (
        displayedMessages.map((msg) => (
          <Link
            key={msg._id}
            to={msg.entityUrl || msg.externalEntityUrl || '#'}
            className={cx('messageContainer', { unread: !msg.isRead })}
            onMouseEnter={() => handleMouseEnter(msg)}
            onClick={() => handleClick(msg)}
          >
            {msg.entityLogo ? (
              <img
                src={msg.entityLogo}
                width={36}
                height={36}
                alt="Logo"
                className={styles.entityLogo}
              />
            ) : (
              <div className={styles.emptyLogo}>?</div>
            )}

            <div className={styles.message}>
              <div className={styles.title}>{msg.title}</div>
              <div className={styles.text}>{msg.text}</div>
              <div className={styles.date}>{getTimerLocal(msg.createdAt, 'DDMMYYHm')}</div>
            </div>
          </Link>
        ))
      )}
    </div>
  );
}
