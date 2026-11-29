import { createSlice } from '@reduxjs/toolkit';

import { fetchEventsForTemplate } from './fetchEventsForTemplate';

const initialState = {
  events: [],
  status: null,
  error: null,
};

/**
 * Слайс со списком заездов организатора для выбора шаблона при создании Эвента.
 */
const eventsTemplateSlice = createSlice({
  name: 'eventsTemplate',
  initialState,
  reducers: {
    resetEventsTemplate(state) {
      state.events = initialState.events;
      state.status = initialState.status;
      state.error = initialState.error;
    },
  },

  extraReducers: (builder) => {
    builder.addCase(fetchEventsForTemplate.pending, (state) => {
      state.error = null;
      state.status = 'loading';
    });

    builder.addCase(fetchEventsForTemplate.fulfilled, (state, action) => {
      state.events = action.payload;
      state.error = null;
      state.status = 'resolved';
    });

    builder.addCase(fetchEventsForTemplate.rejected, (state, action) => {
      state.status = 'rejected';
      state.error = action.payload;
    });
  },
});

export const { resetEventsTemplate } = eventsTemplateSlice.actions;

export default eventsTemplateSlice.reducer;
