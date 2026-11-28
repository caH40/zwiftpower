import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router-dom';

import { fetchPrizes } from '../../../../redux/features/api/prizes/fetchPrizes';
import FormPrizes from '../../../../components/UI/FormPrizes/FormPrizes';

/**
 * Ссылка на источник розыгрыша для поля формы.
 *
 * @param {Object} source - Данные источника розыгрыша.
 * @returns {string} Ссылка на страницу протокола.
 */
const getSourceLink = (source) => {
  if (source.type === 'event') {
    return `/race/results/${source.eventId}`;
  }

  if (source.type === 'stage') {
    return `/series/${source.seriesUrlSlug}/results/stage/${source.stageOrder}`;
  }

  return `/series/${source.seriesUrlSlug}/results`;
};

/**
 * Страница редактирования Розыгрыша приза.
 */
export default function OrganizerPrizesCurrentEdit() {
  const { prizeId } = useParams();

  const dispatch = useDispatch();
  const { prizes, status } = useSelector((state) => state.prizes);

  // Получение списка розыгрышей, если он ещё не загружен.
  useEffect(() => {
    if (!prizes.length) {
      dispatch(fetchPrizes());
    }
  }, [dispatch, prizes.length]);

  const prize = prizes.find((elm) => elm._id === prizeId);

  if (status === 'loading' && !prize) {
    return <section>Загрузка розыгрыша…</section>;
  }

  if (!prize) {
    return <section>Розыгрыш приза не найден.</section>;
  }

  const draw = {
    sourceLink: getSourceLink(prize.source),
    source: prize.source,
    prizeName: prize.prizeName,
    prizeUrl: prize.prizeUrl,
    prizeQuantity: prize.quantity,
    rules: prize.rules,
  };

  return (
    <section>
      <FormPrizes isCreating={false} draw={draw} prizeId={prize._id} />
    </section>
  );
}
