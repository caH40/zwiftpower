import { useState } from 'react';

import ButtonSimple from '../ButtonSimple/ButtonSimple';
import ButtonClose from '../ButtonClose/ButtonClose';

import styles from './PopupTeamClose.module.css';

/**
 * Модальное окно подтверждения расформирования команды.
 * Для защиты от миссклика требуется ввести название команды.
 *
 * @param {Object} props - Пропсы компонента.
 * @param {string} props.teamName - Название команды.
 * @param {boolean} [props.loading] - Статус отправки запроса на расформирование.
 * @param {() => void} props.onClose - Закрытие окна.
 * @param {() => void} props.onConfirm - Подтверждение расформирования.
 */
export default function PopupTeamClose({ teamName, loading, onClose, onConfirm }) {
  const [value, setValue] = useState('');

  // Кнопка подтверждения доступна только при точном совпадении названия команды.
  const isTeamNameMatched = value.trim() === String(teamName || '').trim();

  const close = () => {
    if (loading) {
      return;
    }

    onClose();
  };

  return (
    <div className={styles.wrapper} onClick={close}>
      <div className={styles.block} onClick={(e) => e.stopPropagation()}>
        <div className={styles.close}>
          <ButtonClose getClick={close} />
        </div>

        <h3 className={styles.title}>Расформирование команды</h3>

        <p className={styles.hint}>
          Все участники, включая капитана, покинут команду. Страницы и данные команды
          сохранятся. Для подтверждения введите название команды «{teamName}».
        </p>

        <input
          className={styles.input}
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Название команды"
          disabled={loading}
          autoFocus
        />

        <div className={styles.actions}>
          <ButtonSimple type="button" onClick={close} disabled={loading}>
            Отмена
          </ButtonSimple>

          <ButtonSimple
            type="button"
            theme="red"
            onClick={onConfirm}
            disabled={!isTeamNameMatched || loading}
          >
            {loading ? 'Расформирование...' : 'Расформировать'}
          </ButtonSimple>
        </div>
      </div>
    </div>
  );
}
