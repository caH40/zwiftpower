import { createAsyncThunk } from '@reduxjs/toolkit';

import { myAxios } from '../../../../api/axios';
import { serverExpress } from '../../../../config/environment';
import { handlerErrorAsyncThunk } from '../utils/handler-error';

/**
 * Разбор ссылки на источник розыгрыша: заезд, этап серии или генеральная классификация.
 * Возвращает данные источника (id, название, изображение) для заполнения формы.
 */
export const fetchPrizeSource = createAsyncThunk(
  'prize/getSource',
  async ({ link }, thunkAPI) => {
    try {
      const response = await myAxios({
        url: `${serverExpress}/api/prizes/parse-source`,
        method: 'post',
        data: { link },
      });

      return response.data;
    } catch (error) {
      return handlerErrorAsyncThunk({ error, thunkAPI });
    }
  }
);
