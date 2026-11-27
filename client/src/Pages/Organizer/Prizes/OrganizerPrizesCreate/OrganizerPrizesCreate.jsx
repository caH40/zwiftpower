import FormPrizes from '../../../../components/UI/FormPrizes/FormPrizes';

/**
 * Страница создания Розыгрыша приза.
 */
export default function OrganizerPrizesCreate() {
  return (
    <section>
      <FormPrizes isCreating={true} />
    </section>
  );
}
