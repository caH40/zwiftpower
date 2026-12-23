import styles from './AuthInfoBlock.module.css';

/**
 * Блок информации с сервиса аутентификации Yandex ID.
 */
export default function YandexIdAuthInfoBlock({ user }) {
  return (
    <div className={styles.wrapper}>
      <div className={styles.box__subtitle}>
        <img className={styles.icon__service} src="/images/yandex.svg" alt="OAuth icon" />
        <h4 className={styles.subtitle}>Yandex ID</h4>
      </div>

      <div className={styles.service}>
        {user.externalAccounts.yandex.avatarSrc && (
          <img
            src={user.externalAccounts.yandex.avatarSrc}
            className={styles.image}
            alt="Avatar"
          />
        )}

        <dl className={styles.list}>
          <dt className={styles.term}>firstName</dt>
          <dd className={styles.description}>
            {user.externalAccounts.yandex.firstName}
          </dd>

          <dt className={styles.term}>lastName</dt>
          <dd className={styles.description}>
            {user.externalAccounts.yandex.lastName}
          </dd>
        </dl>
      </div>
    </div>
  );
}
