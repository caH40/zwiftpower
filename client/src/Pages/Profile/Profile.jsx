import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Outlet, useLocation, useParams } from 'react-router-dom';
import { Transition } from 'react-transition-group';
import cn from 'classnames/bind';

import NavBarProfile from '../../components/UI/NavBarProfile/NavBarProfile';
import ProfileBlock from '../../components/ProfileBlock/ProfileBlock';
import { fetchUserProfile, resetUserProfile } from '../../redux/features/api/userProfileSlice';
import { setTitlePage } from '../../redux/features/titleSlice';
import SkeletonProfileBlock from '../../components/SkeletonLoading/SkeletonProfileBlock/SkeletonProfileBlock';

import styles from './Profile.module.css';

const cx = cn.bind(styles);

/**
 * Лэйаут для страниц профиля с блоком изображения и основных данных райдера.
 */
function Profile() {
  // const { isScreenLg: isDesktop } = useResize();
  const {
    profile,
    quantityRace,
    streamsEnabled,
    externalAccountServices,
    status: statusProfile,
  } = useSelector((state) => state.fetchUserProfile);
  const [source, setSource] = useState('');
  const [showEnlargeLogo, setShowEnlargeLogo] = useState(false);
  const userAuth = useSelector((state) => state.checkAuth.value);
  const { zwiftId } = useParams();
  const { pathname } = useLocation();

  const dispatch = useDispatch();

  // Заголовок в шапке «Профиль пользователя» ставится только для страницы самого профиля:
  // вкладки профиля задают свой заголовок в своих страницах (иначе он перезаписывался).
  useEffect(() => {
    if (/^\/profile\/[^/]+\/?$/.test(pathname)) {
      dispatch(setTitlePage({ title: 'Профиль пользователя' }));
    }
  }, [dispatch, pathname]);

  // useAd(adNumbers);

  // Получение данных профиля райдера с сервера.
  useEffect(() => {
    dispatch(fetchUserProfile({ zwiftId }));

    return () => dispatch(resetUserProfile());
  }, [dispatch, userAuth, zwiftId]);

  // увеличение размера лого райдера
  const enlargeLogo = (src) => {
    setShowEnlargeLogo(true);
    setSource(src);
  };

  return (
    <>
      <section className={styles.wrapper}>
        {/* отображение увеличенного лого райдера */}
        <Transition in={showEnlargeLogo} unmountOnExit timeout={250}>
          {(state) => (
            <div className={cx('modal', state)} onClick={() => setShowEnlargeLogo(false)}>
              <img src={source} alt="Large Logo" className={styles.logo__large} />
            </div>
          )}
        </Transition>

        <NavBarProfile zwiftId={+zwiftId} addCls={'mb15'} />

        {/* Блок профиля: изображение и основные данные райдера */}
        <SkeletonProfileBlock status={statusProfile} />

        {statusProfile === 'resolved' && (
          <ProfileBlock
            profile={profile}
            enlargeLogo={enlargeLogo}
            streamsEnabled={streamsEnabled}
            externalAccountServices={externalAccountServices}
            quantityRace={quantityRace || 0}
          />
        )}

        <Outlet />
      </section>
    </>
  );
}
export default Profile;
