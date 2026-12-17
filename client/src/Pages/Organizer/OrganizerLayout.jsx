import { useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';

import { fetchGetOrganizerModerator } from '../../redux/features/api/organizer/fetchOrganizerModerator';
import { resetOrganizerDataModerator } from '../../redux/features/api/organizer/organizerModeratorSlice';
import { fetchGetOrganizerAdmin } from '../../redux/features/api/organizer_admin/fetchOrganizerAdmin';
import { setAdminOrganizerId } from '../../redux/features/api/organizer/adminOrganizerSlice';
import IconUsers from '../../components/icons/IconUsers';
import NavAdmin from '../../components/UI/NavAdmin/NavAdmin';
import IconCupRank from '../../components/icons/IconCupRank';
import IconPrize from '../../components/icons/IconPrize';
import IconOpenClose from '../../components/icons/IconOpenClose';
import OrganizerDocsLink from '../../components/UI/OrganizerDocsLink/OrganizerDocsLink';
import { useUserRole } from '../../hook/useUserRole';
import { lsAdminOrganizerId } from '../../constants/localstorage';

import styles from './OrganizerLayout.module.css';

const items = [
  { to: '/organizer/main', title: 'Главная', icon: IconUsers },
  { to: '/organizer/clubs', title: 'Клубы', icon: IconUsers },
  { to: '/organizer/bots', title: 'Бот', icon: IconUsers },
  {
    to: '/organizer/series/list',
    title: 'Серии заездов',
    icon: IconCupRank,
    activeOn: '/organizer/series',
  },
  {
    to: '/organizer/prizes/list',
    title: 'Призы',
    icon: IconPrize,
    activeOn: '/organizer/prizes',
  },
];

/**
 * Layout для страниц управления организатором.
 */
export default function OrganizerLayout({ organizerId }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isAdmin } = useUserRole();
  const { organizers } = useSelector((state) => state.organizerAdmin);
  const organizerName = useSelector((state) => state.organizerModerator.organizer?.name);

  // Список организаторов для выбора админом.
  useEffect(() => {
    if (isAdmin) {
      dispatch(fetchGetOrganizerAdmin());
    }
  }, [dispatch, isAdmin]);

  // Запрос данных организатора organizerId
  useEffect(() => {
    dispatch(fetchGetOrganizerModerator({ organizerId }));

    return () => dispatch(resetOrganizerDataModerator());
  }, [dispatch, organizerId]);

  // Переключение кабинета на другого организатора (только админ).
  const changeOrganizer = (event) => {
    const nextOrganizerId = event.target.value;

    if (!nextOrganizerId) {
      return;
    }

    window.localStorage.setItem(lsAdminOrganizerId, nextOrganizerId);
    dispatch(setAdminOrganizerId(nextOrganizerId));
    navigate('/organizer/main');
  };

  return (
    <section className={styles.wrapper}>
      {isAdmin && (
        <div className={styles.admin}>
          <span className={styles.admin__label}>
            {organizerName ? `Кабинет организатора «${organizerName}»` : 'Выбор организатора'}
          </span>

          <div className={styles.selectBox}>
            <select
              className={styles.select}
              aria-label="Организатор"
              value={organizerId}
              onChange={changeOrganizer}
            >
              {organizers.map((organizer) => (
                <option key={organizer._id} value={organizer._id}>
                  {organizer.name}
                </option>
              ))}
            </select>
            <IconOpenClose />
          </div>
        </div>
      )}

      <NavAdmin items={items} />

      {/* Ссылка на документацию организатора на всех страницах кабинета. */}
      <OrganizerDocsLink />

      <Outlet />
    </section>
  );
}
