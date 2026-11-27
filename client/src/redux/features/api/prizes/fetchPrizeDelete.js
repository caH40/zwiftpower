import { createAsyncThunk } from '@reduxjs/toolkit';

import { getAlert } from '../../alertMessageSlice';
import { myAxios } from '../../../../api/axios';
import { serverExpress } from '../../../../config/environment';
import { handlerErrorAsyncThunk } from '../utils/handler-error';

/**
 * Удаление розыгрыша приза.
 */
export const fetchPrizeDelete = createAsyncThunk(
  'prize/delete',
  async ({ prizeId }, thunkAPI) => {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/prizes/${prizeId}`,
        method: 'delete',
      });

      thunkAPI.dispatch(
        getAlert({
          message: response.data.message,
          type: 'success',
          isOpened: true,
        })
      );

      return { prizeId, message: response.data.message };
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);
