import { createAsyncThunk } from '@reduxjs/toolkit';

import { myAxios } from '../../../../api/axios';
import { serverExpress } from '../../../../config/environment';
import { handlerErrorAsyncThunk } from '../utils/handler-error';

/**
 * Создание Организатора заездов самим пользователем.
 */
export const fetchPostOrganizerCreate = createAsyncThunk(
  'organizerCreate/post',
  async ({ name, shortName }, thunkAPI) => {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/organizer/create`,
        method: 'post',
        data: { name, shortName },
      });

      return response.data;
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);
