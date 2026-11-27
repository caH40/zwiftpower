import FormPrizes from '../../../../components/UI/FormPrizes/FormPrizes';
import { parsePrizeSourceLink } from '../../../../utils/prizeSource';

const sourceLink = 'http://localhost/series/tur-de-czwift/results/stage/3';

// Мок-данные редактируемого розыгрыша.
const mockDraw = {
  sourceLink,
  source: parsePrizeSourceLink(sourceLink),
  prizeName: 'Бутылка ZwiftPower',
  prizeUrl: 'https://example.com/prizes/bottle',
  prizeQuantity: 3,
};

/**
 * Страница редактирования Розыгрыша приза.
 */
export default function OrganizerPrizesEdit() {
  return (
    <section>
      <FormPrizes isCreating={false} draw={mockDraw} />
    </section>
  );
}
