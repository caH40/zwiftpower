import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import cn from 'classnames';

import { gapStart } from '../../utils/event';
import { getTimerLocal } from '../../utils/date-local';
import IconEdit from '../icons/IconEdit';
import IconModify from '../icons/IconModify';
import IconPrize from '../icons/IconPrize';
import IconZPoints from '../icons/IconZPoints';
import { fetchUpdateRacePoints } from '../../redux/features/api/eventResultSlice';
import { getAlert } from '../../redux/features/alertMessageSlice';

import ParamsEvent from '../ParamsEvent/ParamsEvent';
import CategoryBoxDescription from '../CategoryBoxDescription/CategoryBoxDescription';
import RaceBoxDescription from '../RaceBoxDescription/RaceBoxDescription';
import OpenBoxArrow from '../UI/OpenBoxArrow/OpenBoxArrow';
import PrivateEvent from '../PrivateEvent/PrivateEvent';
import LinksRoute from '../LinksRoute/LinksRoute';
import RouteProfileAndMap from '../RouteProfileAndMap/RouteProfileAndMap';
import AccessExpression from '../AccessExpression/AccessExpression';
import { createHtml } from '../../utils/html';
import SubgroupsDescription from '../SubgroupsDescription/SubgroupsDescription';
import menuStyles from '../UI/PopupMenuTable/PopupMenuTable.module.css';
import { worlds } from '../../assets/zwift/lib/esm/worlds';

import styles from './DescriptionEventZwift.module.css';

function DescriptionEventZwift({ event, forSchedule, eventId }) {
  const [isOpened, setIsOpened] = useState(false);
  const [isMenuOpened, setIsMenuOpened] = useState(false);
  const [menuPosition, setMenuPosition] = useState(null);
  const menuButtonRef = useRef(null);
  const { role, moderator, organizer } = useSelector(
    (state) => state.checkAuth.value.user
  );
  const dispatch = useDispatch();

  const isAdmin = role === 'admin';

  // Проверка что текущий Эвент создан в клубе, который может модерировать пользователь.
  const isAllowedModerate = moderator?.clubs.includes(event?.microserviceExternalResourceId);

  // Проверка что текущий пользователь является организатором данного Эвента.
  const isEventOrganizer = Boolean(
    organizer && event?.organizerId && String(event.organizerId) === String(organizer)
  );

  const navigate = useNavigate();

  const openDetailed = () => {
    setIsOpened((prev) => !prev);
  };

  const modifyResultsEvent = () => {
    navigate(`/results/edit/${eventId}`);
  };

  // Ручной пересчёт очков ZPRU по текущему протоколу заезда.
  const updateRacePoints = () => {
    setIsMenuOpened(false);

    dispatch(fetchUpdateRacePoints({ eventId: event?._id }))
      .unwrap()
      .then(() => {
        dispatch(
          getAlert({
            message: 'Очки ZPRU пересчитаны. Обновите страницу.',
            type: 'success',
            isOpened: true,
          })
        );
      })
      .catch(() => {});
  };

  // Открытие меню управления заездом.
  // На мобильных меню позиционируется под иконкой, чтобы не выходить за границы экрана.
  const toggleMenu = () => {
    if (!isMenuOpened) {
      const rect = menuButtonRef.current?.getBoundingClientRect();

      if (rect && window.innerWidth <= 576) {
        const menuWidth = 270;
        const left = Math.min(Math.max(8, rect.left), window.innerWidth - menuWidth - 8);

        setMenuPosition({ top: rect.bottom + 4, left });
      } else {
        setMenuPosition(null);
      }
    }

    setIsMenuOpened((prev) => !prev);
  };

  const gaps = gapStart(event);

  // Для отображения параметров заезда берутся данные из первой группы в массиве групп Эвента.
  // Поэтому если в других группах будет другой маршрут, то это можно увидеть в открывающемся блоке описания Эвента.
  // eslint-disable-next-line prefer-destructuring
  const { mapId, routeId, durationInSeconds, distanceInMeters, laps, distanceSummary } =
    event?.eventSubgroups?.[0] || [];

  const currentWorld = worlds?.find((map) => map.id === mapId);

  return (
    <section className={styles.wrapper}>
      <div
        className={cn(styles.block__main, { [styles.block__mainClosed]: !isOpened })}
        style={{ backgroundImage: `url(${event?.imageUrl})` }}
      >
        <div className={styles.box__open}>
          <OpenBoxArrow
            getClick={openDetailed}
            isOpened={isOpened}
            tooltip={'Открыть подробное описание заезда'}
            pulse={'orangePulseStroke'}
          />
        </div>

        {/* Иконка модерации результатов */}
        {!forSchedule && isAllowedModerate && (
          <div className={styles.box__modify}>
            <IconModify getClick={modifyResultsEvent} bgColor={'#ff7c00'} />
          </div>
        )}

        <div
          className={cn(styles.main__inner, {
            [styles.main__innerClosed]: !isOpened,
          })}
        >
          <div className={styles.box__left}>
            <div className={styles.box__title}>
              <h2 className={styles.title}>{event?.name}</h2>
              {(isAllowedModerate || isEventOrganizer || isAdmin) && (
                <div className={styles.box__actions} ref={menuButtonRef}>
                  <IconEdit
                    tooltip={'Управление заездом'}
                    squareSize={20}
                    getClick={toggleMenu}
                  />

                  {isMenuOpened && (
                    <div
                      className={styles.menu__backdrop}
                      onClick={() => setIsMenuOpened(false)}
                    />
                  )}

                  {isMenuOpened && (
                    <div
                      className={`${menuStyles.popup} ${styles.popup__right}`}
                      style={menuPosition || undefined}
                      onMouseLeave={() => setIsMenuOpened(false)}
                    >
                      <ul className={menuStyles.list}>
                        {isAllowedModerate && (
                          <li
                            className={menuStyles.item}
                            onClick={() => {
                              setIsMenuOpened(false);
                              navigate(`/zwift/event/edit/${event?.id}`);
                            }}
                          >
                            <IconModify squareSize={20} />
                            <span className={menuStyles.label}>Модерация заезда</span>
                          </li>
                        )}

                        {isAdmin && (
                          <li
                            className={menuStyles.item}
                            onClick={updateRacePoints}
                          >
                            <IconZPoints squareSize={20} />
                            <span className={menuStyles.label}>Пересчитать очки ZPRU</span>
                          </li>
                        )}

                        {isEventOrganizer && (
                          <li
                            className={menuStyles.item}
                            onClick={() => {
                              setIsMenuOpened(false);
                              navigate(`/organizer/prizes/create?eventId=${event?.id}`);
                            }}
                          >
                            <IconPrize squareSize={20} />
                            <span className={menuStyles.label}>Создание розыгрыша</span>
                          </li>
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
            <PrivateEvent event={event} />
            <h3 className={styles.subtitle}>
              {getTimerLocal(event?.eventStart, 'DDMMYYHm', true)}
            </h3>
          </div>

          {isOpened && (
            <div className={styles.box__right}>
              {/* Блок с иконками правил и параметрами заезда. */}
              <RaceBoxDescription event={event} />

              <div className={styles.wrapper__categories}>
                {event?.eventSubgroups?.map((subgroup) => (
                  <CategoryBoxDescription key={subgroup.id} subgroup={subgroup} gaps={gaps} />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Компонент для отображения основных параметров события.*/}
        <div className={styles.box__params}>
          <ParamsEvent
            mapId={mapId}
            routeId={routeId}
            durationInSeconds={durationInSeconds}
            distanceInMeters={distanceInMeters}
            laps={laps}
            distanceSummary={distanceSummary}
          />
        </div>
      </div>

      {isOpened && (
        <section className={styles.block__text}>
          <RouteProfileAndMap routeId={event?.eventSubgroups[0].routeId} />

          <LinksRoute routeId={event?.eventSubgroups[0].routeId} currentWorld={currentWorld} />
          <hr className={styles.hr} />
          <p
            className={styles.paragraph}
            dangerouslySetInnerHTML={{ __html: createHtml.description(event?.description) }}
          ></p>

          {/* Описание Строгой категоризации */}
          {event?.accessExpressionObj && (
            <>
              <hr className={styles.hr} />
              <AccessExpression description={event?.accessExpressionObj?.description} />
            </>
          )}

          <hr className={styles.hr} />

          {/* Подробное описание параметров эвента и подгрупп */}
          <SubgroupsDescription eventParams={event} />
        </section>
      )}
    </section>
  );
}

export default DescriptionEventZwift;
