import { Link } from 'react-router-dom';

/**
 * Страница выбора Розыгрыша приза для редактирования.
 */
export default function OrganizerPrizesEdit() {
  return (
    <section>
      Выберите Приз для редактирования на странице:{' '}
      <Link className="link" to="/organizer/prizes/list">
        Список Призов
      </Link>
    </section>
  );
}
