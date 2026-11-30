import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { fetchGetClosedTeams } from '../../redux/features/api/team/fetchTeam';
import { resetClosedTeams } from '../../redux/features/api/team/teamSlice';
import useTitle from '../../hook/useTitle';
import CardTeam from '../../components/CardTeam/CardTeam';
import { SkeletonTeamCard } from '../../components/SkeletonLoading/SkeletonTeamCard/SkeletonTeamCard';
import { renderSkeletonCards } from '../../utils/skeleton-cards';

import styles from './TeamsArchive.module.css';

/**
 * Страница расформированных команд.
 */
export default function TeamsArchivePage() {
  useTitle('Расформированные команды');

  const { status, closedTeams } = useSelector((state) => state.team);

  const dispatch = useDispatch();

  // Запрос на получение списка расформированных команд.
  useEffect(() => {
    dispatch(fetchGetClosedTeams());

    return () => dispatch(resetClosedTeams());
  }, [dispatch]);

  return (
    <div className={styles.wrapper}>
      <h2 className={styles.title}>Расформированные команды</h2>
      <p className={styles.subtitle}>
        Команды, которые прекратили участие в заездах. Страницы команд и вся информация о них
        сохранены.
      </p>

      <section className={styles.cards}>
        {renderSkeletonCards({
          count: 6,
          SkeletonComponent: SkeletonTeamCard,
          status,
        })}

        {!!closedTeams?.length &&
          closedTeams.map((team) => <CardTeam key={team._id} {...team} />)}
      </section>

      {status === 'resolved' && !closedTeams?.length && (
        <p className={styles.message}>Расформированных команд нет.</p>
      )}
    </div>
  );
}
