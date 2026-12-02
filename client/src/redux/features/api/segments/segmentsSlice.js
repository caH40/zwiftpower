import { createSlice } from '@reduxjs/toolkit';

import {
  fetchAthleteSegments,
  fetchSegmentPage,
  fetchSegmentsBest,
  fetchSegmentsCatalog,
  fetchSegmentsLive,
} from './fetchSegments';

const initialState = {
  best: null,
  bestStatus: null,
  live: null,
  liveStatus: null,
  athlete: null,
  athleteStatus: null,
  catalog: null,
  catalogStatus: null,
  segmentPage: null,
  segmentPageStatus: null,
  error: null,
};

/**
 * Слайс с данными по сегментам заезда из БД.
 */
const segmentsSlice = createSlice({
  name: 'segments',
  initialState,
  reducers: {
    resetSegments(state) {
      state.best = initialState.best;
      state.bestStatus = initialState.bestStatus;
      state.live = initialState.live;
      state.liveStatus = initialState.liveStatus;
      state.athlete = initialState.athlete;
      state.athleteStatus = initialState.athleteStatus;
      state.catalog = initialState.catalog;
      state.catalogStatus = initialState.catalogStatus;
      state.segmentPage = initialState.segmentPage;
      state.segmentPageStatus = initialState.segmentPageStatus;
      state.error = initialState.error;
    },
    resetAthleteSegments(state) {
      state.athlete = initialState.athlete;
      state.athleteStatus = initialState.athleteStatus;
    },
    resetSegmentsCatalog(state) {
      state.catalog = initialState.catalog;
      state.catalogStatus = initialState.catalogStatus;
    },
    resetSegmentPage(state) {
      state.segmentPage = initialState.segmentPage;
      state.segmentPageStatus = initialState.segmentPageStatus;
    },
  },

  extraReducers: (builder) => {
    // Лучшие результаты по сегментам заезда.
    builder.addCase(fetchSegmentsBest.pending, (state) => {
      state.bestStatus = 'loading';
      state.error = null;
    });

    builder.addCase(fetchSegmentsBest.fulfilled, (state, action) => {
      state.best = action.payload;
      state.bestStatus = 'resolved';
      state.error = null;
    });

    builder.addCase(fetchSegmentsBest.rejected, (state, action) => {
      state.bestStatus = 'rejected';
      state.error = action.payload;
    });

    // Онлайн-результаты райдеров на сегментах текущего заезда.
    builder.addCase(fetchSegmentsLive.pending, (state) => {
      state.liveStatus = 'loading';
      state.error = null;
    });

    builder.addCase(fetchSegmentsLive.fulfilled, (state, action) => {
      state.live = action.payload;
      state.liveStatus = 'resolved';
      state.error = null;
    });

    builder.addCase(fetchSegmentsLive.rejected, (state, action) => {
      state.liveStatus = 'rejected';
      state.error = action.payload;
    });

    // Результаты атлета на сегментах заезда.
    builder.addCase(fetchAthleteSegments.pending, (state) => {
      state.athleteStatus = 'loading';
      state.error = null;
    });

    builder.addCase(fetchAthleteSegments.fulfilled, (state, action) => {
      state.athlete = action.payload;
      state.athleteStatus = 'resolved';
      state.error = null;
    });

    builder.addCase(fetchAthleteSegments.rejected, (state, action) => {
      state.athleteStatus = 'rejected';
      state.error = action.payload;
    });

    // Справочник сегментов по мирам.
    builder.addCase(fetchSegmentsCatalog.pending, (state) => {
      state.catalogStatus = 'loading';
      state.error = null;
    });

    builder.addCase(fetchSegmentsCatalog.fulfilled, (state, action) => {
      state.catalog = action.payload;
      state.catalogStatus = 'resolved';
      state.error = null;
    });

    builder.addCase(fetchSegmentsCatalog.rejected, (state, action) => {
      state.catalogStatus = 'rejected';
      state.error = action.payload;
    });

    // Страница сегмента: лучшие результаты по полу.
    builder.addCase(fetchSegmentPage.pending, (state) => {
      state.segmentPageStatus = 'loading';
      state.error = null;
    });

    builder.addCase(fetchSegmentPage.fulfilled, (state, action) => {
      state.segmentPage = action.payload;
      state.segmentPageStatus = 'resolved';
      state.error = null;
    });

    builder.addCase(fetchSegmentPage.rejected, (state, action) => {
      state.segmentPageStatus = 'rejected';
      state.error = action.payload;
    });
  },
});

export const {
  resetSegments,
  resetAthleteSegments,
  resetSegmentsCatalog,
  resetSegmentPage,
} = segmentsSlice.actions;

export default segmentsSlice.reducer;
