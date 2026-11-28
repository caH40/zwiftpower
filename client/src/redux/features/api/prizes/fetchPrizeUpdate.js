import { createAsyncThunk } from '@reduxjs/toolkit';

import { getAlert } from '../../alertMessageSlice';
import { myAxios } from '../../../../api/axios';
import { serverExpress } from '../../../../config/environment';
import { handlerErrorAsyncThunk } from '../utils/handler-error';

/**
 * Обновление розыгрыша приза: название приза, ссылка на приз, количество призов.
 */
export const fetchPrizeUpdate = createAsyncThunk(
  'prize/patch',
  async ({ prizeId, prizeName, prizeUrl, quantity, rules }, thunkAPI) => {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/prizes/${prizeId}`,
        method: 'patch',
        data: { prizeName, prizeUrl, quantity, rules },
      });

      thunkAPI.dispatch(
        getAlert({
          message: `Розыгрыш приза "${response.data.prizeName}" обновлён`,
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
