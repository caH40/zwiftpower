import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';

import { SkeletonTeamMemberCard } from '../../../components/SkeletonLoading/SkeletonTeamMemberCard/SkeletonTeamMemberCard';
import { renderSkeletonCards } from '../../../utils/skeleton-cards';
import { resetTeamMembers } from '../../../redux/features/api/team-member/teamMemberSlice';
import { fetchTeamMembers } from '../../../redux/features/api/team-member/fetchTeamMember';
import { HelmetTeamRiderMembers } from '../../../components/Helmets/HelmetTeamRiderMembers';
import { useSortTeamMembers } from '../../../hook/useSortTeamMembers';
import useTitle from '../../../hook/useTitle';
import useTeamMembers from '../../../hook/useTeamMembers';
import ButtonSimple from '../../../components/UI/ButtonSimple/ButtonSimple';
import CardTeamMember from '../../../components/CardTeamMember/CardTeamMember';
import NavBarTeamMembers from '../../../components/UI/NavBarTeamMembers/NavBarTeamMembers';

import styles from './TeamMembers.module.css';

export default function TeamMembersPage() {
  const { urlSlug } = useParams();
  const { team } = useSelector((state) => state.team);

  useTitle(`Состав ${team ? ' ' + team.name : ''}`);
  const { status: fetchMembersStatus, teamMembers } = useSelector((state) => state.teamMember);
  const {
    status,
    user: { team: userInTeam },
  } = useSelector((state) => state.checkAuth.value);

  const { isRasing, setIsRasing, sortedTeamMembers } = useSortTeamMembers(teamMembers);

  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(fetchTeamMembers({ urlSlug }));

    dispatch(resetTeamMembers());
  }, [urlSlug, dispatch]);

  const { join, leave } = useTeamMembers({ urlSlug, teamName: team?.name });

  return (
    <div className={styles.wrapper}>
      <HelmetTeamRiderMembers
        teamName={team?.name}
        urlSlug={urlSlug}
        imageUrl={team?.logoUrls?.original}
      />

      <div className={styles.control}>
        <NavBarTeamMembers
          isRasing={isRasing}
          setIsRasing={() => setIsRasing((prev) => !prev)}
        />
      </div>

      {/* Для отображения кнопки пользователь должен быть авторизован и не должен состоять ни в одной команде */}
      {status && !userInTeam?.id && team?.status !== 'closed' && (
        <div className={styles.control}>
          <ButtonSimple onClick={join}>Присоединиться</ButtonSimple>
        </div>
      )}

      <section className={styles.cards}>
        {renderSkeletonCards({
          count: 5,
          SkeletonComponent: SkeletonTeamMemberCard,
          status: fetchMembersStatus,
        })}

        {sortedTeamMembers.map((m) => (
          <CardTeamMember key={m._id} member={m} />
        ))}
      </section>
      {/* Для отображения кнопки пользователь должен: */}
      {/* быть авторизован, должен состоять в данной команде, не должен быть создателем */}
      {status && userInTeam?.id === team?._id && !userInTeam?.isCreator && (
        <div className={styles.control}>
          <ButtonSimple onClick={leave} theme="orange">
            Выйти из команды
          </ButtonSimple>
        </div>
      )}
    </div>
  );
}
