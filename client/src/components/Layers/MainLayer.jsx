import { Suspense, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';

import CustomizedSnackbars from '../UI/Snackbars/CustomizedSnackbars';
import PopupInput from '../UI/PopupInput/PopupInput';
import PopupFormRelease from '../UI/PopupFormRelease/PopupFormRelease';
import PopupFormContainer from '../UI/PopupFormContainer/PopupFormContainer';
import { LoadingPage } from '../../Pages/LoadingPage/LoadingPage';
import { isStorageAvailable } from '../../utils/safeStorage';
import { fetchWinterSkins } from '../../redux/features/siteSettingsSlice';
// import BottomSlideUpAds from '../BottomSlideUpAds/BottomSlideUpAds';

import Snowfall from '../WinterDecor/Snowfall';

import Body from './Body';
import Footer from './Footer/Footer';
import Header from './Header/Header';

import styles from './Body.module.css';

function MainLayer() {
  const dispatch = useDispatch();
  const { snow, santaHat, christmasTree } = useSelector(
    (state) => state.siteSettings.winterSkins
  );

  useEffect(() => {
    dispatch(fetchWinterSkins());
  }, [dispatch]);

  return (
    <div>
      {/* <BottomSlideUpAds /> */}
      <CustomizedSnackbars>
        {!isStorageAvailable() && (
          <div className={styles.notice}>
            В браузере отключены cookie — вход и сохранение настроек недоступны
          </div>
        )}
        <Header showSantaHat={santaHat} />
        <Body>
          <Suspense fallback={<LoadingPage />}>
            <Outlet />
          </Suspense>
        </Body>
        <Footer showTree={christmasTree} />
        {snow && <Snowfall />}
        <PopupInput />
        <PopupFormRelease />
        <PopupFormContainer />
      </CustomizedSnackbars>
    </div>
  );
}

export default MainLayer;
