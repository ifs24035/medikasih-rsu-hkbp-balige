import PropTypes from 'prop-types';
import { useMemo, useState } from 'react';
import { FiAlertCircle, FiCalendar, FiClock, FiEdit2, FiSearch } from 'react-icons/fi';
import { useDispatch, useSelector } from 'react-redux';
import DoctorAvatar from '../../../components/DoctorAvatar';
import Modal from '../../../components/Modal';
import StatusBadge from '../../../components/StatusBadge';
import { POLIES } from '../../../data/hospitalData';
import { SESSION_STATUS_OPTIONS, sessionKey } from '../../../helpers/adminConfig';
import { addDays, DAY_SHORT, formatLongDate, MONTH_SHORT, parseISODate, startOfDay, toISODate } from '../../../helpers/dateHelper';
import { formatHours, getScheduleForDate } from '../../../helpers/scheduleHelper';
import { showToast } from '../../../helpers/toolsHelper';
import useNow from '../../../hooks/useNow';
import { AdminPageHeader, QuotaBar } from '../components/AdminUi';
import { asyncSaveSessionOverride } from '../states/action';
import useSessionsOnDate from '../useTodaySessions';

const DELAYS = [15, 30, 45, 60, 90];

function OverrideModal({ session, onClose }) {
  const dispatch = useDispatch();
  const config = useSelector((state) => state.adminConfig);
  const { entry, queue } = session;
  const current = config.overrides[sessionKey(entry.doctor.id, entry.date)] || {};
  const [status, setStatus] = useState(current.status || 'normal');
  const [delay, setDelay] = useState(current.delay || 30);
  const [quota, setQuota] = useState(current.quota || '');
  const [note, setNote] = useState(current.note || '');
  const affected = queue.stats.online;

  const handleSubmit = (e) => {
    e.preventDefault();
    const result = dispatch(
      asyncSaveSessionOverride({ doctorId: entry.doctor.id, doctorName: entry.doctor.name, date: entry.date, status, delay, quota, note }),
    );
    showToast(result.message);
    onClose();
  };

  return (
    <Modal title="Atur status sesi praktik" subtitle={`${entry.doctor.name} · ${formatLongDate(parseISODate(entry.date))}`} onClose={onClose} size="lg">
      <form onSubmit={handleSubmit} className="space-y-5">
        <fieldset>
          <legend className="label-field">Status sesi</legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {SESSION_STATUS_OPTIONS.map((opt) => (
              <label
                key={opt.id}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${status === opt.id ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-100' : 'border-slate-200 hover:bg-slate-50'}`}
              >
                <input type="radio" name="status" value={opt.id} checked={status === opt.id} onChange={() => setStatus(opt.id)} className="mt-0.5 accent-brand-500" />
                <span>
                  <span className="block text-sm font-bold text-slate-900">{opt.label}</span>
                  <span className="block text-xs text-slate-500">{opt.desc}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {status === 'late' && (
          <div>
            <p className="label-field">Perkiraan keterlambatan</p>
            <div className="flex flex-wrap gap-2">
              {DELAYS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDelay(d)}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition ${Number(delay) === d ? 'bg-slate-900 text-white' : 'border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                >
                  {d} menit
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="ov-quota" className="label-field">Kuota khusus sesi ini</label>
            <input id="ov-quota" type="number" min={5} max={60} value={quota} onChange={(e) => setQuota(e.target.value)} placeholder={`Default ${config.sessionQuota}`} className="input-field" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="ov-note" className="label-field">Pesan untuk pasien (opsional)</label>
            <input id="ov-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} placeholder="Contoh: Dokter mengikuti seminar, praktik ditiadakan" className="input-field" />
          </div>
        </div>

        {status === 'absent' && affected > 0 && (
          <p className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
            <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {affected} pasien sudah mendaftar online pada sesi ini. Mereka akan melihat pemberitahuan di portal dan diminta menjadwalkan ulang.
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="btn-secondary">Batal</button>
          <button type="submit" className="btn-brand">Simpan & terbitkan</button>
        </div>
      </form>
    </Modal>
  );
}

OverrideModal.propTypes = { session: PropTypes.object.isRequired, onClose: PropTypes.func.isRequired };

function AdminSchedulePage() {
  const now = useNow(30000);
  const today = startOfDay(now);
  const todayISO = toISODate(today);
  const config = useSelector((state) => state.adminConfig);
  const [dateISO, setDateISO] = useState(todayISO);
  const [poliId, setPoliId] = useState('all');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null);
  const date = parseISODate(dateISO);
  const sessions = useSessionsOnDate(date, now);

  const days = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const d = addDays(today, i);
        const iso = toISODate(d);
        const entries = getScheduleForDate(d);
        const changed = entries.filter((e) => config.overrides[sessionKey(e.doctor.id, iso)]).length;
        return { d, iso, count: entries.length, changed };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [todayISO, config.overrides],
  );

  const changes = Object.entries(config.overrides)
    .map(([key, value]) => ({ key, doctorId: key.split('|')[0], date: key.split('|')[1], ...value }))
    .filter((o) => o.date >= todayISO)
    .sort((a, b) => a.date.localeCompare(b.date));

  const filtered = sessions.filter(({ entry }) => {
    const q = query.trim().toLowerCase();
    return (poliId === 'all' || entry.poli.id === poliId) && (!q || entry.doctor.name.toLowerCase().includes(q) || entry.poli.name.toLowerCase().includes(q));
  });

  const editingSession = editing && sessions.find((s) => s.entry.key === editing);

  return (
    <div className="animate-fade-in space-y-6">
      <AdminPageHeader
        title="Jadwal & Status Dokter"
        description="Tandai dokter terlambat, berhalangan, atau tutup pendaftaran online. Atur kuota per sesi. Perubahan langsung tampil di jadwal, status klinik, dan tiket pasien."
      />

      <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {days.map(({ d, iso, count, changed }) => {
          const active = iso === dateISO;
          return (
            <button
              key={iso}
              type="button"
              onClick={() => setDateISO(iso)}
              className={`relative flex w-[72px] shrink-0 flex-col items-center rounded-xl border px-2 py-2.5 transition ${active ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
            >
              <span className="text-[10px] font-semibold uppercase">{iso === todayISO ? 'Hari ini' : DAY_SHORT[d.getDay()]}</span>
              <span className="text-lg leading-tight font-extrabold">{d.getDate()}</span>
              <span className={`text-[10px] ${active ? 'text-white/70' : 'text-slate-400'}`}>{count} sesi</span>
              {changed > 0 && <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-white">{changed}</span>}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
        <section className="card overflow-hidden xl:col-span-8">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">{formatLongDate(date)}</h2>
              <p className="text-xs text-slate-500">{sessions.length} sesi praktik terjadwal</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <select value={poliId} onChange={(e) => setPoliId(e.target.value)} className="input-field py-2 sm:w-44" aria-label="Filter poli">
                <option value="all">Semua poli</option>
                {POLIES.filter((p) => !p.onCall).map((p) => <option key={p.id} value={p.id}>Poli {p.name}</option>)}
              </select>
              <div className="relative sm:w-52">
                <FiSearch className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari dokter" className="input-field py-2 pl-10" aria-label="Cari dokter" />
              </div>
            </div>
          </div>
          {filtered.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">Tidak ada sesi praktik yang sesuai.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {filtered.map((s) => {
                const { entry, status, queue } = s;
                const ov = status.override;
                return (
                  <li key={entry.key} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <DoctorAvatar name={entry.doctor.name} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">{entry.doctor.name}</p>
                        <p className="truncate text-xs text-slate-500">
                          Poli {entry.poli.name} · <span className={status.slot.delay ? 'font-semibold text-amber-600' : ''}>{formatHours(status.slot)}</span>
                          {status.slot.delay ? <span className="text-slate-400"> (jadwal {formatHours(entry.slot)})</span> : null}
                        </p>
                        {ov?.note && <p className="mt-0.5 truncate text-[11px] text-slate-400">“{ov.note}”</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 sm:w-72">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <StatusBadge type={status.type} label={status.label} />
                        <QuotaBar filled={queue.quota.filled} quota={queue.quota.quota} />
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditing(entry.key)}
                        disabled={status.type === 'finished' && dateISO < todayISO}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-brand-300 hover:text-brand-600"
                      >
                        <FiEdit2 className="h-3.5 w-3.5" /> Ubah
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <aside className="space-y-6 xl:col-span-4">
          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <FiCalendar className="h-4 w-4 text-brand-500" /> Perubahan jadwal aktif
            </h2>
            {changes.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">Belum ada perubahan. Semua dokter praktik sesuai jadwal.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {changes.map((c) => {
                  const opt = SESSION_STATUS_OPTIONS.find((o) => o.id === c.status);
                  const doc = POLIES.flatMap((p) => p.doctors).find((d) => d.id === c.doctorId);
                  const d = parseISODate(c.date);
                  return (
                    <li key={c.key}>
                      <button type="button" onClick={() => setDateISO(c.date)} className="w-full rounded-xl border border-slate-200 p-3 text-left transition hover:bg-slate-50">
                        <p className="truncate text-xs font-bold text-slate-900">{doc?.name}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {DAY_SHORT[d.getDay()]}, {d.getDate()} {MONTH_SHORT[d.getMonth()]} · {opt?.label}
                          {c.status === 'late' ? ` ±${c.delay} mnt` : ''}
                          {c.quota ? ` · kuota ${c.quota}` : ''}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
          <section className="card space-y-3 p-5 text-xs text-slate-600">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <FiClock className="h-4 w-4 text-brand-500" /> Dampak ke sisi pasien
            </h2>
            <p><strong>Dokter terlambat:</strong> jam praktik di jadwal & tiket pasien bergeser, pendaftaran tetap dibuka.</p>
            <p><strong>Pendaftaran ditutup:</strong> sesi tetap tampil, tetapi tombol ambil antrean dinonaktifkan.</p>
            <p><strong>Dokter berhalangan:</strong> sesi tidak dapat dipesan dan pasien terdaftar mendapat notifikasi untuk menjadwalkan ulang.</p>
          </section>
        </aside>
      </div>

      {editingSession && <OverrideModal session={editingSession} onClose={() => setEditing(null)} />}
    </div>
  );
}

export default AdminSchedulePage;
