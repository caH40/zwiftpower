import { Outlet } from 'react-router-dom';

import NavAdmin from '../../components/UI/NavAdmin/NavAdmin';
import IconImage from '../../components/icons/IconImage';

const items = [
  {
    to: '/admin/site/design',
    title: 'Оформление',
    icon: IconImage,
  },
];

/**
 * Раздел админки «Сайт»: настройки внешнего вида и оформления сайта.
 */
export default function AdminSiteLayout() {
  return (
    <section>
      <NavAdmin items={items} />
      <Outlet />
    </section>
  );
}
