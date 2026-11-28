import { createAsyncThunk } from '@reduxjs/toolkit';

import { getAlert } from '../../alertMessageSlice';
import { myAxios } from '../../../../api/axios';
import { serverExpress } from '../../../../config/environment';
import { handlerErrorAsyncThunk } from '../utils/handler-error';

/**
 * Создание розыгрыша приза.
 */
export const fetchPrizePost = createAsyncThunk(
  'prize/post',
  async ({ link, prizeName, prizeUrl, quantity, rules }, thunkAPI) => {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/prizes`,
        method: 'post',
        data: { link, prizeName, prizeUrl, quantity, rules },
      });

      thunkAPI.dispatch(
        getAlert({
          message: `Розыгрыш приза "${response.data.prizeName}" создан`,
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
