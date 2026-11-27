import FormPrizes from '../../../../components/UI/FormPrizes/FormPrizes';

// Мок-данные редактируемого розыгрыша (источник — этап серии).
const mockDraw = {
  sourceLink: 'http://localhost/series/tur-de-czwift/results/stage/3',
  source: {
    type: 'stage',
    key: 'stage:tur-de-czwift:3',
    eventId: 4760583,
    seriesUrlSlug: 'tur-de-czwift',
    stageOrder: 3,
    zwiftEventId: null,
    seriesId: null,
    name: 'Тур де Цвифт — этап 3',
    imageUrl: null,
    seriesName: 'Тур де Цвифт',
  },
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
