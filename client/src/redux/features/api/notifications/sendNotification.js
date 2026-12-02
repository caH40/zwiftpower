import { createAsyncThunk } from '@reduxjs/toolkit';

import { myAxios } from '../../../../api/axios';
import { serverExpress } from '../../../../config/environment';
import { handlerErrorAsyncThunk } from '../utils/handler-error';

/**
 * Отправка оповещения пользователям на почту.
 */
export const sendNotification = createAsyncThunk(
  'users/sendNotification',
  async function ({ text, notificationsTypes, subject, title, excludedUserIds }, thunkAPI) {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/admin/notification`,
        method: 'post',
        data: { text, notificationsTypes, subject, title, excludedUserIds },
      });

      return response.data;
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);

/**
 * Получение списка пользователей, которым будет отправлено письмо-оповещение.
 */
export const getNotificationRecipients = createAsyncThunk(
  'users/getNotificationRecipients',
  async function ({ notificationsTypes }, thunkAPI) {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/admin/notification/recipients`,
        method: 'post',
        data: { notificationsTypes },
      });

      return response.data;
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);

/**
 * Запрос на письма-оповещения для предварительного просмотра и контроля содержимого.
 */
export const getNotificationLetterPreview = createAsyncThunk(
  'users/getNotificationLetterPreview',
  async function ({ text, notificationsTypes, subject, title }, thunkAPI) {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/admin/notification/letter-preview`,
        method: 'post',
        data: {
          text,
          notificationsTypes: JSON.stringify(notificationsTypes),
          subject,
          title,
        },
      });

      return response.data;
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);

/**
 * Загрузка изображения для письма-оповещения в облачное хранилище.
 * В ответ приходит адрес сохраненного изображения для вставки в текст письма.
 */
export const uploadNotificationImage = createAsyncThunk(
  'users/uploadNotificationImage',
  async function ({ imageFile }, thunkAPI) {
    try {
      const formData = new FormData();
      formData.append('imageFile', imageFile);

      const response = await myAxios({
        url: `${serverExpress}/api/admin/notification/image`,
        method: 'post',
        data: formData,
      });

      return response.data;
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);

/**
 * Запрос на письма-оповещения для предварительного просмотра и контроля содержимого.
 */
export const postEventsEmailPreview = createAsyncThunk(
  'users/postEventsEmailPreview',
  async function ({ eventsEmailPreview }, thunkAPI) {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/admin/notification/events-preview`,
        method: 'post',
        data: {
          eventsEmailPreview,
        },
      });

      return response.data;
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);
