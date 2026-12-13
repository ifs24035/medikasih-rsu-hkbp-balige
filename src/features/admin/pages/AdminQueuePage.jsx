import PropTypes from 'prop-types';
import { useMemo, useState } from 'react';
import {
  FiCheck,
  FiChevronRight,
  FiPlus,
  FiRefreshCw,
  FiRotateCcw,
  FiSearch,
  FiSkipForward,
  FiUserX,
  FiVolume2,
  FiXCircle,
} from 'react-icons/fi';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import EmptyState from '../../../components/EmptyState';
import Modal from '../../../components/Modal';
import StatusBadge from '../../../components/StatusBadge';
import { addDays, DAY_SHORT, formatLongDate, parseISODate, startOfDay, toISODate } from '../../../helpers/dateHelper';
import { ENTRY_STATUS } from '../../../helpers/queueBuilder';
import { formatHours, formatQueueNumber } from '../../../helpers/scheduleHelper';
import { showConfirmDialog, showErrorDialog, showToast } from '../../../helpers/toolsHelper';
import useNow from '../../../hooks/useNow';
import { asyncAdminCancelTicket, asyncAdminCreateTicket } from '../../queue/states/action';
import { AdminPageHeader, QuotaBar, SimBadge } from '../components/AdminUi';
import { asyncBulkMarkSimulated, asyncMarkQueueEntry, asyncResetQueue, asyncSetServing } from '../states/action';
import useSessionsOnDate from '../useTodaySessions';

const FILTERS = [
  { id: 'all', label: 'Semua' },
  { id: 'waiting', label: 'Menunggu' },
  { id: 'served', label: 'Selesai' },
  { id: 'noshow', label: 'Tidak hadir' },
  { id: 'cancelled', label: 'Dibatalkan' },
];

const PAYMENTS = ['BPJS Kesehatan', 'Umum / Mandiri', 'Asuransi Swasta'];

// Panggilan suara (Web Speech API) — berjalan jika browser mendukung
const announce = (entry, poliName) => {
  try {
    if (!('speechSynthesis' in window)) return;
    const [prefix, num] = entry.number.split('-');
    const text = `Nomor antrean ${prefix}, ${Number(num)}. Atas nama ${entry.name}. Silakan menuju Poli ${poliName}.`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'id-ID';
    utter.rate = 0.95;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  } catch {
    // abaikan jika browser memblokir suara
  }
};

function WalkInModal({ session, onClose }) {
  const dispatch = useDispatch();
  const accounts = useSelector((state) => state.accounts);
  const [form, setForm] = useState({ name: '', rm: '', payment: PAYMENTS[0], complaint: '' });
  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleNameChange = (e) => {
    const name = e.target.value;
    const match = accounts.find((a) => a.name.toLowerCase() === name.trim().toLowerCase());
    setForm((f) => ({ ...f, name, rm: match ? match.rm : f.rm, payment: match?.insurance && PAYMENTS.includes(match.insurance) ? match.insurance : f.payment }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const owner = accounts.find((a) => a.rm === form.rm.trim());
    const result = dispatch(
      asyncAdminCreateTicket({
        doctorId: session.entry.doctor.id,
        date: session.entry.date,
        patientName: form.name,
        rm: form.rm,
        payment: form.payment,
        complaint: form.complaint,
        ownerRm: owner?.rm,
      }),
    );
    if (!result.success) {
      showErrorDialog(result.message);
      return;
    }
    showToast(result.message);
    onClose();
  };

  return (
    <Modal title="Daftarkan pasien loket" subtitle={`${session.entry.doctor.name} · Poli ${session.entry.poli.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="walk-name" className="label-field">Nama pasien</label>
          <input id="walk-name" list="walk-accounts" value={form.name} onChange={handleNameChange} required className="input-field" placeholder="Ketik nama pasien" />
          <datalist id="walk-accounts">
            {accounts.map((a) => (
              <option key={a.rm} value={a.name}>{a.rm}</option>
            ))}
          </datalist>
          <p className="mt-1 text-[11px] text-slate-400">Jika pasien sudah punya akun, No. RM terisi otomatis dan tiket muncul di portal pasien.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="walk-rm" className="label-field">No. rekam medis</label>
            <input id="walk-rm" value={form.rm} onChange={update('rm')} className="input-field" placeholder="Kosongkan jika pasien baru" />
          </div>
          <div>
            <label htmlFor="walk-pay" className="label-field">Penjamin</label>
            <select id="walk-pay" value={form.payment} onChange={update('payment')} className="input-field">
              {PAYMENTS.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="walk-complaint" className="label-field">Keluhan (opsional)</label>
          <textarea id="walk-complaint" value={form.complaint} onChange={update('complaint')} rows={2} className="input-field" />
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="btn-secondary">Batal</button>
          <button type="submit" className="btn-brand"><FiPlus className="h-4 w-4" /> Daftarkan ke antrean</button>
        </div>
      </form>
    </Modal>
  );
}

WalkInModal.propTypes = { session: PropTypes.object.isRequired, onClose: PropTypes.func.isRequired };

function AdminQueuePage() {
  const dispatch = useDispatch();
  const now = useNow(15000);
  const today = startOfDay(now);
  const todayISO = toISODate(today);
  const voiceCall = useSelector((state) => state.adminConfig.voiceCall);
  const [searchParams, setSearchParams] = useSearchParams();
  const dateISO = searchParams.get('tanggal') || todayISO;
  const date = parseISODate(dateISO) || today;
  const sessions = useSessionsOnDate(date, now);
  const doctorParam = searchParams.get('dokter');
  const session = sessions.find((s) => s.entry.doctor.id === doctorParam) || sessions.find((s) => s.status.type === 'ongoing') || sessions[0] || null;
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [walkInOpen, setWalkInOpen] = useState(false);

  const isToday = dateISO === todayISO;
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(today, i)), [todayISO]); // eslint-disable-line react-hooks/exhaustive-deps

  const select = (params) => setSearchParams({ tanggal: dateISO, ...(session ? { dokter: session.entry.doctor.id } : {}), ...params }, { replace: true });

  if (!session) {
    return (
      <div className="animate-fade-in space-y-6">
        <AdminPageHeader title="Kelola Antrean" description="Panggil pasien dan perbarui status antrean setiap sesi praktik." />
        <DayPicker days={days} dateISO={dateISO} todayISO={todayISO} onPick={(iso) => setSearchParams({ tanggal: iso }, { replace: true })} />
        <div className="card">
          <EmptyState icon={FiSkipForward} title="Tidak ada sesi praktik" description="Tidak ada jadwal poliklinik pada tanggal ini. Pilih tanggal lain." />
        </div>
      </div>
    );
  }

  const { entry, status, queue } = session;
  const doctorId = entry.doctor.id;
  const prefix = entry.poli.prefix;
  const current = queue.entries.find((e) => e.status === 'called') || null;
  const servingNo = queue.control?.serving || null;
  const waitingList = queue.entries.filter((e) => e.status === 'waiting');
  // Urutan berikutnya: nomor setelah yang dipanggil, lalu nomor terlewat yang masih menunggu
  const orderFrom = (after, list) => [...list.filter((e) => e.queueNo > after), ...list.filter((e) => e.queueNo <= after)];
  const pointer = servingNo || (queue.autoServing ? queue.autoServing - 1 : 0);
  const nextUp = orderFrom(pointer, waitingList)[0] || null;
  const upcoming = orderFrom(pointer, waitingList.filter((e) => e.key !== current?.key)).slice(0, 3);
  const canOperate = isToday && status.type !== 'absent';
  const label = `${entry.doctor.name} (${dateISO})`;

  const callEntry = (target) => {
    dispatch(asyncSetServing({ doctorId, date: dateISO, number: target.queueNo, label: `${target.number} · ${target.name}` }));
    if (voiceCall) announce(target, entry.poli.name);
  };

  const handleNext = (markCurrentAs = 'served') => {
    if (current) dispatch(asyncMarkQueueEntry({ doctorId, date: dateISO, entry: current, mark: markCurrentAs }));
    if (!servingNo && queue.autoServing) {
      // Mengambil alih dari perkiraan otomatis: simpan status "selesai" pendaftar simulasi sebelumnya
      const done = queue.entries.filter((e) => e.simulated && e.status === 'served' && e.queueNo < queue.autoServing).map((e) => e.queueNo);
      dispatch(asyncBulkMarkSimulated({ doctorId, date: dateISO, numbers: done }));
    }
    const remaining = waitingList.filter((e) => e.key !== current?.key);
    const target = orderFrom(current?.queueNo || pointer, remaining)[0];
    if (!target) {
      showToast('Semua pasien pada sesi ini sudah dipanggil.', 'info');
      return;
    }
    callEntry(target);
  };

  const mark = (e, value) => dispatch(asyncMarkQueueEntry({ doctorId, date: dateISO, entry: e, mark: value }));

  const handleCancel = async (e) => {
    const ok = await showConfirmDialog('Batalkan janji pasien?', `${e.number} atas nama ${e.name} akan dibatalkan dan pasien melihat status ini di portalnya.`, 'Ya, batalkan');
    if (!ok) return;
    dispatch(asyncAdminCancelTicket(e.ticketId, 'Dibatalkan oleh petugas pendaftaran'));
    showToast('Janji temu dibatalkan.');
  };

  const handleReset = async () => {
    const ok = await showConfirmDialog('Atur ulang antrean sesi ini?', 'Nomor yang dipanggil dan seluruh tanda selesai/tidak hadir akan dihapus.', 'Ya, atur ulang');
    if (!ok) return;
    dispatch(asyncResetQueue({ doctorId, date: dateISO, label }));
    showToast('Antrean sesi diatur ulang.');
  };

  const list = (filter === 'cancelled' ? queue.cancelled : queue.entries).filter((e) => {
    const q = query.trim().toLowerCase();
    const matchQ = !q || e.name.toLowerCase().includes(q) || e.number.toLowerCase().includes(q) || String(e.rm).toLowerCase().includes(q);
    const matchF = filter === 'all' || filter === 'cancelled' || (filter === 'waiting' ? ['waiting', 'called'].includes(e.status) : e.status === filter);
    return matchQ && matchF;
  });

  return (
    <div className="animate-fade-in space-y-6">
      <AdminPageHeader title="Kelola Antrean" description="Panggil pasien, tandai selesai atau tidak hadir. Perubahan langsung terlihat di layar antrean pasien.">
        <button type="button" onClick={() => setWalkInOpen(true)} disabled={status.type === 'absent' || status.type === 'finished'} className="btn-brand">
          <FiPlus className="h-4 w-4" /> Pasien loket
        </button>
      </AdminPageHeader>

      <DayPicker days={days} dateISO={dateISO} todayISO={todayISO} onPick={(iso) => setSearchParams({ tanggal: iso }, { replace: true })} />

      {/* Pilihan sesi dokter */}
      <div className="scrollbar-none -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {sessions.map((s) => {
          const active = s.entry.doctor.id === doctorId;
          return (
            <button
              key={s.entry.key}
              type="button"
              onClick={() => select({ dokter: s.entry.doctor.id })}
              className={`w-60 shrink-0 rounded-2xl border p-3.5 text-left transition ${active ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-100' : 'border-slate-200 bg-white hover:border-brand-200'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-bold text-brand-600">Poli {s.entry.poli.name}</span>
                <StatusBadge type={s.status.type} label={s.status.label} />
              </div>
              <p className="mt-1.5 truncate text-sm font-bold text-slate-900">{s.entry.doctor.name}</p>
              <p className="text-[11px] text-slate-500">{formatHours(s.status.slot)} · {s.queue.stats.waiting + s.queue.stats.called} menunggu</p>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Panel pemanggilan */}
        <section className="space-y-4 lg:sticky lg:top-24 lg:col-span-5">
          <div className="rounded-2xl bg-brand-800 p-5 text-white shadow-sm sm:p-6">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-white/75">
              <span>SEDANG DIPANGGIL</span>
              <span className="rounded-full bg-white/15 px-3 py-1 text-white">Poli {entry.poli.name}</span>
            </div>
            <p className="mt-3 text-6xl font-extrabold tracking-tight">
              {servingNo ? formatQueueNumber(prefix, servingNo) : '—'}
            </p>
            <p className="mt-1 truncate text-sm text-white/85">
              {current
                ? `${current.name} · ${current.payment}`
                : servingNo
                  ? 'Pasien sudah ditandai'
                  : !canOperate
                    ? isToday ? 'Dokter berhalangan hari ini' : 'Antrean dapat dipanggil pada hari praktik'
                    : queue.autoServing
                      ? `Perkiraan otomatis: ${formatQueueNumber(prefix, queue.autoServing)} sedang dilayani`
                      : 'Belum ada nomor yang dipanggil'}
            </p>

            <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => handleNext('served')}
                disabled={!canOperate || (!current && !nextUp)}
                className="col-span-1 inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-extrabold text-brand-800 transition hover:bg-brand-50 disabled:opacity-40 sm:col-span-2"
              >
                <FiChevronRight className="h-4 w-4" />
                {current ? 'Selesai & panggil berikutnya' : servingNo ? 'Panggil berikutnya' : 'Mulai panggil antrean'}
              </button>
              <button
                type="button"
                onClick={() => current && callEntry(current)}
                disabled={!canOperate || !current}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/20 disabled:opacity-40"
              >
                <FiVolume2 className="h-4 w-4" /> Panggil ulang
              </button>
              <button
                type="button"
                onClick={() => handleNext('noshow')}
                disabled={!canOperate || !current}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/20 disabled:opacity-40"
              >
                <FiUserX className="h-4 w-4" /> Tidak hadir, lewati
              </button>
            </div>

            <div className="mt-5 border-t border-white/15 pt-4">
              <p className="text-[11px] font-semibold text-white/60">BERIKUTNYA</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {upcoming.length ? (
                  upcoming.map((e) => (
                    <span key={e.key} className="rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-bold">
                      {e.number}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-white/60">Tidak ada antrean berikutnya</span>
                )}
              </div>
            </div>
          </div>

          <div className="card grid grid-cols-4 divide-x divide-slate-100 p-4 text-center">
            {[
              ['Menunggu', queue.stats.waiting + queue.stats.called, 'text-amber-600'],
              ['Selesai', queue.stats.served, 'text-emerald-600'],
              ['Tidak hadir', queue.stats.noshow, 'text-orange-600'],
              ['Total', queue.stats.total, 'text-slate-900'],
            ].map(([l, v, c]) => (
              <div key={l} className="px-1">
                <p className={`text-xl font-extrabold ${c}`}>{v}</p>
                <p className="text-[10px] font-semibold text-slate-400 sm:text-[11px]">{l}</p>
              </div>
            ))}
          </div>

          <div className="card space-y-3 p-4 text-xs text-slate-600">
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold">Kuota sesi</span>
              <div className="w-40"><QuotaBar filled={queue.quota.filled} quota={queue.quota.quota} /></div>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold">Status sesi</span>
              <StatusBadge type={status.type} label={status.label} />
            </div>
            <p className="text-slate-400">{formatLongDate(date)} · {formatHours(status.slot)} WIB</p>
            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
              <button type="button" onClick={handleReset} disabled={!queue.control && !queue.stats.served && !queue.stats.noshow} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-bold text-slate-500 hover:bg-slate-100 disabled:opacity-40">
                <FiRefreshCw className="h-3.5 w-3.5" /> Atur ulang antrean
              </button>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-slate-400">
                <FiVolume2 className="h-3.5 w-3.5" /> Suara panggilan {voiceCall ? 'aktif' : 'nonaktif'}
              </span>
            </div>
          </div>
        </section>

        {/* Daftar antrean */}
        <section className="card overflow-hidden lg:col-span-7">
          <div className="space-y-3 border-b border-slate-100 p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-base font-bold text-slate-900">Daftar antrean</h2>
              <div className="relative sm:w-64">
                <FiSearch className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama, nomor, No. RM" className="input-field py-2 pl-10" aria-label="Cari antrean" />
              </div>
            </div>
            <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${filter === f.id ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
                >
                  {f.label}
                  {f.id === 'cancelled' && queue.cancelled.length > 0 && ` (${queue.cancelled.length})`}
                </button>
              ))}
            </div>
          </div>

          {list.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">Tidak ada antrean pada filter ini.</p>
          ) : (
            <ul className="max-h-[640px] divide-y divide-slate-100 overflow-y-auto">
              {list.map((e) => (
                <li key={e.key} className={`flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:px-5 ${e.status === 'called' ? 'bg-emerald-50/60' : ''}`}>
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className={`flex h-11 w-14 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${e.status === 'called' ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-700'}`}>
                      {e.number}
                    </span>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-slate-900">
                        <span className="truncate">{e.name}</span>
                        {e.simulated && <SimBadge />}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        RM {e.rm} · {e.payment} · {e.channel}
                      </p>
                      {e.complaint && <p className="truncate text-[11px] text-slate-400">Keluhan: {e.complaint}</p>}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 sm:justify-end">
                    <StatusBadge type={ENTRY_STATUS[e.status].type} label={ENTRY_STATUS[e.status].label} />
                    {e.status !== 'cancelled' && canOperate && (
                      <div className="flex items-center gap-1">
                        {['waiting'].includes(e.status) && (
                          <IconBtn title="Panggil" onClick={() => callEntry(e)} icon={FiVolume2} tone="brand" />
                        )}
                        {['waiting', 'called'].includes(e.status) && (
                          <>
                            <IconBtn title="Tandai selesai" onClick={() => mark(e, 'served')} icon={FiCheck} tone="green" />
                            <IconBtn title="Tandai tidak hadir" onClick={() => mark(e, 'noshow')} icon={FiUserX} tone="orange" />
                          </>
                        )}
                        {['served', 'noshow'].includes(e.status) && (
                          <IconBtn title="Kembalikan ke menunggu" onClick={() => mark(e, 'waiting')} icon={FiRotateCcw} tone="slate" />
                        )}
                        {e.ticketId && ['waiting', 'called'].includes(e.status) && (
                          <IconBtn title="Batalkan janji" onClick={() => handleCancel(e)} icon={FiXCircle} tone="red" />
                        )}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="border-t border-slate-100 px-5 py-3 text-[11px] text-slate-400">
            Label <strong>simulasi</strong> mewakili pasien yang mendaftar lewat loket atau perangkat lain. Tiket tanpa label berasal dari antrean online/loket pada sistem ini.
          </p>
        </section>
      </div>

      {walkInOpen && <WalkInModal session={session} onClose={() => setWalkInOpen(false)} />}
    </div>
  );
}

const BTN_TONES = {
  brand: 'text-brand-600 hover:bg-brand-50',
  green: 'text-emerald-600 hover:bg-emerald-50',
  orange: 'text-orange-600 hover:bg-orange-50',
  red: 'text-accent-500 hover:bg-accent-50',
  slate: 'text-slate-500 hover:bg-slate-100',
};

function IconBtn({ title, onClick, icon: Icon, tone }) {
  return (
    <button type="button" title={title} aria-label={title} onClick={onClick} className={`flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white transition ${BTN_TONES[tone]}`}>
      <Icon className="h-4 w-4" />
    </button>
  );
}

IconBtn.propTypes = {
  title: PropTypes.string.isRequired,
  onClick: PropTypes.func.isRequired,
  icon: PropTypes.elementType.isRequired,
  tone: PropTypes.oneOf(Object.keys(BTN_TONES)).isRequired,
};

function DayPicker({ days, dateISO, todayISO, onPick }) {
  return (
    <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      {days.map((d) => {
        const iso = toISODate(d);
        const active = iso === dateISO;
        return (
          <button
            key={iso}
            type="button"
            onClick={() => onPick(iso)}
            className={`flex w-16 shrink-0 flex-col items-center rounded-xl border py-2 transition ${active ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
          >
            <span className="text-[10px] font-semibold uppercase">{iso === todayISO ? 'Hari ini' : DAY_SHORT[d.getDay()]}</span>
            <span className="text-lg font-extrabold">{d.getDate()}</span>
          </button>
        );
      })}
    </div>
  );
}

DayPicker.propTypes = {
  days: PropTypes.arrayOf(PropTypes.instanceOf(Date)).isRequired,
  dateISO: PropTypes.string.isRequired,
  todayISO: PropTypes.string.isRequired,
  onPick: PropTypes.func.isRequired,
};

export default AdminQueuePage;
