import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import classnames from 'classnames/bind';

import ButtonClose from '../UI/ButtonClose/ButtonClose';
import HighlightValueMax from '../Tables/Td/HighlightValueMax';
import { fetchAthleteSegments } from '../../redux/features/api/segments/fetchSegments';
import { resetAthleteSegments } from '../../redux/features/api/segments/segmentsSlice';
import { secondesToTimeThousandths } from '../../utils/date-convert';

import tableStyles from '../Tables/Table.module.css';

import styles from './PopupSegmentsAthlete.module.css';

const cx = classnames.bind(tableStyles);

/**
 * Подпись прохождения сегмента: круг и номер попытки внутри круга.
 *
 * @param {Object} result - Результат атлета на сегменте.
 * @returns {string|number} Подпись прохождения.
 */
function getPassageLabel(result) {
  const passCount = result.passCount ?? 1;

  if (passCount > 1) {
    return `${result.lap} / ${result.pass ?? 1}`;
  }

  return result.lap ?? result.attempt;
}

/**
 * Модальное окно со всеми результатами атлета на сегментах заезда.
 *
 * @param {Object} props - Пропсы компонента.
 * @param {string|number} props.eventId - Id заезда в Zwift.
 * @param {number} props.athleteId - Id атлета в Zwift.
 * @param {() => void} props.onClose - Закрытие окна.
 */
export default function PopupSegmentsAthlete({ eventId, athleteId, onClose }) {
  const dispatch = useDispatch();
  const { athlete, athleteStatus, error } = useSelector((state) => state.segments);

  useEffect(() => {
    dispatch(fetchAthleteSegments({ eventId, athleteId }));

    return () => dispatch(resetAthleteSegments());
  }, [dispatch, eventId, athleteId]);

  const results = athlete?.results ?? [];
  const riderName = results.length
    ? [results[0].firstName, results[0].lastName].filter(Boolean).join(' ')
    : `ZwiftId ${athleteId}`;

  return (
    <div className={styles.wrapper} onClick={onClose}>
      <div className={styles.block} onClick={(e) => e.stopPropagation()}>
        <div className={styles.close}>
          <ButtonClose getClick={onClose} />
        </div>

        <h3 className={styles.title}>Сегменты райдера {riderName}</h3>

        {athleteStatus === 'loading' && <p className={styles.message}>Загрузка данных…</p>}

        {athleteStatus === 'rejected' && (
          <p className={styles.message}>
            {error || 'Не удалось получить результаты атлета на сегментах.'}
          </p>
        )}

        {athleteStatus === 'resolved' && !results.length && (
          <p className={styles.message}>Результатов на сегментах нет.</p>
        )}

        {!!results.length && (
          <div className={styles.wrapper__table}>
            <table className={cx('table', styles.tableLeft)}>
              <thead>
                <tr>
                  <th>Сегмент</th>
                  <th>Круг / попытка</th>
                  <th>Время</th>
                  <th>Мощность</th>
                  <th>Удельная мощность</th>
                </tr>
              </thead>
              <tbody>
                {results.map((result) => (
                  <tr
                    className={cx('hover')}
                    key={`${result.segmentId}-${result.attempt}`}
                  >
                    <td>{result.segmentName || `Сегмент ${result.segmentId}`}</td>
                    <td>{getPassageLabel(result)}</td>
                    <td>{secondesToTimeThousandths(result.elapsedSeconds * 1000)}</td>
                    <td>
                      {result.avgPower != null ? (
                        <HighlightValueMax
                          valueCPRounded={result.avgPower}
                          dimensionValue={'вт'}
                        />
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      {result.wattsPerKg != null ? (
                        <HighlightValueMax
                          valueCPRounded={result.wattsPerKg}
                          dimensionValue={'вт/кг'}
                        />
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
