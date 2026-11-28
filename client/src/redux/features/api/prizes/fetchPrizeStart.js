import { createAsyncThunk } from '@reduxjs/toolkit';

import { getAlert } from '../../alertMessageSlice';
import { myAxios } from '../../../../api/axios';
import { serverExpress } from '../../../../config/environment';
import { handlerErrorAsyncThunk } from '../utils/handler-error';

/**
 * Запуск розыгрыша приза (рандомайзер).
 */
export const fetchPrizeStart = createAsyncThunk(
  'prize/start',
  async ({ prizeId, zwiftIds, winnersCount }, thunkAPI) => {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/prizes/${prizeId}/start`,
        method: 'post',
        data: { zwiftIds, winnersCount },
      });

      thunkAPI.dispatch(
        getAlert({
          message: `Розыгрыш проведён, попытка №${response.data.attempt}`,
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
