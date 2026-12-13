import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { SkeletonTeamCard } from '../../components/SkeletonLoading/SkeletonTeamCard/SkeletonTeamCard';
import SkeletonTable from '../../components/SkeletonLoading/SkeletonTable/SkeletonTable';
import { useSortTeams } from '../../hook/useSeortTeams';
import { renderSkeletonCards } from '../../utils/skeleton-cards';
import { TEAM_HELMET_PROPS } from '../../assets/helmet-props';
import { HelmetComponent } from '../../components/Helmets/HelmetComponent';
import { fetchGetTeams } from '../../redux/features/api/team/fetchTeam';
import { resetTeams } from '../../redux/features/api/team/teamSlice';
import { getButtonClasses } from '../../utils/buttonClasses';
import useTitle from '../../hook/useTitle';
import CardTeam from '../../components/CardTeam/CardTeam';
import TableTeams from '../../components/Tables/TableTeams/TableTeams';
import ButtonLocalUrl from '../../components/UI/ButtonUrl/ButtonLocalUrl';

import buttonStyles from '../../components/UI/Filters/ButtonForFilter/ButtonForFilter.module.css';

import styles from './Teams.module.css';

// Ключ хранения выбранного варианта отображения в localStorage.
const VIEW_STORAGE_KEY = 'teams-view';

// Варианты отображения страницы: по умолчанию карточки.
const VIEW_OPTIONS = [
  { value: 'cards', label: 'Карточки' },
  { value: 'table', label: 'Таблица' },
];

/**
 * Страница велосипедных команд в Звите.
 */
export default function TeamsPublic() {
  useTitle('Команды');

  const {
    status,
    user: { team: userInTeam, zwiftId },
  } = useSelector((state) => state.checkAuth.value);

  // Данные организаторов из хранилища редакс.
  const { status: fetchTeamsStatus, teams } = useSelector((state) => state.team);
  const dispatch = useDispatch();

  // Выбранный вариант отображения хранится в localStorage, по умолчанию — карточки.
  const [view, setView] = useState(() =>
    window.localStorage.getItem(VIEW_STORAGE_KEY) === 'table' ? 'table' : 'cards'
  );

  const changeView = (nextView) => {
    setView(nextView);
    window.localStorage.setItem(VIEW_STORAGE_KEY, nextView);
  };

  // Запрос на получение списка команд.
  useEffect(() => {
    dispatch(fetchGetTeams());

    return () => dispatch(resetTeams());
  }, [dispatch]);

  // Сначала команда пользователя, затем отсортированные по названию.
  const sortedTeams = useSortTeams(teams, userInTeam?.id);

  return (
    <div className={styles.wrapper}>
      <HelmetComponent {...TEAM_HELMET_PROPS.TEAMS_PUBLIC} />

      <div className={styles.main}>
        <div className={styles.toolbar}>
          {/* Для отображения кнопки пользователь должен */}
          {/* быть авторизован,не должен состоять ни в одной команде, к профилю должен быть привязан ZwiftId */}
          {status && !userInTeam?.id && zwiftId && (
            <ButtonLocalUrl href="/moderation/teams/create">Создать команду</ButtonLocalUrl>
          )}

          {/* Переключение вариантов отображения страницы */}
          <div className={styles.switcher}>
            {VIEW_OPTIONS.map(({ value, label }, index) => (
              <button
                type="button"
                key={value}
                className={getButtonClasses({
                  styles: buttonStyles,
                  index,
                  quantityBtn: VIEW_OPTIONS.length,
                  isActive: view === value,
                })}
                onClick={() => changeView(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {view === 'cards' && (
          <section className={styles.cards}>
            {renderSkeletonCards({
              count: 10,
              SkeletonComponent: SkeletonTeamCard,
              status: fetchTeamsStatus,
            })}

            {!!sortedTeams?.length &&
              sortedTeams.map((team) => <CardTeam key={team._id} {...team} />)}
          </section>
        )}

        {view === 'table' && (
          <section>
            <SkeletonTable status={fetchTeamsStatus} rows={10} height={40} />

            {!!sortedTeams?.length && <TableTeams teams={sortedTeams} />}
          </section>
        )}
      </div>
    </div>
  );
}
