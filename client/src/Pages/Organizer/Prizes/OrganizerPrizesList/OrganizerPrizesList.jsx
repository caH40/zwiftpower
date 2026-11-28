import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

import { fetchPrizes } from '../../../../redux/features/api/prizes/fetchPrizes';
import { fetchPrizeDelete } from '../../../../redux/features/api/prizes/fetchPrizeDelete';
import TablePrizes from '../../../../components/Tables/TablePrizes/TablePrizes';
import { getTimerLocal } from '../../../../utils/date-local';

// Подписи видов источника для таблицы.
const sourceLabels = {
  event: 'заезд',
  stage: 'этап',
  gc: 'генерал',
};

// Подписи статусов розыгрыша для таблицы.
const statusLabels = {
  pending: 'Не разыгран',
  approval: 'На утверждении',
  finished: 'Завершён',
};

/**
 * Ссылка на страницу протокола-источника розыгрыша.
 *
 * @param {Object} source - Данные источника.
 * @returns {string} Ссылка на страницу протокола.
 */
const getSourceUrl = (source) => {
  if (source.type === 'event') {
    return `/race/results/${source.eventId}`;
  }

  if (source.type === 'stage') {
    return `/series/${source.seriesUrlSlug}/results/stage/${source.stageOrder}`;
  }

  return `/series/${source.seriesUrlSlug}/results`;
};

/**
 * Ссылка на страницу розыгрыша по источнику.
 *
 * @param {Object} source - Данные источника.
 * @returns {string} Ссылка на страницу розыгрыша.
 */
const getDrawUrl = (source) => {
  if (source.type === 'event') {
    return `/race/draws/${source.eventId}`;
  }

  if (source.type === 'stage') {
    return `/series/${source.seriesUrlSlug}/draws/stage/${source.stageOrder}`;
  }

  return `/series/${source.seriesUrlSlug}/draws`;
};

/**
 * Страница со всеми призами, созданными Организатором.
 */
export default function OrganizerPrizesList() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { prizes, status } = useSelector((state) => state.prizes);

  // Получение списка розыгрышей призов организатора.
  useEffect(() => {
    dispatch(fetchPrizes());
  }, [dispatch]);

  const rows = prizes.map((prize) => ({
    id: prize._id,
    number: prize.number,
    imageUrl: prize.source.imageUrl,
    name: prize.source.name,
    sourceLabel: sourceLabels[prize.source.type],
    sourceDate: prize.sourceDate ? getTimerLocal(prize.sourceDate, 'DDMMYYHm') : '',
    sourceUrl: getSourceUrl(prize.source),
    prizeName: prize.prizeName,
    prizeUrl: prize.prizeUrl,
    description: prize.rules || '—',
    prizeQuantity: prize.quantity,
    statusLabel: statusLabels[prize.status] || '—',
    drawnDate: prize.drawnAt ? getTimerLocal(prize.drawnAt, 'DDMMYYHm') : '—',
    drawUrl: getDrawUrl(prize.source),
  }));

  // Переход на страницу редактирования розыгрыша.
  const editDraw = (prizeId) => {
    navigate(`/organizer/prizes/edit/${prizeId}`);
  };

  // Удаление розыгрыша приза.
  const deleteDraw = async (prizeId, prizeName) => {
    const confirmed = window.confirm(
      `Вы действительно хотите удалить розыгрыш приза "${prizeName}"?`
    );

    if (!confirmed) {
      return;
    }

    try {
      await dispatch(fetchPrizeDelete({ prizeId })).unwrap();
    } catch {
      // Текст ошибки уже показан в алерте из thunk.
    }
  };

  if (status === 'loading' && !prizes.length) {
    return <section>Загрузка розыгрышей…</section>;
  }

  if (!prizes.length) {
    return <section>Розыгрышей призов пока нет.</section>;
  }

  return (
    <section>
      <TablePrizes draws={rows} onEdit={editDraw} onDelete={deleteDraw} />
    </section>
  );
}
