import { Outlet } from 'react-router-dom';

import IconCupRank from '../../../components/icons/IconCupRank';
import IconModify from '../../../components/icons/IconModify';
import IconRaceType from '../../../components/icons/IconRaceType';
import NavAdmin from '../../../components/UI/NavAdmin/NavAdmin';
import useTitle from '../../../hook/useTitle';

import styles from './OrganizerPrizesLayout.module.css';

const items = [
  { to: '/organizer/prizes/list', title: 'Список', icon: IconRaceType },
  { to: '/organizer/prizes/create', title: 'Создание', icon: IconCupRank },
  { to: '/organizer/prizes/edit', title: 'Редактирование', icon: IconModify },
];

/**
 * Страница лейаут для работы с Призами.
 */
export default function OrganizerPrizesLayout() {
  useTitle('Призы');

  return (
    <section className={styles.wrapper}>
      <NavAdmin items={items} />

      <Outlet />
    </section>
  );
}
