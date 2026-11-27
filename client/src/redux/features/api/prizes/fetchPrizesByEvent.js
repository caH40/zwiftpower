import { createAsyncThunk } from '@reduxjs/toolkit';

import { myAxios } from '../../../../api/axios';
import { serverExpress } from '../../../../config/environment';
import { handlerErrorAsyncThunk } from '../utils/handler-error';

/**
 * Розыгрыши призов по заезду (публичные данные).
 */
export const fetchPrizesByEvent = createAsyncThunk(
  'prizes/getByEvent',
  async ({ eventId }, thunkAPI) => {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/prizes/event/${eventId}`,
        method: 'get',
      });

      return response.data;
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);
