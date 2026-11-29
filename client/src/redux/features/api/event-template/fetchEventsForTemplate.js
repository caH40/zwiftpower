import { createAsyncThunk } from '@reduxjs/toolkit';

import { myAxios } from '../../../../api/axios';
import { serverExpress } from '../../../../config/environment';
import { handlerErrorAsyncThunk } from '../utils/handler-error';

/**
 * Получение заездов клуба для выбора одного из них в качестве шаблона.
 */
export const fetchEventsForTemplate = createAsyncThunk(
  'zwift/eventsForTemplate',
  async function ({ clubId }, thunkAPI) {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/zwift/events/templates?clubId=${clubId}`,
        method: 'get',
      });

      return response.data;
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);
