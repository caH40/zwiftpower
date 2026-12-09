import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router-dom';

import useTitle from '../../../hook/useTitle';
import { HelmetProfile } from '../../../components/Helmets/HelmetProfile';
import AwardHexagon from '../../../components/AwardHexagon/AwardHexagon';
import {
  fetchProfileAwards,
  resetProfileAwards,
} from '../../../redux/features/api/profileAwardsSlice';
import { getTimerLocal } from '../../../utils/date-local';
import { secondesToTimeThousandths } from '../../../utils/date-convert';

import styles from './ProfileAwards.module.css';

// Подписи интервалов мощности.
const INTERVAL_LABELS = {
  15: '15 сек',
  60: '1 мин',
  300: '5 мин',
  1200: '20 мин',
};

// Подписи зачётов по полу.
const GENDER_LABELS = {
  all: 'все',
  male: 'мужчины',
  female: 'женщины',
};

/**
 * Подпись места в награде.
 *
 * @param {number} place - Место.
 * @returns {string} Подпись.
 */
function getPlaceLabel(place) {
  return `${place}-е место`;
}

/**
 * Время на сегменте без миллисекунд.
 *
 * @param {number} milliseconds - Время в миллисекундах.
 * @returns {string} Время в формате мм:сс или чч:мм:сс.
 */
function getSegmentTime(milliseconds) {
  const time = secondesToTimeThousandths(milliseconds);

  return typeof time === 'string' ? time.split('.')[0] : '';
}

/**
 * Страница профиля с наградами райдера: мощность (60 дней) и сегменты (90 дней),
 * места 1–3 в общем зачёте и по полу, победитель сезона Catchup.
 */
function ProfileAwards() {
  useTitle('Награды райдера');

  const { zwiftId } = useParams();
  const dispatch = useDispatch();
  const { profile } = useSelector((state) => state.fetchUserProfile);
  const { awards, status, error } = useSelector((state) => state.profileAwards);

  useEffect(() => {
    dispatch(fetchProfileAwards({ zwiftId }));

    return () => dispatch(resetProfileAwards());
  }, [dispatch, zwiftId]);

  const hasAwards =
    !!awards &&
    awards.power.length + awards.powerPerKg.length + awards.segments.length + awards.catchup.length >
      0;

  return (
    <section className={styles.wrapper}>
      <HelmetProfile
        profileId={zwiftId}
        firstName={profile.firstName}
        lastName={profile.lastName}
        image={profile.imageSrc}
        page={'awards'}
      />

      {status === 'loading' && <div className={styles.skeleton} />}

      {status === 'rejected' && (
        <p className={styles.message}>
          {error?.message || 'Не удалось получить награды райдера.'}
        </p>
      )}

      {status === 'resolved' && !hasAwards && (
        <p className={styles.message}>
          Наград пока нет. Они появляются, когда райдер попадает в топ-3 таблиц мощности или
          сегментов, либо становится победителем сезона Catchup.
        </p>
      )}

      {status === 'resolved' && hasAwards && (
        <>
          {!!awards.power.length && (
            <div className={styles.section}>
              <h2 className={styles.section__title}>Мощность (60 дней)</h2>
              <div className={styles.grid}>
                {awards.power.map((award) => (
                  <AwardHexagon
                    key={`${award.gender}-${award.interval}`}
                    to={`/race/statistics/leaders/${award.gender}`}
                    caption={getPlaceLabel(award.place)}
                    title={`${INTERVAL_LABELS[award.interval] ?? `${award.interval} сек`} · ${
                      GENDER_LABELS[award.gender]
                    }`}
                    value={`${Math.round(award.value)} вт`}
                    place={award.place}
                    tooltip={`Мощность ${INTERVAL_LABELS[award.interval] ?? ''} — ${getPlaceLabel(
                      award.place
                    )} (${GENDER_LABELS[award.gender]})`}
                  />
                ))}
              </div>
            </div>
          )}

          {!!awards.powerPerKg.length && (
            <div className={styles.section}>
              <h2 className={styles.section__title}>Удельная мощность (60 дней)</h2>
              <div className={styles.grid}>
                {awards.powerPerKg.map((award) => (
                  <AwardHexagon
                    key={`${award.gender}-${award.interval}`}
                    to={`/race/statistics/leaders/${award.gender}`}
                    caption={getPlaceLabel(award.place)}
                    title={`${INTERVAL_LABELS[award.interval] ?? `${award.interval} сек`} · ${
                      GENDER_LABELS[award.gender]
                    }`}
                    value={`${award.value.toFixed(2)} вт/кг`}
                    place={award.place}
                    tooltip={`Удельная мощность ${
                      INTERVAL_LABELS[award.interval] ?? ''
                    } — ${getPlaceLabel(award.place)} (${GENDER_LABELS[award.gender]})`}
                  />
                ))}
              </div>
            </div>
          )}

          {!!awards.segments.length && (
            <div className={styles.section}>
              <h2 className={styles.section__title}>Сегменты (90 дней)</h2>
              <div className={styles.grid}>
                {awards.segments.map((award) => (
                  <AwardHexagon
                    key={`${award.segmentId}-${award.gender}`}
                    to={`/race/statistics/segments/${award.segmentId}?gender=${award.gender}`}
                    caption={`${getPlaceLabel(award.place)} · ${GENDER_LABELS[award.gender]}`}
                    title={award.title ?? `Сегмент ${award.segmentId}`}
                    value={getSegmentTime(award.value)}
                    place={award.place}
                    tooltip={`${award.title ?? 'Сегмент'}: ${getSegmentTime(
                      award.value
                    )}, ${getPlaceLabel(award.place)} (${GENDER_LABELS[award.gender]})`}
                  />
                ))}
              </div>
            </div>
          )}

          {!!awards.catchup.length && (
            <div className={styles.section}>
              <h2 className={styles.section__title}>Catchup</h2>
              <div className={styles.grid}>
                {awards.catchup.map((award) => (
                  <AwardHexagon
                    key={award.title}
                    to={award.urlSlug ? `/series/${award.urlSlug}/results` : undefined}
                    caption="Победитель сезона"
                    title={award.title ?? 'Catchup'}
                    value={`${award.value} побед`}
                    place={1}
                    tooltip={`${award.title ?? 'Catchup'}: ${
                      award.value
                    } побед за сезон`}
                  />
                ))}
              </div>
            </div>
          )}

          <p className={styles.updated}>
            Мощность — за 60 дней, сегменты — за 90 дней. Обновлено:{' '}
            {awards.computedAt ? getTimerLocal(awards.computedAt, 'DDMMYYHm') : '—'}
          </p>
        </>
      )}
    </section>
  );
}

export default ProfileAwards;
