import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import cn from 'classnames/bind';

import { fetchPrizesBySource } from '../../redux/features/api/prizes/fetchPrizesBySource';
import { fetchPrizeStart } from '../../redux/features/api/prizes/fetchPrizeStart';
import { fetchPrizeApprove } from '../../redux/features/api/prizes/fetchPrizeApprove';
import { resetDrawPrizes } from '../../redux/features/api/prizes/prizesSlice';
import { fetchResultEvent } from '../../redux/features/api/eventResultSlice';
import IconEdit from '../../components/icons/IconEdit';
import CategoryBox from '../../components/CategoryBox/CategoryBox';
import TdRider from '../../components/Tables/Td/TdRider';
import Button from '../../components/UI/Button/Button';
import PopupDrawStart from '../../components/PopupDrawStart/PopupDrawStart';
import { getTimerLocal } from '../../utils/date-local';
import useTitle from '../../hook/useTitle';

import tableStyles from '../../components/Tables/Table.module.css';

import styles from './Draws.module.css';

const cx = cn.bind(tableStyles);

// Подписи статусов розыгрыша.
const statusLabels = {
  pending: 'Не разыгран',
  approval: 'На утверждении',
  finished: 'Розыгрыш завершён',
};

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

  // Запуск розыгрыша по выбранным участникам (исключённые из попапа не участвуют).
  const startDraw = async (excludedIds) => {
    if (!activePrize) {
      return;
    }

    const zwiftIds = resultsPrepared
      .map((participant) => participant.profileId)
      .filter((zwiftId) => !excludedIds.includes(zwiftId));

    try {
      await dispatch(
        fetchPrizeStart({
          prizeId: activePrize._id,
          zwiftIds,
          winnersCount: activePrize.quantity,
        })
      ).unwrap();

      setActivePrize(null);
    } catch {
      // Текст ошибки уже показан в алерте из thunk.
    }
  };

  // Утверждение результатов розыгрыша: статус «на утверждении» → «розыгрыш завершён».
  const approveDraw = async (prizeId) => {
    try {
      await dispatch(fetchPrizeApprove({ prizeId })).unwrap();
    } catch {
      // Текст ошибки уже показан в алерте из thunk.
    }
  };

  // Название и дата источника из первого розыгрыша; пока данных нет — подпись по идентификатору.
  const [sourcePrize] = drawPrizes;
  const sourceName = sourcePrize?.source?.name || null;
  const sourceDate = sourcePrize?.sourceDate
    ? ` — ${getTimerLocal(sourcePrize.sourceDate, 'DDMMYYHm')}`
    : '';
  // Название эвента и дата с временем — единая ссылка.
  const sourceTitle = sourceName ? `${sourceName}${sourceDate}` : null;

  let title = 'Розыгрыш призов';

  if (!sourceName) {
    if (eventId) {
      title = `Розыгрыш призов по заезду ${eventId}`;
    } else if (stageOrder) {
      title = `Розыгрыш призов по серии "${urlSlug}", этап ${stageOrder}`;
    } else if (urlSlug) {
      title = `Розыгрыш призов по серии "${urlSlug}", генеральная классификация`;
    }
  }

  return (
    <section className={styles.wrapper}>
      <h2 className={styles.title}>
        {sourceTitle ? (
          <>
            Розыгрыш призов:{' '}
            {eventId ? (
              <Link className={styles.title__link} to={`/race/results/${eventId}`}>
                {sourceTitle}
              </Link>
            ) : (
              sourceTitle
            )}
          </>
        ) : (
          title
        )}
      </h2>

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

            const isDrawn = !!prize.winners?.length;
            const isFinished = prize.status === 'finished';
            const isApproval = prize.status === 'approval';

            // Победителей до завершения розыгрыша видит только организатор:
            // остальные пользователи видят карточку как ещё не начавшийся розыгрыш.
            const showWinners = isDrawn && (isPrizeOrganizer || isFinished);
            const displayStatus = isFinished
              ? statusLabels.finished
              : isPrizeOrganizer
                ? statusLabels[prize.status]
                : statusLabels.pending;

            return (
              <li
                className={`${styles.card}${showWinners ? ` ${styles.card__white}` : ''}`}
                key={prize._id}
              >
                <div className={styles.head}>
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

                  <span className={styles.status}>{displayStatus || '—'}</span>

                  {isPrizeOrganizer && !isFinished && (
                    <div className={styles.modify}>
                      <IconEdit
                        tooltip={'Редактирование розыгрыша'}
                        squareSize={20}
                        getClick={() => navigate(`/organizer/prizes/edit/${prize._id}`)}
                      />
                    </div>
                  )}
                </div>

                {showWinners ? (
                  <div className={styles.winners}>
                    <p className={styles.winners__title}>Победители</p>

                    <table className={cx('table')}>
                      <thead>
                        <tr>
                          <th className={cx('centerTd')}>Позиция</th>
                          <th>Категория</th>
                          <th>Райдер</th>
                          <th>Название приза</th>
                        </tr>
                      </thead>
                      <tbody>
                        {prize.winners.map((winner) => {
                          const { profile } = winner;

                          const riderProfile = {
                            firstName: profile?.firstName || winner.name,
                            lastName: profile?.lastName || '',
                            imageSrc: profile?.imageSrc || null,
                            countryAlpha3: profile?.countryAlpha3 || null,
                            gender: profile?.male === false ? 'FEMALE' : 'MALE',
                          };

                          return (
                            <tr className={cx('hover')} key={winner.place}>
                              <td className={cx('centerTd')}>{winner.place}</td>
                              <td>
                                {profile?.category ? (
                                  <CategoryBox
                                    showLabel={true}
                                    label={profile.category}
                                    circle={true}
                                  />
                                ) : (
                                  '—'
                                )}
                              </td>
                              <TdRider profile={riderProfile} profileId={winner.zwiftId} />
                              <td>
                                {prize.prizeUrl ? (
                                  <a
                                    className={cx('link')}
                                    href={prize.prizeUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                  >
                                    {prize.prizeName}
                                  </a>
                                ) : (
                                  prize.prizeName
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>

                    {prize.organizerUrl && (
                      <p className={styles.organizer}>
                        За призом обращайтесь к организатору:{' '}
                        <Link className={styles.organizer__link} to={prize.organizerUrl}>
                          {prize.organizerName || 'организатор'}
                        </Link>
                      </p>
                    )}
                  </div>
                ) : (
                  <>
                    <p className={styles.quantity}>
                      Разыгрывается призов: <b>{prize.quantity}</b>
                    </p>

                    {prize.rules && <p className={styles.rules}>Правила: {prize.rules}</p>}
                  </>
                )}

                {isPrizeOrganizer && !isFinished && (
                  <div className={styles.actions}>
                    <Button getClick={() => setActivePrize(prize)}>
                      {isApproval ? 'Начать заново' : 'Начать'}
                    </Button>

                    {isApproval && (
                      <Button getClick={() => approveDraw(prize._id)}>Утвердить</Button>
                    )}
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
