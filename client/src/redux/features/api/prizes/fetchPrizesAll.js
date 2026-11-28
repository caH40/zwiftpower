import { createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

import { serverExpress } from '../../../../config/environment';
import { handlerErrorAsyncThunk } from '../utils/handler-error';

/**
 * Все розыгрыши призов от всех организаторов.
 */
export const fetchPrizesAll = createAsyncThunk(
  'prizes/getAll',
  async ({ page = 1, docsOnPage = 20 }, thunkAPI) => {
    try {
      const response = await axios({
        url: `${serverExpress}/api/prizes/all?page=${page}&docsOnPage=${docsOnPage}`,
        method: 'get',
      });

      return response.data;
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);
