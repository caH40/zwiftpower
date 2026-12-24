import { useCallback, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { closePopupFormContainer } from '../../../redux/features/popupFormContainerSlice';
import FormCategory from '../FormCategory/FormCategory';
import FormPenalty from '../FormTimePenalty/FormTimePenalty';
import FormFinishTimeCorrection from '../FormFinishTimeCorrection/FormFinishTimeCorrection';
import FormAddStageResult from '../FormAddStageResult/FormAddStageResult';
import PollResultsPopup from '../../PollResultsPopup/PollResultsPopup';
import TeamParticipantRatingModal from '../../TeamParticipantRatingModal/TeamParticipantRatingModal';
import CloseButton from '../Buttons/Close/CloseButton';
import FormDisqualification from '../FormDisqualification/FormDisqualification';
import FormStageSeries from '../FormStageSeries/FormStageSeries';
import FormSelectRoute from '../FormSelectRoute/FormSelectRoute';
import PointsTablePreview from '../PointsTablePreview/PointsTablePreview';

import styles from './PopupFormContainer.module.css';

/**
 * Попап окно для формы из пропсов.
 */
export default function PopupFormContainer() {
  const { isVisible, formType, formProps, isCloseBlocked } = useSelector(
    (state) => state.popupFormContainer
  );

  const dispatch = useDispatch();

  const handleClose = useCallback(() => {
    if (
      isCloseBlocked &&
      !window.confirm('В форме есть несохранённые изменения. Закрыть без сохранения?')
    ) {
      return;
    }

    dispatch(closePopupFormContainer());
  }, [dispatch, isCloseBlocked]);

  useEffect(() => {
    const handleEscKey = (event) => {
      if (event.key === 'Escape') {
        handleClose();
      }
    };

    window.addEventListener('keyup', handleEscKey);

    return () => {
      window.removeEventListener('keyup', handleEscKey);
    };
  }, [handleClose]);

  useEffect(() => {
    if (!isVisible) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isVisible]);

  const Form = {
    addResult: <FormAddStageResult {...formProps} />,
    setCategory: <FormCategory {...formProps} />,
    setPenalty: <FormPenalty {...formProps} />,
    setFinishTimeCorrection: <FormFinishTimeCorrection {...formProps} />,
    setDisqualification: <FormDisqualification {...formProps} />,
    viewPollResults: <PollResultsPopup {...formProps} />,
    teamParticipantRatingModal: <TeamParticipantRatingModal {...formProps} />,
    editStageSeries: <FormStageSeries {...formProps} />,
    eventRoute: <FormSelectRoute {...formProps} />,
    pointsTablePreview: <PointsTablePreview {...formProps} />,
  };

  return (
    <>
      {isVisible && (
        <div className={styles.wrapper}>
          <div className={styles.block} onClick={(e) => e.stopPropagation()}>
            <div className={styles.closeButton}>
              <CloseButton onClick={handleClose} />
            </div>
            {formType && Form[formType]}
          </div>
        </div>
      )}
    </>
  );
}
