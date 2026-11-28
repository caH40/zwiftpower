import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { fetchPrizeDrawsByEvent } from '../../../redux/features/api/prizes/fetchPrizeDrawsByEvent';

import styles from '../Table.module.css';

/**
 * Ячейка таблицы с количеством разыгрываемых призов по заезду.
 */
function TdPrizeDraw({ eventId }) {
  const dispatch = useDispatch();
  const { drawsByEvent } = useSelector((state) => state.prizes);
  const draws = drawsByEvent[eventId];

  // Розыгрыши призов по заезду запрашиваются один раз и кешируются в сторе.
  useEffect(() => {
    if (eventId && draws === undefined) {
      dispatch(fetchPrizeDrawsByEvent({ eventId }));
    }
  }, [dispatch, eventId, draws]);

  if (!draws?.length) {
    return <td></td>;
  }

  const quantity = draws.reduce((sum, draw) => sum + (draw.quantity || 0), 0);

  return <td className={styles.centerTd}>{quantity}</td>;
}

export default TdPrizeDraw;
