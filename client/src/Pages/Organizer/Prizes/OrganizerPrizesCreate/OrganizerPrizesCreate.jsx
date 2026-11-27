import { useSearchParams } from 'react-router-dom';

import FormPrizes from '../../../../components/UI/FormPrizes/FormPrizes';

/**
 * Страница создания Розыгрыша приза.
 */
export default function OrganizerPrizesCreate() {
  const [searchParams] = useSearchParams();
  const eventId = searchParams.get('eventId');

  // Страница может быть открыта с шапки заезда — тогда ссылка на источник заполняется сразу.
  const initialSourceLink = eventId ? `/race/results/${eventId}` : '';

  return (
    <section>
      <FormPrizes isCreating={true} initialSourceLink={initialSourceLink} />
    </section>
  );
}
