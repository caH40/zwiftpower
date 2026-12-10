import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import cn from 'classnames/bind';

import { fetchProfileRefresh } from '../../redux/features/api/profileRefreshSlice';
import { fetchUserProfile } from '../../redux/features/api/userProfileSlice';
import { fetchProfileAwards } from '../../redux/features/api/profileAwardsSlice';
import { getWeightStr } from '../../utils/event';
import { getAgeCategory } from '../../utils/age';
import { EXTERNAL_SERVICE_ICONS, EXTERNAL_SERVICE_URLS } from '../../assets/constants';
import LogoRider from '../LogoRider/LogoRider';
import IconEdit from '../icons/IconEdit';
import MyTooltip from '../../HOC/MyTooltip';
import CategoryMF from '../CategoryMF/CategoryMF';
import TeamLogoBox from '../TeamLogoBox/TeamLogoBox';

import styles from './ProfileBlock.module.css';

const cx = cn.bind(styles);

const platformIcons = {
  twitch: '/images/twitch_glitch_flat_purple.svg',
  youtube: '/images/youtube_icon.svg',
};

// Интервалы в именах файлов готовых бейджей мощности (как на странице «Награды»).
const POWER_BADGE_INTERVALS = {
  15: '15s',
  60: '1min',
  300: '5min',
  1200: '20min',
};

// Подписи интервалов мощности и зачётов по полу для подсказок бейджей.
const POWER_INTERVAL_LABELS = {
  15: '15 сек',
  60: '1 мин',
  300: '5 мин',
  1200: '20 мин',
};

const POWER_GENDER_LABELS = {
  male: 'мужчины',
  female: 'женщины',
};

// Порядок бейджей в ряду: интервал, затем абсолютная мощность, затем удельная.
const POWER_KIND_ORDER = { power: 0, powerPerKg: 1 };
const POWER_GENDER_ORDER = { male: 0, female: 1 };

// Награды за сегменты: отдельная заглушка на каждое место, цвет — как у медали.
const SEGMENT_PLACES = [
  { place: 1, caption: '1×', modifier: 'awards__segments_gold', label: 'Первые места' },
  { place: 2, caption: '2×', modifier: 'awards__segments_silver', label: 'Вторые места' },
  { place: 3, caption: '3×', modifier: 'awards__segments_bronze', label: 'Третьи места' },
];

// Минимальная видимая часть бейджа при наложении и обычный зазор между бейджами, px.
const MIN_AWARDS_STEP = 18;
const MAX_AWARDS_GAP = 4;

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

function ProfileBlock({
  quantityRace,
  profile,
  enlargeLogo,
  streamsEnabled,
  externalAccountServices,
}) {
  const {
    role,
    zwiftId,
    externalAccountServices: ownAccountServices,
  } = useSelector((state) => state.checkAuth.value.user);
  const { zwiftId: zwiftIdPage } = useParams();
  // Награды райдера загружаются отдельным запросом, как и на странице «Награды».
  const [awards, setAwards] = useState(null);
  // Сдвиг бейджей друг под друга: положительный — зазор, отрицательный — наложение.
  const [awardsShift, setAwardsShift] = useState(0);
  const awardsRef = useRef(null);
  const awardsRowRef = useRef(null);
  // Привязки, сохранённые в текущей сессии: слайс обновляется сразу после ответа сервера.
  const savedServices = useSelector((state) => state.externalAccounts.externalAccounts);

  const isAdmin = ['admin'].includes(role);

  // Ссылки на дополнительные профили (Strava, Garmin Connect). Приходят в данных профиля райдера,
  // а для своей страницы, если сервер их ещё не отдал, берём из привязанных сервисов аккаунта.
  const isOwnProfile = zwiftId == zwiftIdPage;
  let accountServices = externalAccountServices || [];

  if (!accountServices.length && isOwnProfile) {
    accountServices = ownAccountServices || [];
  }

  // Сохранённые в текущей сессии привязки перекрывают данные профиля, поэтому иконки обновляются
  // сразу после успешного ответа сервера, без повторного запроса профиля райдера.
  const servicesMap = new Map(accountServices.map((item) => [item.service, item.accountId]));

  if (isOwnProfile) {
    Object.entries(savedServices || {}).forEach(([service, accountId]) => {
      servicesMap.set(service, accountId);
    });
  }

  const externalProfiles = [...servicesMap]
    .map(([service, accountId]) => ({
      service,
      icon: EXTERNAL_SERVICE_ICONS[service],
      url: accountId
        ? EXTERNAL_SERVICE_URLS[service]?.replace('{id}', encodeURIComponent(accountId))
        : '',
    }))
    .filter((item) => item.icon && item.url);

  const dispatch = useDispatch();

  // Награды нужны только для компактного ряда бейджей; пока данных нет,
  // блок наград не отрисовывается.
  useEffect(() => {
    // После сброса профиля блок может отрисоваться с пустыми данными: запрос
    // без zwiftId отправлять нельзя, иначе сервер вернёт ошибку валидации.
    if (!profile.zwiftId) {
      setAwards(null);
      return undefined;
    }

    let isActual = true;

    setAwards(null);

    dispatch(fetchProfileAwards({ zwiftId: profile.zwiftId }))
      .unwrap()
      .then((data) => {
        if (isActual) {
          setAwards(data.data);
        }
      })
      .catch(() => {
        if (isActual) {
          setAwards(null);
        }
      });

    return () => {
      isActual = false;
    };
  }, [dispatch, profile.zwiftId]);

  const powerBadges = awards
    ? mergePowerAwards(awards.power, awards.powerPerKg)
        .map((award) => ({ award, image: getPowerBadgePath(award) }))
        .filter((item) => item.image)
    : [];
  // Награды за сегменты сворачиваются в заглушки с числом мест 1–3.
  const segmentBadges = awards
    ? SEGMENT_PLACES.map((item) => ({
        ...item,
        count: awards.segments.filter((award) => award.place === item.place).length,
      })).filter((item) => item.count > 0)
    : [];
  const hasAwards = powerBadges.length > 0 || segmentBadges.length > 0;
  const awardsCount = powerBadges.length + segmentBadges.length;

  // Бейджи всегда в один ряд: пока есть ширина — с зазором, при нехватке ширины
  // каждый следующий сдвигается под предыдущий, но не меньше MIN_AWARDS_STEP видимой части.
  useEffect(() => {
    const container = awardsRef.current;
    const row = awardsRowRef.current;
    let observer;

    if (container && row) {
      const updateShift = () => {
        const badgeWidth = row.children[0]?.getBoundingClientRect().width ?? 0;
        const count = row.children.length;

        if (!badgeWidth || count < 2) {
          setAwardsShift(0);
          return;
        }

        const step = (container.clientWidth - badgeWidth) / (count - 1);
        const shift = step - badgeWidth;

        setAwardsShift(
          shift >= 0
            ? Math.min(MAX_AWARDS_GAP, shift)
            : Math.max(MIN_AWARDS_STEP - badgeWidth, shift)
        );
      };

      updateShift();

      observer = new ResizeObserver(updateShift);
      observer.observe(container);
    }

    return () => observer?.disconnect();
  }, [powerBadges.length, segmentBadges.length]);

  const refreshProfile = () => {
    dispatch(fetchProfileRefresh()).then((data) => {
      if (data.meta.requestStatus === 'fulfilled') {
        // Запрос обновленных данных профиля и обновление стора на клиенте.
        dispatch(fetchUserProfile({ zwiftId }));
      }
    });
  };
  console.log(profile);

  return (
    <div className={styles.wrapper}>
      <div className={styles.bio}>{profile?.bio}</div>
      <div className={styles.params}>
        <div className={styles.block__img}>
          <div className={styles.box__img}>
            <LogoRider
              source={profile.imageSrc}
              firstName={profile.firstName}
              lastName={profile.lastName}
              enlargeLogo={enlargeLogo}
            />
          </div>

          {/* кнопка запроса на обновление данных аккаунта */}
          {zwiftId == zwiftIdPage && (
            <button onClick={refreshProfile} className={styles.btn}>
              обновить данные
            </button>
          )}

          {/* сервисы трансляций и ссылки на дополнительные профили райдера */}
          {!!(streamsEnabled?.length || externalProfiles?.length) && (
            <div className={styles.platform}>
              {streamsEnabled?.map((stream) => (
                <a href={stream.url} target="_blank" rel="noreferrer" key={stream.platform}>
                  <img
                    src={platformIcons[stream.platform]}
                    alt={'stream platform'}
                    className={styles.icon__platform}
                  />
                </a>
              ))}
              {externalProfiles.map((item) => (
                <a href={item.url} target="_blank" rel="noreferrer" key={item.service}>
                  <img
                    src={item.icon}
                    alt={`${item.service} profile`}
                    className={styles.icon__platform}
                  />
                </a>
              ))}
            </div>
          )}
        </div>

        <dl className={styles.list}>
          <div className={styles.box__term}>
            <dt className={styles.term}>РАЙДЕР</dt>
            <dd
              className={styles.term__description}
            >{`${profile.firstName} ${profile.lastName}`}</dd>
          </div>

          {/* Команда */}
          {profile.team && (
            <div className={styles.box__term}>
              <dt className={styles.term}>Команда</dt>
              <dd className={styles.term__description}>
                <TeamLogoBox
                  team={profile.team}
                  background={profile.team.appearance?.badgeBackground}
                  color={profile.team.appearance?.badgeTextColor}
                />
              </dd>
            </div>
          )}

          {profile.zCategory && (
            <div className={styles.box__term}>
              <MyTooltip tooltip={'Категория, присвоенная Звифтом '}>
                <dt className={styles.term}>z-Категория</dt>
              </MyTooltip>
              <dd className={styles.term__description}>
                <CategoryMF
                  male={profile.male}
                  category={profile.zCategory}
                  categoryWomen={profile.zCategoryWomen}
                  squareSize={18}
                />
              </dd>
            </div>
          )}

          <div className={styles.box__term}>
            <MyTooltip tooltip={'Гоночные рейтинговые очки'}>
              <dt className={styles.term}>Racing Score</dt>
            </MyTooltip>
            <dd className={styles.term__description}>{profile.racingScore}</dd>
          </div>

          <div className={styles.box__term}>
            <dt className={styles.term}>ВЕС</dt>
            <dd className={styles.term__description}>
              {getWeightStr(profile.weight)}
              {'кг'}
            </dd>
          </div>

          <div className={styles.box__term}>
            <dt className={styles.term}>ВОЗРАСТ</dt>
            <dd className={styles.term__description}>{getAgeCategory(profile.age)}</dd>
          </div>

          <div className={styles.box__term}>
            <dt className={styles.term}>ZWIFTID</dt>
            <dd className={cx('term__description', 'box__zwiftId')}>
              {profile.zwiftId}
              {isAdmin && (
                <Link to={`/admin/riders/${profile.zwiftId}/main`}>
                  <IconEdit squareSize={20} />
                </Link>
              )}
            </dd>
          </div>

          <div className={styles.box__term}>
            <dt className={styles.term}>ЗАЕЗДОВ</dt>
            <dd className={styles.term__description}>{quantityRace}</dd>
          </div>
        </dl>

        {/* Награды: бейджи мощности и удельной мощности в один ряд, сегменты — заглушками по местам */}
        {hasAwards && (
          <div className={styles.awards} ref={awardsRef}>
            <div
              className={styles.awards__row}
              ref={awardsRowRef}
              style={{ '--awards-shift': `${awardsShift}px` }}
            >
              {powerBadges.map(({ award, image }, index) => {
                const metric = award.kind === 'powerPerKg' ? 'Удельная мощность' : 'Мощность';
                const label = `${metric} ${
                  POWER_INTERVAL_LABELS[award.interval] ?? `${award.interval} сек`
                } — ${award.place}-е место (${POWER_GENDER_LABELS[award.gender] ?? 'все'})`;

                return (
                  <Link
                    key={`${award.kind}-${award.gender}-${award.interval}`}
                    className={styles.awards__badge}
                    style={{ '--awards-order': awardsCount - index }}
                    to={`/race/statistics/leaders/${
                      award.gender === 'female' ? 'female' : 'male'
                    }`}
                    title={label}
                    aria-label={label}
                  >
                    <img className={styles.awards__badgeImage} src={image} alt="" />
                  </Link>
                );
              })}

              {segmentBadges.map((item, index) => (
                <div
                  key={item.place}
                  className={cx('awards__segments', item.modifier)}
                  style={{ '--awards-order': awardsCount - powerBadges.length - index }}
                  title={`${item.label} на сегментах: ${item.count}`}
                  aria-label={`${item.label} на сегментах: ${item.count}`}
                >
                  <span className={styles.awards__segmentsCaption}>{item.caption}</span>
                  <span className={styles.awards__segmentsValue}>{item.count}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ProfileBlock;
