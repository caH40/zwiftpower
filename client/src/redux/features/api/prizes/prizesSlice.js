import { createSlice } from '@reduxjs/toolkit';

import { fetchPrizes } from './fetchPrizes';
import { fetchPrizePost } from './fetchPrizePost';
import { fetchPrizeUpdate } from './fetchPrizeUpdate';
import { fetchPrizeDelete } from './fetchPrizeDelete';

const initialState = {
  prizes: [], // Список розыгрышей призов организатора.
  error: null,
  status: null,
  statusDelete: null,
  errorDelete: null,
};

const prizesSlice = createSlice({
  name: 'prizes',
  initialState,
  reducers: {
    resetPrizes: (state) => {
      state.prizes = [];
      state.error = null;
      state.status = null;
      state.statusDelete = null;
      state.errorDelete = null;
    },
  },

  extraReducers: (builder) => {
    // Получение списка розыгрышей.
    builder.addCase(fetchPrizes.pending, (state) => {
      state.error = null;
      state.status = 'loading';
    });
    builder.addCase(fetchPrizes.fulfilled, (state, action) => {
      state.prizes = action.payload;
      state.status = 'resolved';
      state.error = null;
    });
    builder.addCase(fetchPrizes.rejected, (state, action) => {
      state.prizes = [];
      state.status = 'rejected';
      state.error = action.payload;
    });

    // Создание розыгрыша.
    builder.addCase(fetchPrizePost.fulfilled, (state, action) => {
      state.prizes.unshift(action.payload);
    });

    // Обновление розыгрыша.
    builder.addCase(fetchPrizeUpdate.fulfilled, (state, action) => {
      const index = state.prizes.findIndex((prize) => prize._id === action.payload._id);

      if (index !== -1) {
        state.prizes[index] = action.payload;
      }
    });

    // Удаление розыгрыша.
    builder.addCase(fetchPrizeDelete.pending, (state) => {
      state.errorDelete = null;
      state.statusDelete = 'loading';
    });
    builder.addCase(fetchPrizeDelete.fulfilled, (state, action) => {
      state.statusDelete = 'resolved';
      state.errorDelete = null;
      state.prizes = state.prizes.filter((prize) => prize._id !== action.payload.prizeId);
    });
    builder.addCase(fetchPrizeDelete.rejected, (state, action) => {
      state.statusDelete = 'rejected';
      state.errorDelete = action.payload;
    });
  },
});

export const { resetPrizes } = prizesSlice.actions;

export default prizesSlice.reducer;
