import { Outlet } from 'react-router-dom';

import useTitle from '../../hook/useTitle';
import NavAdmin from '../../components/UI/NavAdmin/NavAdmin';
import IconUsers from '../../components/icons/IconUsers';
import IconTeam from '../../components/icons/IconTeam';
import IconLog from '../../components/icons/IconLog';
import IconCreator from '../../components/icons/IconCreator';
import IconEmail from '../../components/icons/IconEmail';
import IconRider2 from '../../components/icons/IconRider2';
import IconRaceType from '../../components/icons/IconRaceType';
import IconWebsite from '../../components/icons/IconWebsite';
import IconRepair from '../../components/icons/IconRepair';

const items = [
  { to: '/admin/users', title: 'Пользователи', icon: IconUsers, activeOn: '/admin/users' },
  { to: '/riders', title: 'Райдеры', icon: IconRider2 },
  { to: '/admin/clubs', title: 'Клубы', icon: IconTeam },
  { to: '/admin/organizer', title: 'Организаторы', icon: IconCreator },
  { to: '/admin/logs/admin', title: 'Логи модераторов', icon: IconLog },
  {
    to: '/admin/logs/errors',
    title: 'Логи ошибок',
    icon: IconLog,
    activeOn: '/admin/logs/errors',
  },
  {
    to: '/admin/notifications',
    title: 'Оповещения',
    icon: IconEmail,
    activeOn: '/admin/notifications',
  },
  { to: '/admin/site', title: 'Сайт', icon: IconWebsite, activeOn: '/admin/site' },
  { to: '/admin/tools', title: 'Инструменты', icon: IconRepair, activeOn: '/admin/tools' },
  { to: '/admin/others', title: 'Разное', icon: IconRaceType, activeOn: '/admin/others' },
];

/**
 * Страница модераторов
 */
function Admin() {
  useTitle('Админ страница');
  return (
    <section>
      <NavAdmin items={items} />

      <Outlet />
    </section>
  );
}

export default Admin;
