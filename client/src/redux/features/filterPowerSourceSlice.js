import { createSlice } from '@reduxjs/toolkit';

import { powerSourceButtons } from '../../assets/filters';

/**
 * Источник данных о мощности для таблиц результатов:
 * fit — данные из FIT-файла (по умолчанию), protocol — данные из протокола Zwift.
 */
const filterPowerSourceSlice = createSlice({
  name: 'filterPowerSource',
  initialState: { value: powerSourceButtons[0].source },
  reducers: {
    setPowerSource(state, action) {
      state.value =
        powerSourceButtons.find((value) => value.name === action.payload.name)?.source ||
        powerSourceButtons[0].source;
    },
    // При открытии страницы всегда показываются данные из FIT-файла.
    resetPowerSource(state) {
      state.value = powerSourceButtons[0].source;
    },
  },
});

export const { setPowerSource, resetPowerSource } = filterPowerSourceSlice.actions;

export default filterPowerSourceSlice.reducer;
