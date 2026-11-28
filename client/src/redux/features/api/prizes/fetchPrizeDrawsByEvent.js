import { createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

import { serverExpress } from '../../../../config/environment';

/**
 * Розыгрыши призов по заезду для карточки заезда (без алертов об ошибке).
 */
export const fetchPrizeDrawsByEvent = createAsyncThunk(
  'prizes/fetchDrawsByEvent',
  async ({ eventId }, thunkAPI) => {
    try {
      const response = await axios({
        url: `${serverExpress}/api/prizes/event/${eventId}`,
        method: 'get',
      });

      return { eventId, draws: response.data };
    } catch {
      return thunkAPI.rejectWithValue({ eventId });
    }
  }
);
