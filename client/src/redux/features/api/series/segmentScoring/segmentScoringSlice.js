import { createSlice } from '@reduxjs/toolkit';

import {
  fetchCreateSegmentPointsTable,
  fetchRecalculateSegmentScoring,
  fetchSegmentStandings,
  fetchSegmentPointsTables,
  fetchSegmentScoring,
  fetchUpdateSegmentScoring,
} from './fetchSegmentScoring';

const initialState = {
  settings: null,
  status: null,
  error: null,
  pointsTables: [],
  tablesStatus: null,
  standings: null,
  standingsStatus: null,
};

/**
 * Слайс настроек сегментных зачётов серии.
 */
const segmentScoringSlice = createSlice({
  name: 'seriesSegmentScoring',
  initialState,
  reducers: {
    resetSegmentScoring: (state) => {
      state.settings = null;
      state.status = null;
      state.error = null;
    },
    resetSegmentPointsTables: (state) => {
      state.pointsTables = [];
      state.tablesStatus = null;
    },
    resetSegmentStandings: (state) => {
      state.standings = null;
      state.standingsStatus = null;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchSegmentScoring.pending, (state) => {
      state.status = 'loading';
      state.error = null;
    });
    builder.addCase(fetchSegmentScoring.fulfilled, (state, action) => {
      state.settings = action.payload.settings;
      state.status = 'resolved';
    });
    builder.addCase(fetchSegmentScoring.rejected, (state, action) => {
      state.status = 'rejected';
      state.error = action.payload;
    });

    builder.addCase(fetchUpdateSegmentScoring.pending, (state) => {
      state.status = 'loading';
    });
    builder.addCase(fetchUpdateSegmentScoring.fulfilled, (state, action) => {
      state.settings = action.payload.settings;
      state.status = 'resolved';
    });
    builder.addCase(fetchUpdateSegmentScoring.rejected, (state, action) => {
      state.status = 'rejected';
      state.error = action.payload;
    });

    builder.addCase(fetchRecalculateSegmentScoring.pending, (state) => {
      state.status = 'loading';
    });
    builder.addCase(fetchRecalculateSegmentScoring.fulfilled, (state) => {
      state.status = 'resolved';
    });
    builder.addCase(fetchRecalculateSegmentScoring.rejected, (state, action) => {
      state.status = 'rejected';
      state.error = action.payload;
    });

    builder.addCase(fetchSegmentPointsTables.pending, (state) => {
      state.tablesStatus = 'loading';
    });
    builder.addCase(fetchSegmentPointsTables.fulfilled, (state, action) => {
      state.pointsTables = action.payload.tables ?? [];
      state.tablesStatus = 'resolved';
    });
    builder.addCase(fetchSegmentPointsTables.rejected, (state, action) => {
      state.tablesStatus = 'rejected';
      state.error = action.payload;
    });

    builder.addCase(fetchCreateSegmentPointsTable.fulfilled, (state, action) => {
      if (action.payload?.table) {
        state.pointsTables = [action.payload.table, ...state.pointsTables];
      }
    });

    builder.addCase(fetchSegmentStandings.pending, (state) => {
      state.standingsStatus = 'loading';
    });
    builder.addCase(fetchSegmentStandings.fulfilled, (state, action) => {
      state.standings = action.payload;
      state.standingsStatus = 'resolved';
    });
    builder.addCase(fetchSegmentStandings.rejected, (state, action) => {
      state.standingsStatus = 'rejected';
      state.error = action.payload;
    });
  },
});

export const { resetSegmentScoring, resetSegmentPointsTables, resetSegmentStandings } =
  segmentScoringSlice.actions;

export default segmentScoringSlice.reducer;
