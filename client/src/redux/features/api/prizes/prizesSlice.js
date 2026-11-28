import { createSlice } from '@reduxjs/toolkit';

import { fetchPrizes } from './fetchPrizes';
import { fetchPrizesByEvent } from './fetchPrizesByEvent';
import { fetchPrizesBySource } from './fetchPrizesBySource';
import { fetchPrizePost } from './fetchPrizePost';
import { fetchPrizeApprove } from './fetchPrizeApprove';
import { fetchPrizeDrawsByEvent } from './fetchPrizeDrawsByEvent';
import { fetchPrizeStart } from './fetchPrizeStart';
import { fetchPrizeUpdate } from './fetchPrizeUpdate';
import { fetchPrizesAll } from './fetchPrizesAll';
import { fetchPrizeDelete } from './fetchPrizeDelete';

const initialState = {
  prizes: [], // Список розыгрышей призов организатора.
  error: null,
  status: null,
  statusDelete: null,
  errorDelete: null,
  eventPrizes: [], // Розыгрыши призов по конкретному заезду.
  statusEvent: null,
  errorEvent: null,
  drawPrizes: [], // Розыгрыши призов для страницы розыгрыша.
  statusDraw: null,
  errorDraw: null,
  startStatus: null,
  startError: null,
  approveStatus: null,
  approveError: null,
  drawsByEvent: {}, // Розыгрыши по eventId для карточек заездов: { [eventId]: [{ prizeName, quantity }] }.

  // Все розыгрыши призов от всех организаторов (публичная страница).
  allPrizes: [],
  allQuantityPages: 0,
  allTotalItems: 0,
  statusAll: null,
  errorAll: null,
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
      state.drawsByEvent = {};
    },
    resetEventPrizes: (state) => {
      state.eventPrizes = [];
      state.errorEvent = null;
      state.statusEvent = null;
    },
    resetDrawPrizes: (state) => {
      state.drawPrizes = [];
      state.errorDraw = null;
      state.statusDraw = null;
    },
    resetAllPrizes: (state) => {
      state.allPrizes = [];
      state.allQuantityPages = 0;
      state.allTotalItems = 0;
      state.errorAll = null;
      state.statusAll = null;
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

    // Розыгрыши призов по заезду.
    builder.addCase(fetchPrizesByEvent.pending, (state) => {
      state.errorEvent = null;
      state.statusEvent = 'loading';
    });
    builder.addCase(fetchPrizesByEvent.fulfilled, (state, action) => {
      state.eventPrizes = action.payload;
      state.statusEvent = 'resolved';
      state.errorEvent = null;
    });
    builder.addCase(fetchPrizesByEvent.rejected, (state, action) => {
      state.eventPrizes = [];
      state.statusEvent = 'rejected';
      state.errorEvent = action.payload;
    });

    // Розыгрыши призов для страницы розыгрыша.
    builder.addCase(fetchPrizesBySource.pending, (state) => {
      state.errorDraw = null;
      state.statusDraw = 'loading';
    });
    builder.addCase(fetchPrizesBySource.fulfilled, (state, action) => {
      state.drawPrizes = action.payload;
      state.statusDraw = 'resolved';
      state.errorDraw = null;
    });
    builder.addCase(fetchPrizesBySource.rejected, (state, action) => {
      state.drawPrizes = [];
      state.statusDraw = 'rejected';
      state.errorDraw = action.payload;
    });

    // Запуск розыгрыша: обновляем карточку победителями.
    builder.addCase(fetchPrizeStart.pending, (state) => {
      state.startError = null;
      state.startStatus = 'loading';
    });
    builder.addCase(fetchPrizeStart.fulfilled, (state, action) => {
      state.startStatus = 'resolved';
      state.startError = null;

      const { prizeId, drawnAt, winners } = action.payload;
      const index = state.drawPrizes.findIndex((prize) => prize._id === prizeId);

      if (index !== -1) {
        state.drawPrizes[index] = {
          ...state.drawPrizes[index],
          drawnAt,
          status: 'approval',
          winners: winners.map(({ place, zwiftId, name, sourceRank, profile }) => ({
            place,
            zwiftId,
            name,
            sourceRank,
            profile,
          })),
        };
      }
    });
    builder.addCase(fetchPrizeStart.rejected, (state, action) => {
      state.startStatus = 'rejected';
      state.startError = action.payload;
    });

    // Утверждение результатов розыгрыша: статус «на утверждении» → «завершён».
    builder.addCase(fetchPrizeApprove.pending, (state) => {
      state.approveError = null;
      state.approveStatus = 'loading';
    });
    builder.addCase(fetchPrizeApprove.fulfilled, (state, action) => {
      state.approveStatus = 'resolved';
      state.approveError = null;

      const approved = action.payload;
      const drawIndex = state.drawPrizes.findIndex((prize) => prize._id === approved._id);
      const listIndex = state.prizes.findIndex((prize) => prize._id === approved._id);

      if (drawIndex !== -1) {
        state.drawPrizes[drawIndex] = {
          ...state.drawPrizes[drawIndex],
          status: approved.status,
        };
      }

      if (listIndex !== -1) {
        state.prizes[listIndex] = approved;
      }
    });
    builder.addCase(fetchPrizeApprove.rejected, (state, action) => {
      state.approveStatus = 'rejected';
      state.approveError = action.payload;
    });

    // Розыгрыши по заезду для карточки расписания.
    builder.addCase(fetchPrizeDrawsByEvent.fulfilled, (state, action) => {
      const { eventId, draws } = action.payload;

      state.drawsByEvent[eventId] = draws.map(({ _id, prizeName, quantity }) => ({
        _id,
        prizeName,
        quantity,
      }));
    });
    builder.addCase(fetchPrizeDrawsByEvent.rejected, (state, action) => {
      const eventId = action.payload?.eventId;

      if (eventId) {
        state.drawsByEvent[eventId] = [];
      }
    });

    // Все розыгрыши призов от всех организаторов.
    builder.addCase(fetchPrizesAll.pending, (state) => {
      state.errorAll = null;
      state.statusAll = 'loading';
    });
    builder.addCase(fetchPrizesAll.fulfilled, (state, action) => {
      state.statusAll = 'resolved';
      state.allPrizes = action.payload.prizes;
      state.allQuantityPages = action.payload.quantityPages;
      state.allTotalItems = action.payload.totalItems;
    });
    builder.addCase(fetchPrizesAll.rejected, (state, action) => {
      state.allPrizes = [];
      state.allQuantityPages = 0;
      state.allTotalItems = 0;
      state.statusAll = 'rejected';
      state.errorAll = action.payload;
    });
  },
});

export const {
  resetPrizes,
  resetEventPrizes,
  resetDrawPrizes,
  resetAllPrizes,
} = prizesSlice.actions;

export default prizesSlice.reducer;
