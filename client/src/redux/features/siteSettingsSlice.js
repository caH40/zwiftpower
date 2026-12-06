import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { myAxios } from '../../api/axios';

import { getAlert } from './alertMessageSlice';

/**
 * Настройки зимних украшений сайта: снегопад, шапка на логотипе, ёлочка в футере.
 */
const DEFAULT_WINTER_SKINS = {
  snow: true,
  santaHat: true,
  christmasTree: true,
};

/**
 * Получение настроек зимних украшений сайта.
 */
export const fetchWinterSkins = createAsyncThunk(
  'siteSettings/fetchWinterSkins',
  async (_, thunkAPI) => {
    try {
      const response = await myAxios({ url: '/api/settings/winter-skins', method: 'get' });

      return response.data.winterSkins;
    } catch (error) {
      return thunkAPI.rejectWithValue({
        message: error.response?.data?.message || error.message,
      });
    }
  }
);

/**
 * Сохранение настроек зимних украшений сайта.
 */
export const saveWinterSkins = createAsyncThunk(
  'siteSettings/saveWinterSkins',
  async (winterSkins, thunkAPI) => {
    try {
      const response = await myAxios({
        url: '/api/admin/settings/winter-skins',
        method: 'put',
        data: winterSkins,
      });

      return response.data.winterSkins;
    } catch (error) {
      const message = error.response?.data?.message || error.message;

      thunkAPI.dispatch(getAlert({ message, type: 'error', isOpened: true }));

      return thunkAPI.rejectWithValue({ message });
    }
  }
);

const siteSettingsSlice = createSlice({
  name: 'siteSettings',
  initialState: {
    winterSkins: DEFAULT_WINTER_SKINS,
    status: null,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchWinterSkins.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchWinterSkins.fulfilled, (state, action) => {
        state.status = 'resolved';
        state.winterSkins = action.payload;
      })
      .addCase(fetchWinterSkins.rejected, (state, action) => {
        state.status = 'rejected';
        state.error = action.payload?.message;
      })
      .addCase(saveWinterSkins.pending, (state) => {
        state.status = 'saving';
        state.error = null;
      })
      .addCase(saveWinterSkins.fulfilled, (state, action) => {
        state.status = 'resolved';
        state.winterSkins = action.payload;
      })
      .addCase(saveWinterSkins.rejected, (state, action) => {
        state.status = 'rejected';
        state.error = action.payload?.message;
      });
  },
});

export default siteSettingsSlice.reducer;
