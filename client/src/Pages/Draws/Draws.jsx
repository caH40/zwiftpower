import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';

import { fetchPrizesBySource } from '../../redux/features/api/prizes/fetchPrizesBySource';
import { resetDrawPrizes } from '../../redux/features/api/prizes/prizesSlice';
import { fetchResultEvent } from '../../redux/features/api/eventResultSlice';
import { getAlert } from '../../redux/features/alertMessageSlice';
import IconEdit from '../../components/icons/IconEdit';
import Button from '../../components/UI/Button/Button';
import PopupDrawStart from '../../components/PopupDrawStart/PopupDrawStart';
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
  const { resultsPrepared } = useSelector((state) => state.fetchEventResult);
  const { organizer } = useSelector((state) => state.checkAuth.value.user);

  const [activePrize, setActivePrize] = useState(null);

  const sourceType = eventId ? 'event' : stageOrder ? 'stage' : 'gc';

  useTitle('Розыгрыш призов');

  // Получение розыгрышей призов по источнику.
  useEffect(() => {
    dispatch(fetchPrizesBySource({ sourceType, eventId, urlSlug, stageOrder }));

    return () => dispatch(resetDrawPrizes());
  }, [dispatch, sourceType, eventId, urlSlug, stageOrder]);

  // Финишный протокол заезда — участники для запуска розыгрыша.
  useEffect(() => {
    if (eventId) {
      dispatch(fetchResultEvent(eventId));
    }
  }, [dispatch, eventId]);

  // Запуск розыгрыша: рандомайзер будет реализован отдельным шагом.
  const startDraw = () => {
    dispatch(
      getAlert({
        message: 'Запуск розыгрыша (рандомайзер) ещё не реализован',
        type: 'warning',
        isOpened: true,
      })
    );
    setActivePrize(null);
  };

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
            // Кнопка запуска и иконка модерации — только организатору, создавшему розыгрыш.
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

                {isPrizeOrganizer && (
                  <div className={styles.actions}>
                    <Button getClick={() => setActivePrize(prize)}>Начать</Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {activePrize && (
        <PopupDrawStart
          prize={activePrize}
          participants={resultsPrepared}
          onClose={() => setActivePrize(null)}
          onStart={startDraw}
        />
      )}
    </section>
  );
}
