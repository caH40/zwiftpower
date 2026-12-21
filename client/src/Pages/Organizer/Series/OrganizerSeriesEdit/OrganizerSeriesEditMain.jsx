import { useOutletContext } from 'react-router-dom';

import FormOrganizerSeriesCreate from '../../../../components/UI/FormOrganizerSeriesCreate/FormOrganizerSeriesCreate';

/**
 * Страница «Главная» редактирования серии заездов.
 */
export default function OrganizerSeriesEditMain() {
  const { seriesOne, setTrigger } = useOutletContext();

  return (
    <FormOrganizerSeriesCreate
      isCreating={false}
      seriesOne={seriesOne}
      setTrigger={setTrigger}
    />
  );
}
