import { useState } from 'react';
import cn from 'classnames/bind';

import TdRider from '../Tables/Td/TdRider';
import CategoryBox from '../CategoryBox/CategoryBox';
import Button from '../UI/Button/Button';
import ButtonClose from '../UI/ButtonClose/ButtonClose';

import tableStyles from '../Tables/Table.module.css';

import styles from './PopupDrawStart.module.css';

const cx = cn.bind(tableStyles);

/**
 * Модальное окно запуска розыгрыша приза.
 *
 * Показывает участников финишного протокола: чекбокс «участвует» (по умолчанию включён у всех),
 * позицию, категорию и блок райдера. Снятый чекбокс исключает участника из розыгрыша.
 *
 * @param {Object} props - Пропсы компонента.
 * @param {Object} props.prize - Розыгрыш приза.
 * @param {Array<Object>} props.participants - Участники финишного протокола.
 * @param {() => void} props.onClose - Закрытие окна.
 * @param {(excludedIds: number[]) => void} props.onStart - Запуск розыгрыша с исключёнными участниками.
 */
export default function PopupDrawStart({ prize, participants, onClose, onStart }) {
  const [excludedIds, setExcludedIds] = useState([]);

  // Переключение участия райдера в розыгрыше.
  const toggleParticipant = (profileId) => {
    setExcludedIds((prev) =>
      prev.includes(profileId)
        ? prev.filter((id) => id !== profileId)
        : [...prev, profileId]
    );
  };

  const participantsCount = participants.length - excludedIds.length;

  return (
    <div className={styles.wrapper} onClick={onClose}>
      <div className={styles.block} onClick={(e) => e.stopPropagation()}>
        <div className={styles.close}>
          <ButtonClose getClick={onClose} />
        </div>

        <h3 className={styles.title}>Розыгрыш приза «{prize.prizeName}»</h3>

        <p className={styles.hint}>
          Можно исключить некоторых участников из финишного протокола, сняв чекбокс в
          соответствующей строке.
        </p>

        <div className={styles.box__action}>
          <Button getClick={() => onStart(excludedIds)} disabled={!participantsCount}>
            Начать розыгрыш
          </Button>
          <span className={styles.counter}>
            Участвует: {participantsCount} из {participants.length}
          </span>
        </div>

        <div className={styles.wrapper__table}>
          <table className={cx('table')}>
            <thead>
              <tr>
                <th className={`${styles.cell} ${cx('centerTd')}`}>Участвует</th>
                <th className={`${styles.cell} ${cx('centerTd')}`}>Позиция</th>
                <th className={styles.cell}>Категория</th>
                <th>Райдер</th>
              </tr>
            </thead>
            <tbody>
              {participants.map((participant) => (
                <tr
                  className={cx('hover')}
                  key={participant._id || participant.profileId}
                >
                  <td className={`${styles.cell} ${cx('centerTd')}`}>
                    <input
                      type="checkbox"
                      checked={!excludedIds.includes(participant.profileId)}
                      onChange={() => toggleParticipant(participant.profileId)}
                    />
                  </td>
                  <td className={`${styles.cell} ${cx('centerTd')}`}>
                    {participant.rankEvent ?? '—'}
                  </td>
                  <td className={styles.cell}>
                    <CategoryBox
                      showLabel={true}
                      label={participant.subgroupLabel}
                      circle={true}
                    />
                  </td>
                  <TdRider
                    profile={
                      participant.profileData || {
                        firstName: '—',
                        lastName: '',
                        imageSrc: null,
                        countryAlpha3: null,
                        gender: null,
                      }
                    }
                    profileId={participant.profileId}
                  />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
