import { configureStore } from '@reduxjs/toolkit';
import {
  accountsReducer,
  authUserReducer,
  isAuthLoginReducer,
} from './features/auth/states/reducer';
import { readNotificationsReducer, ticketsReducer } from './features/queue/states/reducer';
import { adminConfigReducer, adminUserReducer } from './features/admin/states/reducer';

import { setAccountsActionCreator } from './features/auth/states/action';
import { loadTickets, setTicketsActionCreator } from './features/queue/states/action';
import { setAdminConfigActionCreator } from './features/admin/states/action';
import { loadAdminConfig } from './helpers/adminConfig';
import { getLocal, STORAGE_KEYS } from './helpers/storageHelper';

const store = configureStore({
  reducer: {
    // auth
    isAuthLogin: isAuthLoginReducer,
    authUser: authUserReducer,
    accounts: accountsReducer,
    // antrean & janji temu
    tickets: ticketsReducer,
    readNotifications: readNotificationsReducer,
    // panel admin
    adminUser: adminUserReducer,
    adminConfig: adminConfigReducer,
  },
});

// Sinkronisasi antar-tab: perubahan dari panel admin langsung terlihat di tab pasien
// (dan sebaliknya) tanpa perlu memuat ulang halaman.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEYS.tickets) store.dispatch(setTicketsActionCreator(loadTickets()));
    if (event.key === STORAGE_KEYS.accounts) {
      const accounts = getLocal(STORAGE_KEYS.accounts, []);
      if (Array.isArray(accounts) && accounts.length) store.dispatch(setAccountsActionCreator(accounts));
    }
    if (event.key === STORAGE_KEYS.adminConfig) store.dispatch(setAdminConfigActionCreator(loadAdminConfig()));
  });
}

export default store;
