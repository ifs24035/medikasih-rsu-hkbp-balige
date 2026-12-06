import { configureStore } from '@reduxjs/toolkit';
import {
  accountsReducer,
  authUserReducer,
  isAuthLoginReducer,
} from './features/auth/states/reducer';
import { readNotificationsReducer, ticketsReducer } from './features/queue/states/reducer';

const store = configureStore({
  reducer: {
    // auth
    isAuthLogin: isAuthLoginReducer,
    authUser: authUserReducer,
    accounts: accountsReducer,
    // antrean & janji temu
    tickets: ticketsReducer,
    readNotifications: readNotificationsReducer,
  },
});

export default store;
