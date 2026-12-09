import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import axios from 'axios';

import { getAlert } from '../alertMessageSlice';
import { serverExpress } from '../../../config/environment';

// Награды райдера в профиле.
export const fetchProfileAwards = createAsyncThunk(
  'profileAwards/get',
  async function ({ zwiftId }, thunkAPI) {
    try {
      const response = await axios({
        url: `${serverExpress}/api/race/profile/${zwiftId}/awards`,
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

const profileAwardsSlice = createSlice({
  name: 'profileAwards',
  initialState: {
    awards: null,
    status: null,
    error: null,
  },
  reducers: {
    resetProfileAwards: (state) => {
      state.awards = null;
      state.status = null;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchProfileAwards.pending, (state) => {
      state.awards = null;
      state.error = null;
      state.status = 'loading';
    });
    builder.addCase(fetchProfileAwards.fulfilled, (state, action) => {
      state.error = null;
      state.status = 'resolved';
      state.awards = action.payload.data;
    });
    builder.addCase(fetchProfileAwards.rejected, (state, action) => {
      state.status = 'rejected';
      state.error = action.payload;
    });
  },
});

export const { resetProfileAwards } = profileAwardsSlice.actions;

export default profileAwardsSlice.reducer;
