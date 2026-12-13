import {
  getAdminConfig,
  loadAdminConfig,
  resetAdminConfig,
  saveAdminConfig,
  sessionKey,
} from '../../../helpers/adminConfig';
import { getSession, setLocal, setSession, STORAGE_KEYS } from '../../../helpers/storageHelper';
import { DEMO_ACCOUNT, setAccountsActionCreator } from '../../auth/states/action';
import { setTicketsActionCreator } from '../../queue/states/action';

export const ActionType = {
  SET_ADMIN_USER: 'admin/SET_ADMIN_USER',
  SET_ADMIN_CONFIG: 'admin/SET_ADMIN_CONFIG',
};

// Akun admin demo (front-end only). Pada sistem produksi, autentikasi admin
// wajib dilakukan di server dengan kata sandi terenkripsi.
export const ADMIN_ACCOUNTS = [
  {
    username: 'admin',
    password: 'admin123',
    name: 'Admin Pendaftaran',
    role: 'Administrator Sistem',
    unit: 'Bagian Pendaftaran & Rekam Medis',
  },
];
export const DEMO_ADMIN = ADMIN_ACCOUNTS[0];

export const setAdminUserActionCreator = (user) => ({
  type: ActionType.SET_ADMIN_USER,
  payload: { user },
});

export const setAdminConfigActionCreator = (config) => ({
  type: ActionType.SET_ADMIN_CONFIG,
  payload: { config },
});

export const loadAdminUser = () => getSession(STORAGE_KEYS.adminSession, null);
export { loadAdminConfig };

// Simpan konfigurasi + catat aktivitas admin
const commit = (dispatch, getState, mutate, activity) => {
  const current = getState().adminConfig || getAdminConfig();
  const next = mutate({ ...current });
  if (activity) {
    const admin = getState().adminUser;
    next.activity = [
      { id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text: activity, by: admin?.name || 'Admin', at: new Date().toISOString() },
      ...(current.activity || []),
    ].slice(0, 40);
  }
  const saved = saveAdminConfig(next);
  dispatch(setAdminConfigActionCreator(saved));
  return saved;
};

export const asyncAdminLogin = ({ username, password }) => (dispatch) => {
  const user = ADMIN_ACCOUNTS.find(
    (acc) => acc.username === username.trim().toLowerCase() && acc.password === password,
  );
  if (!user) return { success: false, message: 'Nama pengguna atau kata sandi admin tidak sesuai.' };
  const safeUser = { username: user.username, name: user.name, role: user.role, unit: user.unit };
  setSession(STORAGE_KEYS.adminSession, safeUser);
  dispatch(setAdminUserActionCreator(safeUser));
  return { success: true, message: `Selamat bertugas, ${user.name}.` };
};

export const asyncAdminLogout = () => (dispatch) => {
  setSession(STORAGE_KEYS.adminSession, null);
  dispatch(setAdminUserActionCreator(null));
};

// ===== Jadwal & status sesi dokter =====
export const asyncSaveSessionOverride =
  ({ doctorId, doctorName, date, status, delay, quota, note }) =>
  (dispatch, getState) => {
    const key = sessionKey(doctorId, date);
    const cleanQuota = Number(quota) || null;
    commit(
      dispatch,
      getState,
      (cfg) => {
        const overrides = { ...cfg.overrides };
        if (status === 'normal' && !cleanQuota && !note) delete overrides[key];
        else {
          overrides[key] = {
            status,
            delay: status === 'late' ? Math.max(5, Number(delay) || 15) : 0,
            quota: cleanQuota,
            note: note?.trim() || '',
            updatedAt: new Date().toISOString(),
          };
        }
        return { ...cfg, overrides };
      },
      `Mengubah status ${doctorName} (${date}) menjadi "${{ normal: 'Normal', late: 'Dokter terlambat', closed: 'Pendaftaran ditutup', absent: 'Dokter berhalangan' }[status]}"`,
    );
    return { success: true, message: 'Status jadwal berhasil disimpan dan langsung tampil di sisi pasien.' };
  };

// ===== Kendali antrean =====
export const asyncSetServing = ({ doctorId, date, number, label }) => (dispatch, getState) => {
  commit(
    dispatch,
    getState,
    (cfg) => ({
      ...cfg,
      queues: { ...cfg.queues, [sessionKey(doctorId, date)]: { serving: number, calledAt: new Date().toISOString() } },
    }),
    label ? `Memanggil antrean ${label}` : null,
  );
};

export const asyncResetQueue = ({ doctorId, date, label }) => (dispatch, getState) => {
  const key = sessionKey(doctorId, date);
  commit(
    dispatch,
    getState,
    (cfg) => {
      const queues = { ...cfg.queues };
      const marks = { ...cfg.marks };
      delete queues[key];
      delete marks[key];
      return { ...cfg, queues, marks };
    },
    `Mengatur ulang antrean ${label}`,
  );
  // Kembalikan tiket online yang sudah ditandai menjadi aktif kembali
  const { tickets } = getState();
  const next = tickets.map((t) =>
    t.doctorId === doctorId && t.date === date && ['served', 'noshow'].includes(t.status)
      ? { ...t, status: 'active', servedAt: undefined }
      : t,
  );
  setLocal(STORAGE_KEYS.tickets, next);
  dispatch(setTicketsActionCreator(next));
};

// Tandai entri antrean: 'served' (selesai), 'noshow' (tidak hadir), 'waiting' (kembalikan)
export const asyncMarkQueueEntry = ({ doctorId, date, entry, mark }) => (dispatch, getState) => {
  const label = { served: 'selesai dilayani', noshow: 'tidak hadir', waiting: 'menunggu kembali' }[mark];
  if (entry.ticketId) {
    const { tickets } = getState();
    const next = tickets.map((t) =>
      t.id === entry.ticketId
        ? { ...t, status: mark === 'waiting' ? 'active' : mark, servedAt: mark === 'waiting' ? undefined : new Date().toISOString() }
        : t,
    );
    setLocal(STORAGE_KEYS.tickets, next);
    dispatch(setTicketsActionCreator(next));
    commit(dispatch, getState, (cfg) => cfg, `Menandai ${entry.number} (${entry.name}) ${label}`);
    return;
  }
  const key = sessionKey(doctorId, date);
  commit(
    dispatch,
    getState,
    (cfg) => {
      const sessionMarks = { ...(cfg.marks[key] || {}) };
      if (mark === 'waiting') delete sessionMarks[entry.queueNo];
      else sessionMarks[entry.queueNo] = mark;
      return { ...cfg, marks: { ...cfg.marks, [key]: sessionMarks } };
    },
    `Menandai ${entry.number} (${entry.name}) ${label}`,
  );
};

// Saat petugas mulai memanggil di tengah sesi: pendaftar simulasi bernomor lebih kecil
// dianggap sudah dilayani agar urutan tetap bersambung dengan perkiraan sebelumnya.
export const asyncBulkMarkSimulated = ({ doctorId, date, numbers }) => (dispatch, getState) => {
  if (!numbers.length) return;
  const key = sessionKey(doctorId, date);
  commit(dispatch, getState, (cfg) => {
    const sessionMarks = { ...(cfg.marks[key] || {}) };
    numbers.forEach((n) => {
      sessionMarks[n] = 'served';
    });
    return { ...cfg, marks: { ...cfg.marks, [key]: sessionMarks } };
  });
};

// ===== Pengaturan umum =====
export const asyncSaveSettings = ({ sessionQuota, minutesPerPatient, voiceCall }) => (dispatch, getState) => {
  const quota = Math.min(60, Math.max(5, Number(sessionQuota) || 20));
  const minutes = Math.min(30, Math.max(5, Number(minutesPerPatient) || 10));
  commit(
    dispatch,
    getState,
    (cfg) => ({ ...cfg, sessionQuota: quota, minutesPerPatient: minutes, voiceCall: Boolean(voiceCall) }),
    `Memperbarui pengaturan: kuota ${quota} pasien/sesi, ${minutes} menit/pasien`,
  );
  return { success: true, message: 'Pengaturan layanan berhasil disimpan.' };
};

// ===== Pengumuman =====
export const asyncSaveAnnouncement = (data) => (dispatch, getState) => {
  const isNew = !data.id;
  const item = {
    ...data,
    id: data.id || `ann-${Date.now()}`,
    title: data.title.trim(),
    message: data.message.trim(),
    createdAt: data.createdAt || new Date().toISOString(),
  };
  commit(
    dispatch,
    getState,
    (cfg) => ({
      ...cfg,
      announcements: isNew
        ? [item, ...cfg.announcements]
        : cfg.announcements.map((a) => (a.id === item.id ? item : a)),
    }),
    `${isNew ? 'Menerbitkan' : 'Memperbarui'} pengumuman "${item.title}"`,
  );
  return { success: true, message: isNew ? 'Pengumuman diterbitkan ke pasien.' : 'Pengumuman diperbarui.' };
};

export const asyncToggleAnnouncement = (id) => (dispatch, getState) => {
  const target = getState().adminConfig.announcements.find((a) => a.id === id);
  commit(
    dispatch,
    getState,
    (cfg) => ({ ...cfg, announcements: cfg.announcements.map((a) => (a.id === id ? { ...a, active: !a.active } : a)) }),
    `${target?.active ? 'Menonaktifkan' : 'Mengaktifkan'} pengumuman "${target?.title}"`,
  );
};

export const asyncDeleteAnnouncement = (id) => (dispatch, getState) => {
  const target = getState().adminConfig.announcements.find((a) => a.id === id);
  commit(
    dispatch,
    getState,
    (cfg) => ({ ...cfg, announcements: cfg.announcements.filter((a) => a.id !== id) }),
    `Menghapus pengumuman "${target?.title}"`,
  );
};

// ===== Reset data demo =====
export const asyncResetDemoData = () => (dispatch) => {
  const config = resetAdminConfig();
  dispatch(setAdminConfigActionCreator(config));
  setLocal(STORAGE_KEYS.tickets, []);
  dispatch(setTicketsActionCreator([]));
  setLocal(STORAGE_KEYS.accounts, [DEMO_ACCOUNT]);
  dispatch(setAccountsActionCreator([DEMO_ACCOUNT]));
  return { success: true, message: 'Data demo dikembalikan ke kondisi awal.' };
};
