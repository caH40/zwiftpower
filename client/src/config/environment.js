export const domain = import.meta.env.VITE_DOMAIN;
export const serverExpress = import.meta.env.VITE_SERVER_EXPRESS;
export const serverFront = import.meta.env.VITE_SERVER_FRONT;
export const webSocketServer = import.meta.env.VITE_WS_SERVER;
export const isDevelopmentMode = import.meta.env.VITE_NODE_ENV === 'development';
export const vkClientId = Number(import.meta.env.VITE_VK_CLIENT_ID) || null;
export const yandexClientId = import.meta.env.VITE_YANDEX_CLIENT_ID || null;
