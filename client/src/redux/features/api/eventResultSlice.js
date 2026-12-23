// id:eventId получение результатов эвента
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

import { getAlert } from '../alertMessageSlice';
import { serverExpress } from '../../../config/environment';
import { myAxios } from '../../../api/axios';

// Результаты заезда: без параметров пагинации отдаются все, с номером страницы — по 50.
export const fetchResultEvent = createAsyncThunk(
  'eventGet/fetchResultEvent',
  async function (payload, thunkAPI) {
    // Поддерживаются оба варианта вызова: id заезда и объект с параметрами пагинации.
    const { eventId, page, category, docsOnPage } =
      typeof payload === 'object' && payload !== null ? payload : { eventId: payload };

    try {
      const params = {};
      if (page) {
        params.page = page;
      }
      if (category && category !== 'All') {
        params.category = category;
      }
      if (docsOnPage) {
        params.docsOnPage = docsOnPage;
      }

      const response = await axios({
        url: `${serverExpress}/api/race/results/${eventId}`,
        method: 'get',
        params,
      });
      return response.data;
    } catch (error) {
      const message = error.response.data.message || error.message;
      thunkAPI.dispatch(getAlert({ message, type: 'error', isOpened: true }));
      return thunkAPI.rejectWithValue({ message });
    }
  }
);

/**
 * Ручной пересчёт рейтинговых очков ZPRU в результатах заезда.
 */
export const fetchUpdateRacePoints = createAsyncThunk(
  'eventGet/updateRacePoints',
  async function ({ eventId }, thunkAPI) {
    try {
      const response = await myAxios({
        url: '/api/race/points',
        method: 'put',
        data: { eventId },
      });
      return response.data;
    } catch (error) {
      const message = error.response?.data?.message || error.message;
      thunkAPI.dispatch(getAlert({ message, type: 'error', isOpened: true }));
      return thunkAPI.rejectWithValue({ message });
    }
  }
);

const eventResultSlice = createSlice({  name: 'eventGet',
  initialState: {
    eventData: {},
    resultsRow: [],
    resultsPrepared: [],
    resultsDnf: [],
    categories: [],
    quantityPages: 1,
    currentPage: 1,
    dnfTotal: 0,
    status: null,
    error: null,
  },
  reducers: {
    resetResults: (state) => {
      state.eventData = {};
      state.resultsRow = [];
      state.resultsPrepared = [];
      state.resultsDnf = [];
      state.categories = [];
      state.quantityPages = 1;
      state.currentPage = 1;
      state.dnfTotal = 0;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchResultEvent.pending, (state) => {
      state.error = null;
      state.status = 'loading';
    });
    builder.addCase(fetchResultEvent.fulfilled, (state, action) => {
      state.status = 'resolved';
      const { event, categories = [], quantityPages, currentPage, dnfTotal } = action.payload;
      const { results, resultsDnf = [], ...eventRow } = event;

      state.resultsPrepared = results;
      state.resultsRow = results;
      state.resultsDnf = resultsDnf;
      state.categories = categories;
      state.eventData = eventRow;
      state.quantityPages = quantityPages ?? 1;
      state.currentPage = currentPage ?? 1;
      state.dnfTotal = dnfTotal ?? resultsDnf.length;
    });
    builder.addCase(fetchResultEvent.rejected, (state, action) => {
      state.status = 'rejected';
      state.error = action.payload;
    });
  },
});

export const { resetResults } = eventResultSlice.actions;

export default eventResultSlice.reducer;
