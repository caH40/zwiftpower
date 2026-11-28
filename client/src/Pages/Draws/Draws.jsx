import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';

import { fetchPrizesBySource } from '../../redux/features/api/prizes/fetchPrizesBySource';
import { resetDrawPrizes } from '../../redux/features/api/prizes/prizesSlice';
import IconEdit from '../../components/icons/IconEdit';
import { getTimerLocal } from '../../utils/date-local';
import useTitle from '../../hook/useTitle';

import styles from './Draws.module.css';

/**
 * Страница розыгрыша призов.
 *
 * Работает для трёх источников:
 * - заезд: /race/draws/:eventId
 * - этап серии: /series/:urlSlug/draws/stage/:stageOrder
 * - генеральная классификация: /series/:urlSlug/draws
 */
export default function Draws() {
  const { eventId, urlSlug, stageOrder } = useParams();

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { drawPrizes, statusDraw } = useSelector((state) => state.prizes);
  const { organizer } = useSelector((state) => state.checkAuth.value.user);

  const sourceType = eventId ? 'event' : stageOrder ? 'stage' : 'gc';

  useTitle('Розыгрыш призов');

  // Получение розыгрышей призов по источнику.
  useEffect(() => {
    dispatch(fetchPrizesBySource({ sourceType, eventId, urlSlug, stageOrder }));

    return () => dispatch(resetDrawPrizes());
  }, [dispatch, sourceType, eventId, urlSlug, stageOrder]);

  let title = 'Розыгрыш призов';

  // Название и дата источника из первого розыгрыша; пока данных нет — подпись по идентификатору.
  const [sourcePrize] = drawPrizes;

  if (sourcePrize?.source?.name) {
    const sourceDate = sourcePrize.sourceDate
      ? ` — ${getTimerLocal(sourcePrize.sourceDate, 'DDMMYYHm')}`
      : '';
    title = `Розыгрыш призов: ${sourcePrize.source.name}${sourceDate}`;
  } else if (eventId) {
    title = `Розыгрыш призов по заезду ${eventId}`;
  } else if (stageOrder) {
    title = `Розыгрыш призов по серии "${urlSlug}", этап ${stageOrder}`;
  } else if (urlSlug) {
    title = `Розыгрыш призов по серии "${urlSlug}", генеральная классификация`;
  }

  return (
    <section className={styles.wrapper}>
      <h2 className={styles.title}>{title}</h2>

      {statusDraw === 'loading' && <p className={styles.message}>Загрузка розыгрыша…</p>}

      {statusDraw === 'resolved' && !drawPrizes.length && (
        <p className={styles.message}>Розыгрыш призов для этого события пока не создан.</p>
      )}

      {!!drawPrizes.length && (
        <ul className={styles.list}>
          {drawPrizes.map((prize) => {
            // Иконка модерации доступна только организатору, создавшему розыгрыш.
            const isPrizeOrganizer = Boolean(
              organizer &&
                prize.organizer &&
                String(prize.organizer) === String(organizer)
            );

            return (
              <li className={styles.card} key={prize._id}>
                <div className={styles.head}>
                  <span className={styles.number}>№ {prize.number}</span>

                  {prize.prizeUrl ? (
                    <a
                      className={styles.prize}
                      href={prize.prizeUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {prize.prizeName}
                    </a>
                  ) : (
                    <span className={styles.prize}>{prize.prizeName}</span>
                  )}

                  <span className={styles.status}>
                    {prize.status === 'drawn' ? 'Разыгран' : 'Розыгрыш не состоялся'}
                  </span>

                  {isPrizeOrganizer && (
                    <div className={styles.modify}>
                      <IconEdit
                        tooltip={'Редактирование розыгрыша'}
                        squareSize={20}
                        getClick={() => navigate(`/organizer/prizes/edit/${prize._id}`)}
                      />
                    </div>
                  )}
                </div>

                <p className={styles.quantity}>
                  Разыгрывается призов: <b>{prize.quantity}</b>
                </p>

                {prize.rules && <p className={styles.rules}>Правила: {prize.rules}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
