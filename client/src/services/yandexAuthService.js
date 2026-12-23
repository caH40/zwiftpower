import { serverFront } from '../config/environment';

const YANDEX_CLIENT_ID = '25754f72455a42bc859e05dfc722c1de';
const YANDEX_OAUTH_URL = 'https://oauth.yandex.ru/authorize';

export const YANDEX_OAUTH_CONTEXT_KEY = '__zp_yandex-oauth-context';

/**
 * Получение пути возврата после OAuth в текущем окне.
 */
const getReturnPath = () => {
  try {
    const referrer = document.referrer ? new URL(document.referrer) : null;

    if (referrer && referrer.origin === window.location.origin) {
      return `${referrer.pathname}${referrer.search}${referrer.hash}`;
    }
  } catch (error) {
    return '/';
  }

  return '/';
};

/**
 * Запуск стандартной OAuth-авторизации Yandex ID в текущем окне.
 * Перед переходом сохраняет режим и данные для обработки callback-страницей.
 */
export const startYandexAuthentication = ({ mode, device, location }) => {
  const returnPath =
    mode === 'link'
      ? `${window.location.pathname}${window.location.search}${window.location.hash}`
      : getReturnPath();

  sessionStorage.setItem(
    YANDEX_OAUTH_CONTEXT_KEY,
    JSON.stringify({ mode, device, location, returnPath })
  );

  const redirectUri = `${serverFront}/api/auth/callback/yandex`;
  const oauthUrl = `${YANDEX_OAUTH_URL}?response_type=token&client_id=${encodeURIComponent(
    YANDEX_CLIENT_ID
  )}&redirect_uri=${encodeURIComponent(redirectUri)}&force_confirm=yes`;

  window.location.assign(oauthUrl);
};
