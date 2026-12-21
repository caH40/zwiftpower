import { useOutletContext } from 'react-router-dom';

import StagesSeriesEdit from '../../../../components/StagesSeriesEdit/StagesSeriesEdit';

/**
 * Страница «Этапы» редактирования серии заездов.
 */
export default function OrganizerSeriesEditStages() {
  const { seriesOne, setTrigger } = useOutletContext();

  return (
    <StagesSeriesEdit
      setTrigger={setTrigger}
      stages={seriesOne.stages}
      seriesId={seriesOne._id}
      requiredForGeneralRule={seriesOne.requiredForGeneralRule}
    />
  );
}
