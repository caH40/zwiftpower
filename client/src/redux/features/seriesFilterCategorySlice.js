import { createSlice } from '@reduxjs/toolkit';

/**
 * Выбранная категория на страницах результатов серии заездов.
 * Не зависит от общего фильтра категории на остальных страницах.
 */
const seriesFilterCategorySlice = createSlice({
  name: 'seriesFilterCategory',
  initialState: { value: { name: 'All', isActive: true } },
  reducers: {
    setSeriesFilterCategory(state, action) {
      state.value = action.payload;
    },
    resetSeriesFilterCategory(state) {
      state.value = { name: 'All', isActive: true };
    },
  },
});

export const { setSeriesFilterCategory, resetSeriesFilterCategory } =
  seriesFilterCategorySlice.actions;

export default seriesFilterCategorySlice.reducer;
