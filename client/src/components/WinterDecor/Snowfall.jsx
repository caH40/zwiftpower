import { snowflakes } from '../../assets/winter';

import styles from './Snowfall.module.css';

/**
 * Зимний снегопад поверх страницы. Не перехватывает клики и скрыт при
 * включённом в системе уменьшении анимации.
 */
function Snowfall() {
  return (
    <div className={styles.snow} aria-hidden="true">
      {snowflakes.map((flake) => (
        <span
          key={flake.id}
          className={styles.flake}
          style={{
            left: `${flake.left}%`,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            opacity: flake.opacity,
            animationDelay: `${flake.delay}s`,
            animationDuration: `${flake.duration}s`,
          }}
        />
      ))}
    </div>
  );
}

export default Snowfall;
