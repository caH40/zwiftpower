import { Link, NavLink, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import cn from 'classnames';

import { addClasses as cns } from '../../../utils/additional-classes';
import { profileButtons, profileButtonsSeconds } from '../../../assets/profile-buttons';
import IconResultsSmall from '../../icons/IconResultsSmall';
import IconPower from '../../icons/IconPower';
import IconScoreBased from '../../icons/IconScoreBased';
import IconWeight from '../../icons/IconWeight';
import IconParamsRoute from '../../icons/Params/IconParamsRoute';
import IconProfile from '../../icons/IconProfile';
import IconCupRank from '../../icons/IconCupRank';

import styles from './NavBarProfile.module.css';

// Иконки кнопок профиля для мобильной версии (по page кнопки).
const PROFILE_ICONS = {
  results: IconResultsSmall,
  power: IconPower,
  'racing-score': IconScoreBased,
  'weight-and-height': IconWeight,
  segments: IconParamsRoute,
  awards: IconCupRank,
  'settings/account': IconProfile,
};

function NavBarProfile({ zwiftId, addCls }) {
  const { status, user } = useSelector((state) => state.checkAuth.value);
  const location = useLocation();

  // Отображать кнопку настроек только для своего профиля.
  const showSettings = status && zwiftId === user.zwiftId;

  // Не показывать кнопки при просмотре своего аккаунта если не добавлен zwiftId.
  const hideProfileButtons = status && !user.zwiftId && zwiftId === 0;

  const getStyle = (isActive, index) => {
    // в зависимости от относительного положения и количества кнопок применяются разные стили
    const quantityBtn = profileButtons.length;

    const positions = {
      [styles.button__left]: index === 0 && quantityBtn !== 1,
      [styles.button__center]: index !== 0 && quantityBtn > 2 && index + 1 !== quantityBtn,
      [styles.button__right]: index !== 0 && index + 1 === quantityBtn,
    };

    if (isActive) {
      return cn(styles.button, styles.active, positions);
    } else {
      return cn(styles.button, positions);
    }
  };

  // Иконка кнопки, которая показывается вместо названия на узких экранах.
  const renderIcon = (page) => {
    const Icon = PROFILE_ICONS[page];

    return (
      Icon && (
        <span className={styles.icon}>
          <Icon squareSize={20} tooltip="" color="#000000" />
        </span>
      )
    );
  };

  return (
    <nav className={cn(styles.wrapper, cns(styles, addCls))}>
      {!hideProfileButtons && (
        <div
          className={styles.wrapper__buttons}
          style={{ '--profile-buttons-count': profileButtons.length }}
        >
          {profileButtons.map((buttonLink, index) => (
            <NavLink
              className={({ isActive }) => getStyle(isActive, index)}
              to={`/profile/${zwiftId}/${buttonLink.page}`}
              title={buttonLink.name}
              aria-label={buttonLink.name}
              key={buttonLink.id}
            >
              <span className={styles.label}>{buttonLink.name}</span>
              {renderIcon(buttonLink.page)}
            </NavLink>
          ))}
        </div>
      )}

      {showSettings && (
        <div className={cn(styles.wrapper__buttons, styles.wrapper__buttons_solo)}>
          {profileButtonsSeconds.map((buttonLink) => (
            <Link
              className={cn(styles.button, styles.button__solo, {
                [styles.active]: location.pathname.includes('settings'),
              })}
              to={`/profile/${zwiftId}/${buttonLink.page}`}
              title={buttonLink.name}
              aria-label={buttonLink.name}
              key={buttonLink.id}
            >
              <span className={styles.label}>{buttonLink.name}</span>
              {renderIcon(buttonLink.page)}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}

export default NavBarProfile;
