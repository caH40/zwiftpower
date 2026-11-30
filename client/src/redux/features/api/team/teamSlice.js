import { createSlice } from '@reduxjs/toolkit';

import { setValueMax } from '../../../../utils/value-max';

import {
  fetchGetBannedRiders,
  fetchGetClosedTeams,
  fetchGetPendingRiders,
  fetchGetRiderResults,
  fetchGetTeam,
  fetchGetTeams,
  fetchGetTeamStatistics,
  fetchTeamParticipantRatingResults,
  fetchTeamsLeaderboard,
  fetchTopTeamsLeaderboard,
} from './fetchTeam';

const initialState = {
  teams: [],
  closedTeams: [],
  teamRiderResults: [],
  quantityPages: 1,
  pendingRiders: [],
  bannedRiders: [],
  teamsLeaderboard: [],
  topTeamsLeaderboard: [],
  statistics: null,
  team: null,
  message: null,
  status: null,
  error: null,
};

/**
 * Редукторы для работы с сущностью Команда.
 */
const teamSlice = createSlice({
  name: 'teams',
  initialState,
  reducers: {
    resetTeams: (state) => {
      state.teams = [];
    },
    resetClosedTeams: (state) => {
      state.closedTeams = [];
    },
    resetPendingRiders: (state) => {
      state.pendingRiders = [];
    },
    resetBannedRiders: (state) => {
      state.bannedRiders = [];
    },
    resetTeam: (state) => {
      state.team = null;
    },
    resetTeamMessage: (state) => {
      state.message = null;
    },
    resetTeamRiderResults: (state) => {
      state.teamRiderResults = [];
      state.quantityPages = 1;
    },
    resetStatistics: (state) => {
      state.statistics = null;
    },
    resetTeamsLeaderboard(state) {
      state.teamsLeaderboard = [];
    },
    resetTopTeamsLeaderboard(state) {
      state.topTeamsLeaderboard = [];
    },
  },

  extraReducers: (builder) => {
    // ============== получение всех команд =================
    builder.addCase(fetchGetTeams.pending, (state) => {
      state.error = null;
      state.status = 'loading';
    });

    builder.addCase(fetchGetTeams.fulfilled, (state, action) => {
      state.teams = action.payload.data;
      state.error = null;
      state.status = 'resolved';
    });

    builder.addCase(fetchGetTeams.rejected, (state, action) => {
      state.status = 'rejected';
      state.error = action.payload;
    });

    // ============== получение расформированных команд =================
    builder.addCase(fetchGetClosedTeams.pending, (state) => {
      state.error = null;
      state.status = 'loading';
    });

    builder.addCase(fetchGetClosedTeams.fulfilled, (state, action) => {
      state.closedTeams = action.payload.data;
      state.error = null;
      state.status = 'resolved';
    });

    builder.addCase(fetchGetClosedTeams.rejected, (state, action) => {
      state.status = 'rejected';
      state.error = action.payload;
    });
    // ============== получение команды =================
    builder.addCase(fetchGetTeam.pending, (state) => {
      state.error = null;
      state.status = 'loading';
    });

    builder.addCase(fetchGetTeam.fulfilled, (state, action) => {
      state.team = action.payload.data;
      state.error = null;
      state.status = 'resolved';
    });

    builder.addCase(fetchGetTeam.rejected, (state, action) => {
      state.status = 'rejected';
      state.error = action.payload;
    });
    // ============== пользователи, которые подали заявку на вступление в команду =================
    builder.addCase(fetchGetPendingRiders.pending, (state) => {
      state.error = null;
      state.status = 'loading';
    });

    builder.addCase(fetchGetPendingRiders.fulfilled, (state, action) => {
      state.pendingRiders = action.payload.data;
      state.error = null;
      state.status = 'resolved';
    });

    builder.addCase(fetchGetPendingRiders.rejected, (state, action) => {
      state.status = 'rejected';
      state.error = action.payload;
    });

    // ============== заблокированные пользователи =================
    builder.addCase(fetchGetBannedRiders.pending, (state) => {
      state.error = null;
      state.status = 'loading';
    });

    builder.addCase(fetchGetBannedRiders.fulfilled, (state, action) => {
      state.bannedRiders = action.payload.data;
      state.error = null;
      state.status = 'resolved';
    });

    builder.addCase(fetchGetBannedRiders.rejected, (state, action) => {
      state.status = 'rejected';
      state.error = action.payload;
    });

    // ============== результатов заездов райдеров =================
    builder.addCase(fetchGetRiderResults.pending, (state) => {
      state.error = null;
      state.status = 'loading';
    });

    builder.addCase(fetchGetRiderResults.fulfilled, (state, action) => {
      const { results, quantityPages } = action.payload.data;
      state.teamRiderResults = setValueMax(results);
      state.quantityPages = quantityPages;
      state.error = null;
      state.status = 'resolved';
    });

    builder.addCase(fetchGetRiderResults.rejected, (state, action) => {
      state.status = 'rejected';
      state.error = action.payload;
    });

    // ============== статистика и метрика по команде и её участникам =================
    builder.addCase(fetchGetTeamStatistics.pending, (state) => {
      state.error = null;
      state.status = 'loading';
    });

    builder.addCase(fetchGetTeamStatistics.fulfilled, (state, action) => {
      state.statistics = action.payload.data;
      state.error = null;
      state.status = 'resolved';
    });

    builder.addCase(fetchGetTeamStatistics.rejected, (state, action) => {
      state.status = 'rejected';
      state.error = action.payload;
    });

    // =========================== Рейтинг команд  ===========================
    builder.addCase(fetchTeamsLeaderboard.pending, (state) => {
      state.error = null;
      state.status = 'loading';
    });

    builder.addCase(fetchTeamsLeaderboard.fulfilled, (state, action) => {
      state.error = null;
      state.status = 'resolved';
      state.teamsLeaderboard = action.payload.data;
    });

    builder.addCase(fetchTeamsLeaderboard.rejected, (state, action) => {
      state.status = 'rejected';
      state.error = action.payload;
    });

    // ===========================   ===========================
    builder.addCase(fetchTeamParticipantRatingResults.pending, (state) => {
      state.error = null;
      state.status = 'loading';
    });

    builder.addCase(fetchTeamParticipantRatingResults.fulfilled, (state, action) => {
      state.error = null;
      state.status = 'resolved';
    });

    builder.addCase(fetchTeamParticipantRatingResults.rejected, (state, action) => {
      state.status = 'rejected';
      state.error = action.payload;
    });

    // =========================== top3 рейтинга команд  ===========================
    builder.addCase(fetchTopTeamsLeaderboard.pending, (state) => {
      state.error = null;
      state.status = 'loading';
    });

    builder.addCase(fetchTopTeamsLeaderboard.fulfilled, (state, action) => {
      state.topTeamsLeaderboard = action.payload.data;
      state.error = null;
      state.status = 'resolved';
    });

    builder.addCase(fetchTopTeamsLeaderboard.rejected, (state, action) => {
      state.status = 'rejected';
      state.error = action.payload;
    });
  },
});

export const {
  resetTeam,
  resetTeams,
  resetClosedTeams,
  resetPendingRiders,
  resetBannedRiders,
  resetTeamRiderResults,
  resetStatistics,
  resetTeamsLeaderboard,
  resetTopTeamsLeaderboard,
} = teamSlice.actions;

export default teamSlice.reducer;
