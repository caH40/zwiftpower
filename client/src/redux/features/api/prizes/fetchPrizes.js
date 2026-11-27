import { createAsyncThunk } from '@reduxjs/toolkit';

import { myAxios } from '../../../../api/axios';
import { serverExpress } from '../../../../config/environment';
import { handlerErrorAsyncThunk } from '../utils/handler-error';

/**
 * Список розыгрышей призов организатора.
 */
export const fetchPrizes = createAsyncThunk('prizes/get', async (_, thunkAPI) => {
  try {
    const response = await myAxios({
      url: `${serverExpress}/api/prizes`,
      method: 'get',
    });

    return response.data;
  } catch (error) {
    return handlerErrorAsyncThunk({ error, thunkAPI });
  }
});
