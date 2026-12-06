import { getLocal, getSession, setLocal, setSession, STORAGE_KEYS } from '../../../helpers/storageHelper';

export const ActionType = {
  SET_IS_AUTH_LOGIN: 'auth/SET_IS_AUTH_LOGIN',
  SET_AUTH_USER: 'auth/SET_AUTH_USER',
  SET_ACCOUNTS: 'auth/SET_ACCOUNTS',
};

// Akun pasien contoh untuk demo (sama seperti versi sebelumnya)
export const DEMO_ACCOUNT = {
  name: 'Nadia Situmorang',
  password: 'nadia123',
  rm: '00-14-248',
  nik: '1212015408990002',
  birthDate: '1999-08-14',
  gender: 'Perempuan',
  bloodType: 'O',
  phone: '0812-6000-1234',
  insurance: 'BPJS Kesehatan',
  address: 'Jl. Sisingamangaraja No. 42, Balige, Kab. Toba',
};

// ===== Action creators =====
export const setIsAuthLoginActionCreator = (status) => ({
  type: ActionType.SET_IS_AUTH_LOGIN,
  payload: { status },
});

export const setAuthUserActionCreator = (user) => ({
  type: ActionType.SET_AUTH_USER,
  payload: { user },
});

export const setAccountsActionCreator = (accounts) => ({
  type: ActionType.SET_ACCOUNTS,
  payload: { accounts },
});

// ===== Nilai awal dari penyimpanan browser =====
export const loadAccounts = () => {
  const stored = getLocal(STORAGE_KEYS.accounts, null);
  if (Array.isArray(stored) && stored.length) return stored;
  setLocal(STORAGE_KEYS.accounts, [DEMO_ACCOUNT]);
  return [DEMO_ACCOUNT];
};

export const loadSessionUser = () => getSession(STORAGE_KEYS.session, null);

const normalize = (text) => text.trim().replace(/\s+/g, ' ').toLowerCase();

const generateRM = (accounts) => {
  const next = 14248 + accounts.length * 37 + Math.floor(Math.random() * 30);
  const digits = String(next).padStart(6, '0');
  return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4, 7)}`;
};

// ===== Thunk (mengembalikan objek { success, message }) =====
export const asyncLogin = ({ name, password }) => (dispatch, getState) => {
  const { accounts } = getState();
  const user = accounts.find(
    (acc) => normalize(acc.name) === normalize(name) && acc.password === password,
  );
  if (!user) {
    return { success: false, message: 'Nama lengkap atau kata sandi tidak sesuai.' };
  }
  setSession(STORAGE_KEYS.session, user);
  dispatch(setAuthUserActionCreator(user));
  dispatch(setIsAuthLoginActionCreator(true));
  return { success: true, message: `Selamat datang kembali, ${user.name}.` };
};

export const asyncRegister = (data) => (dispatch, getState) => {
  const { accounts } = getState();
  if (accounts.some((acc) => normalize(acc.name) === normalize(data.name))) {
    return { success: false, message: 'Nama lengkap tersebut sudah terdaftar. Silakan masuk.' };
  }
  if (accounts.some((acc) => acc.nik === data.nik)) {
    return { success: false, message: 'NIK tersebut sudah terdaftar pada akun lain.' };
  }
  const user = { ...data, name: data.name.trim().replace(/\s+/g, ' '), rm: generateRM(accounts) };
  const nextAccounts = [...accounts, user];
  setLocal(STORAGE_KEYS.accounts, nextAccounts);
  setSession(STORAGE_KEYS.session, user);
  dispatch(setAccountsActionCreator(nextAccounts));
  dispatch(setAuthUserActionCreator(user));
  dispatch(setIsAuthLoginActionCreator(true));
  return { success: true, message: `Akun berhasil dibuat. No. RM Anda: ${user.rm}` };
};

export const asyncUpdateProfile = (data) => (dispatch, getState) => {
  const { accounts, authUser } = getState();
  if (!authUser) return { success: false, message: 'Sesi berakhir, silakan masuk kembali.' };
  const clash = accounts.some(
    (acc) => acc.rm !== authUser.rm && normalize(acc.name) === normalize(data.name),
  );
  if (clash) return { success: false, message: 'Nama tersebut sudah dipakai akun lain.' };
  const user = { ...authUser, ...data };
  const nextAccounts = accounts.map((acc) => (acc.rm === authUser.rm ? user : acc));
  setLocal(STORAGE_KEYS.accounts, nextAccounts);
  setSession(STORAGE_KEYS.session, user);
  dispatch(setAccountsActionCreator(nextAccounts));
  dispatch(setAuthUserActionCreator(user));
  return { success: true, message: 'Data akun berhasil diperbarui.' };
};

export const asyncLogout = () => (dispatch) => {
  setSession(STORAGE_KEYS.session, null);
  dispatch(setAuthUserActionCreator(null));
  dispatch(setIsAuthLoginActionCreator(false));
};
