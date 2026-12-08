import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import axios from 'axios';

import { getAlert } from '../alertMessageSlice';
import { serverExpress } from '../../../config/environment';

// Лучшие результаты райдера на сегментах по всем заездам.
export const fetchAthleteSegments = createAsyncThunk(
  'athleteSegments/get',
  async function ({ zwiftId }, thunkAPI) {
    try {
      const response = await axios({
        url: `${serverExpress}/api/race/profile/${zwiftId}/segments`,
        method: 'get',
      });

      return response.data;
    } catch (error) {
      const message = error.response.data.message || error.message;
      thunkAPI.dispatch(getAlert({ message, type: 'error', isOpened: true }));
      return thunkAPI.rejectWithValue({ message });
    }
  }
);

const athleteSegmentsSlice = createSlice({
  name: 'athleteSegments',
  initialState: {
    segments: [],
    status: null,
    error: null,
  },
  reducers: {
    resetAthleteSegments: (state) => {
      state.segments = [];
      state.status = null;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchAthleteSegments.pending, (state) => {
      state.segments = [];
      state.error = null;
      state.status = 'loading';
    });
    builder.addCase(fetchAthleteSegments.fulfilled, (state, action) => {
      state.error = null;
      state.status = 'resolved';
      state.segments = action.payload.data.segments;
    });
    builder.addCase(fetchAthleteSegments.rejected, (state, action) => {
      state.status = 'rejected';
      state.error = action.payload;
    });
  },
});

export const { resetAthleteSegments } = athleteSegmentsSlice.actions;

export default athleteSegmentsSlice.reducer;
