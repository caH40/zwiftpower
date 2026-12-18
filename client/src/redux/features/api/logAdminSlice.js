import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { myAxios } from '../../../api/axios';
import { getAlert } from '../alertMessageSlice';

export const fetchLogAdmin = createAsyncThunk(
  'logsGet/logAdmin',
  async function (id, thunkAPI) {
    try {
      const response = await myAxios({
        url: `/api/logs/admin?id=${id}`,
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

const logAdminSlice = createSlice({
  name: 'logAdmin',
  initialState: {
    log: null,
    status: null,
    error: null,
  },
  reducers: {
    resetLogAdmin: (state) => {
      state.log = null;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchLogAdmin.pending, (state) => {
      state.error = null;
      state.status = 'loading';
    });
    builder.addCase(fetchLogAdmin.fulfilled, (state, action) => {
      state.error = null;
      state.status = 'resolved';
      state.log = action.payload;
    });
    builder.addCase(fetchLogAdmin.rejected, (state, action) => {
      state.status = 'rejected';
      state.error = action.payload;
    });
  },
});

export const { resetLogAdmin } = logAdminSlice.actions;

export default logAdminSlice.reducer;
