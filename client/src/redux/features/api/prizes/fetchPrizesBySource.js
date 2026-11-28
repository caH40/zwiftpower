import { createAsyncThunk } from '@reduxjs/toolkit';

import { myAxios } from '../../../../api/axios';
import { serverExpress } from '../../../../config/environment';
import { handlerErrorAsyncThunk } from '../utils/handler-error';

/**
 * Розыгрыши призов по источнику: заезд, этап серии или генеральная классификация.
 */
export const fetchPrizesBySource = createAsyncThunk(
  'prizes/getBySource',
  async ({ sourceType, eventId, urlSlug, stageOrder }, thunkAPI) => {
    try {
      let url;

      if (sourceType === 'event') {
        url = `${serverExpress}/api/prizes/event/${eventId}`;
      } else if (sourceType === 'stage') {
        url = `${serverExpress}/api/prizes/stage/${urlSlug}/${stageOrder}`;
      } else {
        url = `${serverExpress}/api/prizes/gc/${urlSlug}`;
      }

      const response = await myAxios({ url, method: 'get' });

      return response.data;
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);
