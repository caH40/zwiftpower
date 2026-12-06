import { useSelector } from 'react-redux';

// import Hamburger from '../../UI/Hamburger/Hamburger';
import NavBar from '../../UI/NavBar/NavBar';
import PopupMenu from '../../UI/PopupMenu/PopupMenu';
import LoaderZ from '../../LoaderZ/LoaderZ';
import SantaHat from '../../WinterDecor/SantaHat';
import useLoader from '../../../hook/useLoader';

import styles from './Header.module.css';

function Header({ showSantaHat = true }) {
  const titlePage = useSelector((state) => state.titlePage.value.title);
  const { isVisible } = useSelector((state) => state.menuBurger);
  const { isLoading } = useLoader();
  // const { user } = useSelector((state) => state.checkAuth.value);

  // const isAdmin = ['admin'].includes(user.role);
  return (
    <header className={styles.header}>
      {isVisible ? <PopupMenu /> : ''}
      <div className={styles.title__box}>
        <div className={styles.logo}>
          <LoaderZ isLoading={isLoading} />
          {showSantaHat && <SantaHat className={styles.santaHat} />}
        </div>
        <h1 className={styles.title}>{titlePage}</h1>
      </div>
      <div className={styles.header__right}>
        <NavBar />

        {/* {isAdmin && <Hamburger />} */}
      </div>
    </header>
  );
}

export default Header;
