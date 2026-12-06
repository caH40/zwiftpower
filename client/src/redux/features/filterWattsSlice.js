import { createSlice } from '@reduxjs/toolkit';

import { wattsButtons } from '../../assets/filters';

const filterWattsSlice = createSlice({
  name: 'filterWatts',
  initialState: {
    value: { name: wattsButtons[0].name, column: wattsButtons[0].column, isActive: true },
  },
  reducers: {
    setWattsCategory(state, action) {
      state.value = wattsButtons.find((value) => value.name === action.payload.name) || {};
    },
  },
});

export const { setWattsCategory } = filterWattsSlice.actions;

export default filterWattsSlice.reducer;
