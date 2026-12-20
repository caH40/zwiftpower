import { createAsyncThunk } from '@reduxjs/toolkit';

import { getAlert } from '../../../alertMessageSlice';
import { myAxios } from '../../../../../api/axios';
import { serverExpress } from '../../../../../config/environment';
import { handlerErrorAsyncThunk } from '../../utils/handler-error';

/**
 * Настройки сегментных зачётов серии.
 */
export const fetchSegmentScoring = createAsyncThunk(
  'seriesSegmentScoring/get',
  async ({ seriesId }, thunkAPI) => {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/organizer/series/segment-scoring/${seriesId}`,
        method: 'get',
      });

      return response.data;
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);

/**
 * Сохранение настроек сегментных зачётов серии.
 */
export const fetchUpdateSegmentScoring = createAsyncThunk(
  'seriesSegmentScoring/put',
  async ({ seriesId, pointsTable, stages }, thunkAPI) => {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/organizer/series/segment-scoring`,
        method: 'put',
        data: { seriesId, pointsTable, stages },
      });

      thunkAPI.dispatch(
        getAlert({
          message: response.data.message || 'Настройки сегментных зачётов сохранены',
          type: 'success',
          isOpened: true,
        })
      );

      return response.data;
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);

/**
 * Пересчёт сегментных зачётов серии.
 */
export const fetchRecalculateSegmentScoring = createAsyncThunk(
  'seriesSegmentScoring/recalculate',
  async ({ seriesId }, thunkAPI) => {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/organizer/series/segment-scoring/recalculate`,
        method: 'post',
        data: { seriesId },
      });

      thunkAPI.dispatch(
        getAlert({
          message: response.data.message || 'Сегментные зачёты пересчитаны',
          type: 'success',
          isOpened: true,
        })
      );

      return response.data;
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);

/**
 * Таблицы очков за место на сегменте (организатора).
 */
export const fetchSegmentPointsTables = createAsyncThunk(
  'segmentPointsTables/get',
  async (_, thunkAPI) => {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/organizer/segment-points-tables`,
        method: 'get',
      });

      return response.data;
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);

/**
 * Таблицы сегментных зачётов: по этапу или генеральный зачёт.
 */
export const fetchSegmentStandings = createAsyncThunk(
  'seriesSegmentScoring/standings',
  async ({ seriesId, stageOrder }, thunkAPI) => {
    try {
      const query = stageOrder ? `?stageOrder=${stageOrder}` : '';
      const response = await myAxios({
        url: `${serverExpress}/api/organizer/series/segment-scoring/${seriesId}/standings${query}`,
        method: 'get',
      });

      return response.data;
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);

/**
 * Создание таблицы очков за место на сегменте.
 */
export const fetchCreateSegmentPointsTable = createAsyncThunk(
  'segmentPointsTables/post',
  async (data, thunkAPI) => {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/organizer/segment-points-tables`,
        method: 'post',
        data,
      });

      return response.data;
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);
