import { useSelector } from 'react-redux';

import useTitle from '../../../hook/useTitle';
import FormAccount from '../../../components/UI/FormAccount/FormAccount';
import JSONBlock from '../../../components/JSONBlock/JSONBlock';
import OAuth from '../../../components/UI/OAuth/OAuth';

import styles from './SettingsAccount.module.css';
import VkIdAuthInfoBlock from './AuthInfoBlocks/Vk';
import YandexIdAuthInfoBlock from './AuthInfoBlocks/Yandex';
import CredentialAuthInfoBlock from './AuthInfoBlocks/Credential';
import ExternalAccounts from './ExternalAccounts/ExternalAccounts';

/**
 * Страница настройки аккаунта.
 */
export default function SettingsAccount() {
  const { user } = useSelector((state) => state.checkAuth.value);

  // Если username или email начинается с temp_ значит они созданы автоматически
  // при регистрации через сторонние сервисы аутентификации (VK ID, Yandex ID и т.д.)
  const hasCredentialAuth =
    !user?.username?.startsWith('temp_') && !user?.email?.startsWith('temp_');

  const hasVkAuth = user?.externalAccounts?.vk;
  const hasYandexAuth = user?.externalAccounts?.yandex;

  const linkedProviders = [
    ...(hasVkAuth ? ['vk'] : []),
    ...(hasYandexAuth ? ['yandex'] : []),
  ];
  const noAvailableAuthServices = Boolean(hasVkAuth && hasYandexAuth);

  useTitle('Настройка аккаунта');
  return (
    <div className={styles.wrapper}>
      <h3 className={styles.title}>Данные аккаунта</h3>
      <div className={styles.wrapper__block}>
        <FormAccount
          role={user.role}
          username={user.username}
          email={user.email}
          userId={user.id}
        />
      </div>

      {/* Используемые сервисы аутентификации */}
      <h3 className={styles.title}>Используемые сервисы для входа в аккаунт</h3>
      {/* Блок аутентификации через логин/пароль */}
      {hasCredentialAuth && (
        <div className={styles.wrapper__block}>
          <CredentialAuthInfoBlock user={user} />
        </div>
      )}

      {/* Блок аутентификации через VK ID */}
      {hasVkAuth && (
        <div className={styles.wrapper__block}>
          <VkIdAuthInfoBlock user={user} />
        </div>
      )}

      {/* Блок аутентификации через Yandex ID */}
      {hasYandexAuth && (
        <div className={styles.wrapper__block}>
          <YandexIdAuthInfoBlock user={user} />
        </div>
      )}

      <h3 className={styles.title}>Привязать дополнительные сервисы для входа в аккаунт</h3>
      <div className={styles.wrapper__block}>
        {noAvailableAuthServices ? (
          'Нет доступных сервисов аутентификации'
        ) : (
          <OAuth mode="link" hiddenProviders={linkedProviders} />
        )}
      </div>

      <h3 className={styles.title}>Привязка сторонних приложений</h3>
      <ExternalAccounts externalAccountServices={user?.externalAccountServices} />

      {/* <JSONBlock json={user} /> */}
    </div>
  );
}
