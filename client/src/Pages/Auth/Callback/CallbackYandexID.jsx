import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';

import { postRegistrationYandex } from '../../../api/registration';
import { postAuthorizationYandex } from '../../../api/authorization';
import { postLinkYandexAccount } from '../../../api/link';
import { getAuth } from '../../../redux/features/authSlice';
import { getAlert } from '../../../redux/features/alertMessageSlice';
import { lsAccessToken } from '../../../constants/localstorage';
import { YANDEX_OAUTH_CONTEXT_KEY } from '../../../services/yandexAuthService';

/**
 * Получение параметров OAuth из hash и query строки callback-страницы.
 */
const getOAuthParams = () => {
  const hash = window.location.hash.replace(/^#/, '');
  const search = window.location.search.replace(/^\?/, '');

  return new URLSearchParams(`${hash}&${search}`);
};

export default function CallbackYandexID() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const isHandled = useRef(false);

  useEffect(() => {
    if (isHandled.current) {
      return;
    }
    isHandled.current = true;

    const params = getOAuthParams();
    const accessToken = params.get('access_token');
    const oauthError = params.get('error_description') || params.get('error');
    const contextRaw = sessionStorage.getItem(YANDEX_OAUTH_CONTEXT_KEY);
    sessionStorage.removeItem(YANDEX_OAUTH_CONTEXT_KEY);
    window.history.replaceState(null, '', window.location.pathname);

    let context = null;
    try {
      context = contextRaw ? JSON.parse(contextRaw) : null;
    } catch (error) {
      context = null;
    }

    const returnPath = context?.returnPath || '/';

    const finishWithError = (message) => {
      console.error('Ошибка аутентификации Yandex ID:', message); // eslint-disable-line no-console
      dispatch(
        getAlert({
          message: message || 'Не удалось выполнить вход через Yandex ID',
          type: 'error',
          isOpened: true,
        })
      );
      navigate(returnPath, { replace: true });
    };

    const finish = async () => {
      if (oauthError || !accessToken) {
        finishWithError(oauthError || 'Не получен токен Yandex ID');
        return;
      }

      if (!context?.mode) {
        finishWithError('Не найдены данные для завершения входа через Yandex ID');
        return;
      }

      const tokens = { access_token: accessToken };

      try {
        if (context.mode === 'register') {
          const response = await postRegistrationYandex({
            tokens,
            device: context.device,
            location: context.location,
          });

          localStorage.setItem(lsAccessToken, response.data.accessToken);
          dispatch(getAuth({ status: true, user: response.data.user }));
          dispatch(getAlert({ message: response.message, type: 'success', isOpened: true }));
        } else if (context.mode === 'login') {
          const response = await postAuthorizationYandex({
            tokens,
            device: context.device,
            location: context.location,
          });

          localStorage.setItem(lsAccessToken, response.data.accessToken);
          dispatch(getAuth({ status: true, user: response.data.user }));
          dispatch(getAlert({ message: response.message, type: 'success', isOpened: true }));
        } else if (context.mode === 'link') {
          const response = await postLinkYandexAccount({ tokens });

          dispatch(getAuth({ status: true, user: response.data.user }));
          dispatch(getAlert({ message: response.message, type: 'success', isOpened: true }));
        } else {
          throw new Error('Некорректный режим аутентификации Yandex ID');
        }

        navigate(returnPath, { replace: true });
      } catch (error) {
        finishWithError(
          error?.response?.data?.message ||
            error?.message ||
            'Не удалось выполнить вход через Yandex ID'
        );
      }
    };

    finish();
  }, [dispatch, navigate]);

  return null;
}
