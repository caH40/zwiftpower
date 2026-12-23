# Авторизация через Yandex ID

## Общая схема

1. На страницах входа, регистрации и в настройках аккаунта показывается иконка Yandex ID.
2. Клиент сохраняет контекст OAuth в `sessionStorage` (`__zp_yandex-oauth-context`): режим
   (`register`, `login`, `link`), данные устройства, местоположение и путь возврата.
3. В текущем окне открывается стандартная страница Yandex OAuth:

   ```text
   https://oauth.yandex.ru/authorize?response_type=token
     &client_id=<ID приложения>
     &redirect_uri=<FRONT>/api/auth/callback/yandex
     &force_confirm=yes
   ```

   Параметр `force_confirm=yes` заставляет Yandex показывать выбор аккаунта и экран с
   перечнем передаваемых данных даже при повторном входе. Стандартную страницу Yandex нельзя
   встроить в iframe (`X-Frame-Options: DENY`), поэтому она открывается в текущей вкладке,
   а не в отдельном окне.
4. После подтверждения Yandex возвращает `access_token` на callback-страницу
   `/api/auth/callback/yandex` (токен приходит в hash или query).
5. Callback-страница забирает контекст, удаляет токен из адресной строки и отправляет его
   на серверный endpoint выбранного режима.
6. После успешного ответа сохраняется `accessToken` (кроме привязки), обновляется состояние
   аутентификации в Redux и выполняется возврат на сохранённый путь.

## Серверные endpoints

| Метод | Адрес | Назначение |
|---|---|---|
| `POST` | `/api/auth/registration/yandex` | Регистрация по Yandex ID |
| `POST` | `/api/auth/authorization/yandex` | Вход по Yandex ID |
| `POST` | `/api/auth/link/yandex` | Привязка Yandex ID к текущему аккаунту, требуется `Authorization: Bearer` |

Для регистрации и входа тело запроса:

```json
{
  "tokens": { "access_token": "<токен Yandex>" },
  "device": { "deviceId": "..." },
  "location": {}
}
```

Для привязки тело: `{ "tokens": { "access_token": "<токен Yandex>" } }`.

## Серверная реализация

- `server/src/service/authentication/yandexid/profile.ts` получает профиль через
  `GET https://login.yandex.ru/info` с заголовком `Authorization: OAuth <access_token>` и
  преобразует его к `externalAccounts.yandex`.
- `registration.ts`, `authorization.ts`, `link.ts` реализуют три режима.
- В `TokenAuth` сохраняется `authService: 'yandex'`.
- `externalAccounts.yandex` содержит `id`, `firstName`, `lastName`, `avatarSrc`, `gender`,
  `birthday` и `email`. Тип `id` — строка.
- Привязка Yandex ID не перезаписывает привязанный VK ID и наоборот.

## Email из Yandex ID

- При регистрации через Yandex ID используется `default_email` / `emails[0]`. Если Yandex не
  передал email, создаётся временный `temp_email_...@example.com`.
- Если у существующего аккаунта временный email, он заполняется email из Yandex ID при входе
  или привязке Yandex ID.
- Если email уже принадлежит другому аккаунту, регистрация, вход и привязка блокируются.
  Пользователю возвращается ошибка с подсказкой войти в существующий аккаунт и привязать
  Yandex ID в разделе «Настройка аккаунта». Проверка выполняется и для аккаунтов с обычным
  email, чтобы Yandex ID нельзя было привязать к другому аккаунту.
- Если у аккаунта уже установлен обычный email, при привязке Yandex ID он не перезаписывается.

## Клиентская реализация

- `client/src/services/yandexAuthService.js` — запуск OAuth в текущем окне и сохранение
  контекста.
- `client/src/Pages/Auth/Callback/CallbackYandexID.jsx` — разбор токена, вызов серверного
  endpoint, обновление Redux и возврат на исходную страницу.
- `client/src/components/UI/OAuth/OAuth.jsx` — иконка Yandex ID в режимах регистрации, входа
  и привязки.
- `client/src/Pages/Profile/SettingsAccount/AuthInfoBlocks/Yandex.jsx` — блок Yandex ID в
  настройках аккаунта.
- Ошибки аутентификации Yandex ID показываются в тосте и дублируются в `console.error`.

## Настройка OAuth-приложения

В приложении Yandex OAuth необходимо указать Redirect URI
`<FRONT>/api/auth/callback/yandex` и разрешения на логин, имя, фамилию, пол, портрет и email.
`client_id` задан в `client/src/services/yandexAuthService.js`. Дополнительные серверные
переменные окружения для Yandex ID не используются.
