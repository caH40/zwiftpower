import { useParams } from 'react-router-dom';

import UnderConstruction from '../../components/UnderConstruction/UnderConstruction';
import useTitle from '../../hook/useTitle';

/**
 * Страница розыгрыша призов (заглушка).
 *
 * Работает для трёх источников:
 * - заезд: /race/draws/:eventId
 * - этап серии: /series/:urlSlug/draws/stage/:stageOrder
 * - генеральная классификация: /series/:urlSlug/draws
 */
export default function Draws() {
  const { eventId, urlSlug, stageOrder } = useParams();

  useTitle('Розыгрыш призов');

  let title = 'Розыгрыш призов';

  if (eventId) {
    title = `Розыгрыш призов по заезду ${eventId}`;
  } else if (stageOrder) {
    title = `Розыгрыш призов по серии "${urlSlug}", этап ${stageOrder}`;
  } else if (urlSlug) {
    title = `Розыгрыш призов по серии "${urlSlug}", генеральная классификация`;
  }

  return (
    <section>
      <h2>{title}</h2>
      <UnderConstruction />
    </section>
  );
}
