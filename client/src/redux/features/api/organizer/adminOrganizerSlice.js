import { createSlice } from '@reduxjs/toolkit';

import { lsAdminOrganizerId } from '../../../../constants/localstorage';

const initialState = {
  // _id организатора, выбранного админом для работы в кабинете организатора.
  organizerId: window.localStorage.getItem(lsAdminOrganizerId) || null,
};

/**
 * Слайс выбранного админом организатора (вариант «админ действует от имени организатора»).
 */
const adminOrganizerSlice = createSlice({
  name: 'adminOrganizer',
  initialState,
  reducers: {
    setAdminOrganizerId(state, action) {
      state.organizerId = action.payload || null;
    },
    resetAdminOrganizerId(state) {
      state.organizerId = null;
    },
  },
});

export const { setAdminOrganizerId, resetAdminOrganizerId } = adminOrganizerSlice.actions;

export default adminOrganizerSlice.reducer;
