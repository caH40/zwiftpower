import organizerModeratorSlice from '../features/api/organizer/organizerModeratorSlice';
import clubsModeratorSlice from '../features/api/organizer/clubsModeratorSlice';
import adminOrganizerSlice from '../features/api/organizer/adminOrganizerSlice';

export const organizerReducers = {
  organizerModerator: organizerModeratorSlice,
  clubsModerator: clubsModeratorSlice,
  adminOrganizer: adminOrganizerSlice,
};
