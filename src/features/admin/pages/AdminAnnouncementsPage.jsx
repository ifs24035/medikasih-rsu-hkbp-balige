import { useState } from 'react';
import { FiAlertTriangle, FiEdit2, FiEye, FiEyeOff, FiInfo, FiPlus, FiTrash2, FiVolume2 } from 'react-icons/fi';
import { useDispatch, useSelector } from 'react-redux';
import EmptyState from '../../../components/EmptyState';
import { formatShortDate, parseISODate, startOfDay, toISODate } from '../../../helpers/dateHelper';
import { showConfirmDialog, showToast } from '../../../helpers/toolsHelper';
import useNow from '../../../hooks/useNow';
import { AdminPageHeader } from '../components/AdminUi';
import { asyncDeleteAnnouncement, asyncSaveAnnouncement, asyncToggleAnnouncement } from '../states/action';

const EMPTY = { title: '', message: '', level: 'info', until: '', active: true };

function AdminAnnouncementsPage() {
  const dispatch = useDispatch();
  const announcements = useSelector((state) => state.adminConfig.announcements);
  const [form, setForm] = useState(EMPTY);
  const now = useNow(60000);
  const todayISO = toISODate(startOfDay(now));
  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const result = dispatch(asyncSaveAnnouncement(form));
    showToast(result.message);
    setForm(EMPTY);
  };

  const handleDelete = async (a) => {
    const ok = await showConfirmDialog('Hapus pengumuman?', `"${a.title}" tidak akan tampil lagi di sisi pasien.`, 'Ya, hapus');
    if (!ok) return;
    dispatch(asyncDeleteAnnouncement(a.id));
    showToast('Pengumuman dihapus.');
  };

  const status = (a) => {
    if (!a.active) return { text: 'Nonaktif', cls: 'bg-slate-100 text-slate-500' };
    if (a.until && a.until < todayISO) return { text: 'Kedaluwarsa', cls: 'bg-slate-100 text-slate-500' };
    return { text: 'Tayang', cls: 'bg-emerald-50 text-emerald-700' };
  };

  return (
    <div className="animate-fade-in space-y-6">
      <AdminPageHeader title="Pengumuman" description="Informasi yang tampil di beranda dan notifikasi pasien, misalnya perubahan jam layanan atau hari libur." />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
        <section className="card p-5 sm:p-6 xl:col-span-5">
          <h2 className="text-base font-bold text-slate-900">{form.id ? 'Ubah pengumuman' : 'Buat pengumuman baru'}</h2>
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label htmlFor="ann-title" className="label-field">Judul</label>
              <input id="ann-title" value={form.title} onChange={update('title')} required maxLength={80} className="input-field" placeholder="Contoh: Poli tutup pada hari libur nasional" />
            </div>
            <div>
              <label htmlFor="ann-msg" className="label-field">Isi pengumuman</label>
              <textarea id="ann-msg" value={form.message} onChange={update('message')} required maxLength={240} rows={3} className="input-field" placeholder="Tulis informasi singkat dan jelas untuk pasien" />
              <p className="mt-1 text-right text-[11px] text-slate-400">{form.message.length}/240</p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <fieldset>
                <legend className="label-field">Tingkat</legend>
                <div className="flex gap-2">
                  {[
                    { id: 'info', label: 'Informasi' },
                    { id: 'penting', label: 'Penting' },
                  ].map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, level: l.id }))}
                      className={`flex-1 rounded-xl px-3 py-2.5 text-xs font-bold transition ${form.level === l.id ? (l.id === 'penting' ? 'bg-accent-500 text-white' : 'bg-brand-500 text-white') : 'border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </fieldset>
              <div>
                <label htmlFor="ann-until" className="label-field">Tayang sampai (opsional)</label>
                <input id="ann-until" type="date" min={todayISO} value={form.until} onChange={update('until')} className="input-field" />
              </div>
            </div>

            <div>
              <p className="label-field">Pratinjau di beranda pasien</p>
              <div className={`flex items-start gap-3 rounded-2xl border p-4 ${form.level === 'penting' ? 'border-accent-200 bg-accent-50' : 'border-brand-100 bg-brand-50'}`}>
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${form.level === 'penting' ? 'bg-accent-500 text-white' : 'bg-brand-500 text-white'}`}>
                  {form.level === 'penting' ? <FiAlertTriangle className="h-4 w-4" /> : <FiInfo className="h-4 w-4" />}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900">{form.title || 'Judul pengumuman'}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{form.message || 'Isi pengumuman akan tampil di sini.'}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              {form.id && <button type="button" onClick={() => setForm(EMPTY)} className="btn-secondary">Batal ubah</button>}
              <button type="submit" className="btn-brand"><FiPlus className="h-4 w-4" /> {form.id ? 'Simpan perubahan' : 'Terbitkan'}</button>
            </div>
          </form>
        </section>

        <section className="card overflow-hidden xl:col-span-7">
          <h2 className="border-b border-slate-100 px-5 py-4 text-base font-bold text-slate-900">Daftar pengumuman ({announcements.length})</h2>
          {announcements.length === 0 ? (
            <EmptyState icon={FiVolume2} title="Belum ada pengumuman" description="Pengumuman yang diterbitkan akan tampil di sini." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {announcements.map((a) => {
                const st = status(a);
                return (
                  <li key={a.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${a.level === 'penting' ? 'bg-accent-50 text-accent-500' : 'bg-brand-50 text-brand-500'}`}>
                      {a.level === 'penting' ? <FiAlertTriangle className="h-4 w-4" /> : <FiInfo className="h-4 w-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-slate-900">{a.title}</p>
                        <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${st.cls}`}>{st.text}</span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{a.message}</p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        Dibuat {formatShortDate(new Date(a.createdAt))}
                        {a.until ? ` · tayang s.d. ${formatShortDate(parseISODate(a.until))}` : ' · tanpa batas waktu'}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button type="button" onClick={() => dispatch(asyncToggleAnnouncement(a.id))} title={a.active ? 'Nonaktifkan' : 'Aktifkan'} aria-label={a.active ? 'Nonaktifkan' : 'Aktifkan'} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50">
                        {a.active ? <FiEyeOff className="h-4 w-4" /> : <FiEye className="h-4 w-4" />}
                      </button>
                      <button type="button" onClick={() => setForm({ ...a, until: a.until || '' })} title="Ubah" aria-label="Ubah" className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-brand-600 hover:bg-brand-50">
                        <FiEdit2 className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => handleDelete(a)} title="Hapus" aria-label="Hapus" className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-accent-500 hover:bg-accent-50">
                        <FiTrash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export default AdminAnnouncementsPage;
