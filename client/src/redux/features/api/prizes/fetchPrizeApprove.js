import { createAsyncThunk } from '@reduxjs/toolkit';

import { getAlert } from '../../alertMessageSlice';
import { myAxios } from '../../../../api/axios';
import { serverExpress } from '../../../../config/environment';
import { handlerErrorAsyncThunk } from '../utils/handler-error';

/**
 * Утверждение результатов розыгрыша приза.
 */
export const fetchPrizeApprove = createAsyncThunk(
  'prize/approve',
  async ({ prizeId }, thunkAPI) => {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/prizes/${prizeId}/approve`,
        method: 'post',
      });

      thunkAPI.dispatch(
        getAlert({
          message: 'Розыгрыш утверждён',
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
