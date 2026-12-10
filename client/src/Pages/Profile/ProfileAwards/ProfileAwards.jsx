import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router-dom';

import useTitle from '../../../hook/useTitle';
import { HelmetProfile } from '../../../components/Helmets/HelmetProfile';
import AwardBadge from '../../../components/AwardBadge/AwardBadge';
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

// Интервалы в именах файлов готовых бейджей мощности.
const POWER_BADGE_INTERVALS = {
  15: '15s',
  60: '1min',
  300: '5min',
  1200: '20min',
};

/**
 * Путь к готовому SVG-бейджу мощности: абсолютная — молния,
 * удельная — пружинные весы (`-spring-a`).
 *
 * @param {Object} award - Награда профиля.
 * @returns {string | undefined} Путь к бейджу.
 */
function getPowerBadgePath(award) {
  const interval = POWER_BADGE_INTERVALS[award.interval];

  if (!interval || (award.kind !== 'power' && award.kind !== 'powerPerKg')) {
    return undefined;
  }

  const suffix = award.kind === 'powerPerKg' ? '-spring-a' : '';

  return `/images/badges/power-watts-${interval}-p${award.place}${suffix}.svg`;
}

// Подписи зачётов по полу.
const GENDER_LABELS = {
  all: 'все',
  male: 'мужчины',
  female: 'женщины',
};

// Порядок наград в блоке «Мощность»: интервал, затем абсолютная мощность, затем удельная.
const POWER_KIND_ORDER = { power: 0, powerPerKg: 1 };
const POWER_GENDER_ORDER = { male: 0, female: 1 };

/**
 * Объединение наград по мощности и удельной мощности в один список.
 *
 * @param {Array<Object>} power - Награды по абсолютной мощности.
 * @param {Array<Object>} powerPerKg - Награды по удельной мощности.
 * @returns {Array<Object>} Награды, отсортированные по интервалу, метрике и полу.
 */
function mergePowerAwards(power, powerPerKg) {
  return [...power, ...powerPerKg].sort(
    (a, b) =>
      (a.interval ?? 0) - (b.interval ?? 0) ||
      (POWER_KIND_ORDER[a.kind] ?? 9) - (POWER_KIND_ORDER[b.kind] ?? 9) ||
      (POWER_GENDER_ORDER[a.gender] ?? 9) - (POWER_GENDER_ORDER[b.gender] ?? 9)
  );
}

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

  const powerAwards = awards ? mergePowerAwards(awards.power, awards.powerPerKg) : [];
  // Награды без отдельного раздела: сейчас Catchup, сюда же добавляются будущие типы.
  const otherAwards = awards ? awards.catchup : [];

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
          {!!powerAwards.length && (
            <div className={styles.section}>
              <h2 className={styles.section__title}>Мощность</h2>
              <div className={styles.grid}>
                {powerAwards.map((award) => {
                  const isWattsPerKg = award.kind === 'powerPerKg';
                  const intervalLabel =
                    INTERVAL_LABELS[award.interval] ?? `${award.interval} сек`;
                  const metric = isWattsPerKg ? 'Удельная мощность' : 'Мощность';
                  const value = isWattsPerKg
                    ? `${award.value.toFixed(2)} вт/кг`
                    : `${Math.round(award.value)} вт`;
                  // Для обеих метрик мощности есть готовые SVG-бейджи с названием интервала.
                  const image = getPowerBadgePath(award);

                  return (
                    <AwardBadge
                      key={`${award.kind}-${award.gender}-${award.interval}`}
                      to={`/race/statistics/leaders/${award.gender}`}
                      image={image}
                      caption={
                        image
                          ? `${getPlaceLabel(award.place)} · ${GENDER_LABELS[award.gender]}`
                          : getPlaceLabel(award.place)
                      }
                      title={image ? undefined : `${intervalLabel} · ${GENDER_LABELS[award.gender]}`}
                      value={value}
                      place={award.place}
                      tooltip={`${metric} ${intervalLabel} — ${getPlaceLabel(
                        award.place
                      )} (${GENDER_LABELS[award.gender]})`}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {!!awards.segments.length && (
            <div className={styles.section}>
              <h2 className={styles.section__title}>Сегменты</h2>
              <div className={styles.grid}>
                {awards.segments.map((award) => (
                  <AwardBadge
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

          {!!otherAwards.length && (
            <div className={styles.section}>
              {/* Общий блок для наград, которым не нужен отдельный раздел (сейчас — Catchup). */}
              <h2 className={styles.section__title}>Разное</h2>
              <div className={styles.grid}>
                {otherAwards.map((award) => (
                  <AwardBadge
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
