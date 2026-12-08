import { createAsyncThunk } from '@reduxjs/toolkit';

import { myAxios } from '../../../../api/axios';
import { serverExpress } from '../../../../config/environment';
import { handlerErrorAsyncThunk } from '../utils/handler-error';

/**
 * Лучшие результаты райдеров по всем сегментам заезда.
 */
export const fetchSegmentsBest = createAsyncThunk(
  'segments/best',
  async ({ eventId }, thunkAPI) => {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/segments/events/${eventId}/best`,
        method: 'get',
      });

      return response.data;
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);

/**
 * Справочник всех сегментов Zwift, сгруппированных по мирам.
 */
export const fetchSegmentsCatalog = createAsyncThunk(
  'segments/catalog',
  async (_, thunkAPI) => {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/segments/catalog`,
        method: 'get',
      });

      return response.data;
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);

/**
 * Все результаты атлета на сегментах заезда.
 */
export const fetchAthleteSegments = createAsyncThunk(
  'segments/athlete',
  async ({ eventId, athleteId }, thunkAPI) => {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/segments/events/${eventId}/athletes/${athleteId}`,
        method: 'get',
      });

      return response.data;
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);

/**
 * Онлайн-результаты райдеров на сегментах текущего заезда.
 */
export const fetchSegmentsLive = createAsyncThunk(
  'segments/live',
  async ({ eventId }, thunkAPI) => {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/segments/events/${eventId}/live`,
        method: 'get',
      });

      return response.data;
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);

/**
 * Обновление онлайн-результатов сегментов заезда из API Zwift.
 */
export const fetchUpdateSegmentsLive = createAsyncThunk(
  'segments/live/update',
  async ({ eventId }, thunkAPI) => {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/segments/events/${eventId}/live`,
        method: 'put',
      });

      return response.data;
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);

/**
 * Временное обновление данных по сегментам заезда из API Zwift.
 */
export const fetchUpdateSegments = createAsyncThunk(
  'segments/update',
  async ({ eventId }, thunkAPI) => {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/segments/events/${eventId}`,
        method: 'put',
      });

      return response.data;
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);

/**
 * Страница сегмента: лучшие результаты всех райдеров на сегменте по полу с пагинацией.
 */
export const fetchSegmentPage = createAsyncThunk(
  'segments/page',
  async ({ segmentId, gender, page, docsOnPage, period }, thunkAPI) => {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/segments/${segmentId}`,
        method: 'get',
        params: { gender, page, docsOnPage, period },
      });

      return response.data;
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);
