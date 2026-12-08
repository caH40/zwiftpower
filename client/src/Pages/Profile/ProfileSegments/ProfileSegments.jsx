import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router-dom';

import useTitle from '../../../hook/useTitle';
import { HelmetProfile } from '../../../components/Helmets/HelmetProfile';
import SkeletonTable from '../../../components/SkeletonLoading/SkeletonTable/SkeletonTable';
import TableAthleteSegments from '../../../components/Tables/TableAthleteSegments/TableAthleteSegments';
import {
  fetchAthleteSegments,
  resetAthleteSegments,
} from '../../../redux/features/api/athleteSegmentsSlice';

import styles from './ProfileSegments.module.css';

/**
 * Страница профиля с лучшими результатами райдера на сегментах.
 */
function ProfileSegments() {
  useTitle('Лучшие результаты на сегментах');

  const { zwiftId } = useParams();
  const dispatch = useDispatch();
  const { profile } = useSelector((state) => state.fetchUserProfile);
  const { segments, status, error } = useSelector((state) => state.athleteSegments);

  useEffect(() => {
    dispatch(fetchAthleteSegments({ zwiftId }));

    return () => dispatch(resetAthleteSegments());
  }, [dispatch, zwiftId]);

  return (
    <section>
      <HelmetProfile
        profileId={zwiftId}
        firstName={profile.firstName}
        lastName={profile.lastName}
        image={profile.imageSrc}
        page={'segments'}
      />

      <SkeletonTable status={status} rows={10} height={40} />

      {status === 'rejected' && (
        <p className={styles.message}>
          {error || 'Не удалось получить результаты райдера на сегментах.'}
        </p>
      )}

      {status === 'resolved' && !segments.length && (
        <p className={styles.message}>Результатов на сегментах нет.</p>
      )}

      {!!segments.length && <TableAthleteSegments segments={segments} />}
    </section>
  );
}

export default ProfileSegments;
