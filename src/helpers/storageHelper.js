// Pembungkus localStorage/sessionStorage yang aman (tidak melempar error)
const read = (storage, key, fallback) => {
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const write = (storage, key, value) => {
  try {
    if (value === null || value === undefined) storage.removeItem(key);
    else storage.setItem(key, JSON.stringify(value));
  } catch {
    // penyimpanan penuh / diblokir browser: abaikan
  }
};

export const STORAGE_KEYS = {
  accounts: 'medikasih_accounts',
  session: 'medikasih_session_user',
  tickets: 'medikasih_tickets',
  readNotifications: 'medikasih_read_notifications',
  adminConfig: 'medikasih_admin_config',
  adminSession: 'medikasih_admin_session',
};

export const getLocal = (key, fallback) => read(window.localStorage, key, fallback);
export const setLocal = (key, value) => write(window.localStorage, key, value);
export const getSession = (key, fallback) => read(window.sessionStorage, key, fallback);
export const setSession = (key, value) => write(window.sessionStorage, key, value);
