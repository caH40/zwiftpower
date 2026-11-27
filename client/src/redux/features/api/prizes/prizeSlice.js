import { createSlice } from '@reduxjs/toolkit';

import { fetchPrizeSource } from './fetchPrizeSource';

const initialState = {
  source: null, // Данные источника: заезд, этап серии или генеральная классификация.
  error: null,
  status: null,
};

const prizeSlice = createSlice({
  name: 'prize',
  initialState,
  reducers: {
    resetPrizeSource: (state) => {
      state.source = null;
      state.error = null;
      state.status = null;
    },
  },

  extraReducers: (builder) => {
    builder.addCase(fetchPrizeSource.pending, (state) => {
      state.error = null;
      state.status = 'loading';
    });
    builder.addCase(fetchPrizeSource.fulfilled, (state, action) => {
      state.source = action.payload;
      state.status = 'resolved';
      state.error = null;
    });
    builder.addCase(fetchPrizeSource.rejected, (state, action) => {
      state.source = null;
      state.status = 'rejected';
      state.error = action.payload;
    });
  },
});

export const { resetPrizeSource } = prizeSlice.actions;

export default prizeSlice.reducer;
