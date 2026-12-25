import { configureStore } from '@reduxjs/toolkit';

import alertMessageSlice from '../features/alertMessageSlice';
import authSlice from '../features/authSlice';
import menuBurgerSlice from '../features/menuBurgerSlice';
import titleSlice from '../features/titleSlice';
import zwiftEventParamsSlice from '../features/api/zwift_event_params/zwiftEventParamsSlice';
import backgroundSlice from '../features/backgroundSlice';
import filterCategorySlice from '../features/filterCategorySlice';
import seriesFilterCategorySlice from '../features/seriesFilterCategorySlice';
import filterGenderSlice from '../features/filterGenderSlice';
import filterWattsSlice from '../features/filterWattsSlice';
import filterPowerSourceSlice from '../features/filterPowerSourceSlice';
import filterSeasonSlice from '../features/filterSeason';
import siteSettingsSlice from '../features/siteSettingsSlice';
import columnsCPSlice from '../features/columnsCPSlice';
import columnsRaceResultsSlice from '../features/columnsRaceResultsSlice';
import columnsSignedRidersSlice from '../features/columnsSignedRidersSlice';
import eventsSlice from '../features/api/eventsSlice';
import resultsUpdateSlice from '../features/api/resultsUpdateSlice';
import changeEventSlice from '../features/api/changeEventSlice';
import eventPreviewSlice from '../features/api/eventPreviewSlice';
import eventResultSlice from '../features/api/eventResultSlice';
import popupTableScheduleSlice from '../features/popupTableScheduleSlice';
import popupTableResultsListSlice from '../features/popupTableResultsListSlice';
import userProfileSlice from '../features/api/userProfileSlice';
import popupInputSlice from '../features/popupInputSlice';
import downloadResultsSlice from '../features/api/downloadResultsSlice';
import popupFormSlice from '../features/popupFormSlice';
import menuOrganizerSeriesSlice from '../features/menuOrganizerSeriesSlice';
// удаление информации о релизе из БД
import popupInfoDevDeleteSlice from '../features/api/popupInfoDevDeleteSlice';
// получение всех релизов из БД
import popupInfoDevGetSlice from '../features/api/popupInfoDevGetSlice';
import popupInfoDevPostSlice from '../features/api/popupInfoDevPostSlice';
import popupInfoDevPutSlice from '../features/api/popupInfoDevPutSlice';
import userPowerCurveSlice from '../features/api/userPowerCurveSlice';
import riderMetricsSlice from '../features/api/riderMetricsSlice';
import athleteSegmentsSlice from '../features/api/athleteSegmentsSlice';
import profileAwardsSlice from '../features/api/profileAwardsSlice';
import sortTableSlice from '../features/sortTableSlice';
import actualSeriesSlice from '../features/api/series-actual/actualSeriesSlice';
import eventPostSlice from '../features/api/event-add/eventPostSlice';
import filterIntervalsForLeaderSlice from '../features/filterIntervalsForLeaderSlice';
import eventCreateSlice from '../features/api/event-create/eventCreateSlice';
import eventsTemplateSlice from '../features/api/event-template/eventsTemplateSlice';
import segmentsSlice from '../features/api/segments/segmentsSlice';
import ridersSlice from '../features/api/riders/ridersSlice';
import userResultsSlice from '../features/api/userResultsSlice';
import audioSlice from '../features/audioSlice';
import popupFormContainerSlice from '../features/popupFormContainerSlice';
import assetsSlice from '../features/api/assets/assetsSlice';
import prizeSlice from '../features/api/prizes/prizeSlice';
import prizesSlice from '../features/api/prizes/prizesSlice';

import { statisticsReducers } from './statistics';
import { userReducers } from './user';
import { adminReducers } from './admin';
import { logsReducers } from './logs';
import { streamsReducers } from './streams';
import { organizerReducers } from './organizer';
import { organizersPublicReducers } from './organizers-public';
import { seriesOrganizerReducers, seriesPublicReducers } from './series';
import { teamReducers } from './team';
import { teamMemberReducers } from './team-member';
import { documentsReducers } from './documents';
import { pollReducers } from './poll';

export default configureStore({
  reducer: {
    alertMessage: alertMessageSlice,
    titlePage: titleSlice,
    checkAuth: authSlice,
    menuBurger: menuBurgerSlice,
    eventParams: zwiftEventParamsSlice,
    background: backgroundSlice,
    filterCategory: filterCategorySlice,
    seriesFilterCategory: seriesFilterCategorySlice,
    filterGender: filterGenderSlice,
    filterWatts: filterWattsSlice,
    filterPowerSource: filterPowerSourceSlice,
    filterSeason: filterSeasonSlice,
    siteSettings: siteSettingsSlice,
    columnsCP: columnsCPSlice,
    columnsRaceResults: columnsRaceResultsSlice,
    columnsSignedRiders: columnsSignedRidersSlice,
    fetchEventResult: eventResultSlice,
    fetchEvents: eventsSlice,
    fetchResults: resultsUpdateSlice,
    fetchChangeEvent: changeEventSlice,
    fetchEventPreview: eventPreviewSlice,
    popupTableSchedule: popupTableScheduleSlice,
    popupTableResultsList: popupTableResultsListSlice,
    fetchUserProfile: userProfileSlice,
    fetchUserResults: userResultsSlice,
    fetchUserPowerCurve: userPowerCurveSlice,
    riderMetrics: riderMetricsSlice,
    athleteSegments: athleteSegmentsSlice,
    profileAwards: profileAwardsSlice,
    getPopupInput: popupInputSlice,
    popupForm: popupFormSlice,
    downloadResults: downloadResultsSlice,
    popupInfoDevDelete: popupInfoDevDeleteSlice,
    popupInfoDevGet: popupInfoDevGetSlice,
    popupInfoDevPost: popupInfoDevPostSlice,
    popupInfoDevPut: popupInfoDevPutSlice,
    sortTable: sortTableSlice,
    fetchActualSeries: actualSeriesSlice,
    fetchEventPost: eventPostSlice,
    fetchEventCreate: eventCreateSlice,
    eventsTemplate: eventsTemplateSlice,
    segments: segmentsSlice,
    filterIntervalsForLeader: filterIntervalsForLeaderSlice,
    riders: ridersSlice,
    menuOrganizerSeries: menuOrganizerSeriesSlice,
    audio: audioSlice,
    popupFormContainer: popupFormContainerSlice,
    assets: assetsSlice,
    prize: prizeSlice,
    prizes: prizesSlice,
    ...statisticsReducers,
    ...userReducers,
    ...adminReducers,
    ...logsReducers,
    ...streamsReducers,
    ...organizerReducers,
    ...organizersPublicReducers,
    ...seriesOrganizerReducers,
    ...seriesPublicReducers,
    ...teamReducers,
    ...teamMemberReducers,
    ...documentsReducers,
    ...pollReducers,
  },
});
