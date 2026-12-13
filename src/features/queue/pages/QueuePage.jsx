import { useMemo, useState } from 'react';
import { FiAlertTriangle, FiCalendar, FiClipboard, FiClock, FiPlus, FiRadio, FiXCircle } from 'react-icons/fi';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import EmptyState from '../../../components/EmptyState';
import PageHeader from '../../../components/PageHeader';
import StatusBadge from '../../../components/StatusBadge';
import { getPoliById } from '../../../data/hospitalData';
import {
  formatClock,
  formatLongDate,
  formatShortDate,
  parseISODate,
  relativeDayLabel,
  startOfDay,
} from '../../../helpers/dateHelper';
import { getOverride } from '../../../helpers/adminConfig';
import { formatHours, formatQueueNumber, getEffectiveSlot, getQueueProgress } from '../../../helpers/scheduleHelper';
import { firstName, showConfirmDialog, showToast } from '../../../helpers/toolsHelper';
import useMyTickets from '../../../hooks/useMyTickets';
import useNow from '../../../hooks/useNow';
import TicketModal from '../components/TicketModal';
import { asyncCancelTicket } from '../states/action';
import { getPastTickets, getUpcomingTickets } from '../states/selectors';

const PHASE_TEXT = {
  scheduled: 'Antrean dibuka pada hari kunjungan',
  waiting: 'Praktik belum dimulai',
  ongoing: 'Antrean sedang berjalan',
  called: 'Giliran Anda! Segera menuju ruang periksa',
  passed: 'Nomor Anda sudah terlewati, hubungi petugas loket',
  done: 'Sesi praktik telah selesai',
  cancelled: 'Janji temu dibatalkan',
  absent: 'Dokter berhalangan hadir. Silakan jadwalkan ulang kunjungan Anda',
};

function QueuePage() {
  const dispatch = useDispatch();
  const now = useNow(15000);
  const authUser = useSelector((state) => state.authUser);
  const myTickets = useMyTickets();
  const [selectedId, setSelectedId] = useState(null);
  const [modalTicket, setModalTicket] = useState(null);

  const upcoming = useMemo(() => getUpcomingTickets(myTickets, now), [myTickets, now]);
  const history = useMemo(() => getPastTickets(myTickets, now), [myTickets, now]);
  const active = upcoming.find((t) => t.id === selectedId) || upcoming[0] || null;
  const progress = active ? getQueueProgress(active, now) : null;
  const activeDate = active ? parseISODate(active.date) : null;
  const prefix = active ? getPoliById(active.poliId)?.prefix : '';
  const override = active ? getOverride(active.doctorId, active.date) : null;
  const effectiveSlot = active ? getEffectiveSlot({ start: active.start, end: active.end }, override) : null;
  const showOwnNumber = progress && ['scheduled', 'absent'].includes(progress.phase);

  const handleCancel = async (ticket) => {
    const ok = await showConfirmDialog(
      'Batalkan janji temu?',
      `Nomor ${ticket.number} untuk ${ticket.doctorName} akan dibatalkan dan kuota dikembalikan.`,
      'Ya, batalkan',
    );
    if (!ok) return;
    dispatch(asyncCancelTicket(ticket.id));
    showToast('Janji temu telah dibatalkan.');
  };

  const steps = [
    { label: 'Masuk akun pasien', sub: `Terverifikasi (${firstName(authUser.name)})`, done: true },
    { label: 'Konfirmasi kunjungan', sub: active ? 'Selesai' : 'Menunggu pendaftaran', done: Boolean(active) },
    { label: 'Pantau & unduh tiket', sub: active ? 'Sedang berlangsung' : 'Belum aktif', done: Boolean(active) },
  ];

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        title="Antrean Online"
        description="Pantau antrean dan kelola seluruh janji temu Anda dengan lebih tenang."
        crumbs={[{ label: 'Antrean Online' }]}
      >
        <Link to="/janji-temu" className="btn-primary w-full md:w-auto">
          <FiPlus className="h-4 w-4" /> Buat janji temu baru
        </Link>
      </PageHeader>

      <ol className="card grid grid-cols-1 gap-4 p-4 sm:grid-cols-3 sm:px-6">
        {steps.map((step, i) => (
          <li key={step.label} className="flex items-center gap-3">
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                step.done ? (i === 2 ? 'bg-accent-500 text-white' : 'bg-brand-500 text-white') : 'bg-slate-200 text-slate-600'
              }`}
            >
              {i + 1}
            </span>
            <div>
              <p className="text-xs font-bold text-slate-800">{step.label}</p>
              <p className={`text-[11px] ${i === 0 ? 'text-emerald-600' : 'text-slate-400'}`}>{step.sub}</p>
            </div>
          </li>
        ))}
      </ol>

      {!active ? (
        <div className="card">
          <EmptyState
            icon={FiClipboard}
            title="Belum ada antrean aktif"
            description="Anda belum memiliki janji temu yang akan datang. Pilih dokter dan tanggal kunjungan hingga 30 hari ke depan."
            action={
              <Link to="/janji-temu" className="btn-primary">
                <FiCalendar className="h-4 w-4" /> Buat Janji Temu Sekarang
              </Link>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <div className="space-y-5 lg:col-span-8">
            <div className="rounded-2xl bg-brand-500 p-6 text-white shadow-sm sm:p-7">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-white/80">
                <span>{showOwnNumber ? 'NOMOR ANTREAN ANDA' : 'SEDANG DILAYANI'}</span>
                <span className="rounded-full bg-white/15 px-3 py-1 text-white">Poli {active.poliName}</span>
              </div>
              <p className="mt-3 text-5xl font-extrabold tracking-tight sm:text-6xl">
                {showOwnNumber
                  ? active.number
                  : progress.serving
                    ? formatQueueNumber(prefix, progress.serving)
                    : '—'}
              </p>
              <p className="mt-2 text-sm text-white/85">{PHASE_TEXT[progress.phase]}</p>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-4 text-xs text-white/80">
                <span className="inline-flex items-center gap-1.5">
                  {progress.live && <FiRadio className="h-3.5 w-3.5" />}
                  {progress.live ? 'Dipanggil langsung oleh petugas' : 'Pembaruan'} {formatClock(now)} WIB
                </span>
                <span>{formatLongDate(activeDate)}</span>
              </div>
            </div>

            {override?.status === 'absent' && (
              <div className="flex items-start gap-3 rounded-2xl border border-accent-200 bg-accent-50 p-4 sm:p-5">
                <FiAlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-accent-500" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-accent-700">{active.doctorName} berhalangan pada tanggal ini</p>
                  <p className="mt-0.5 text-xs text-accent-700/90">{override.note || 'Praktik ditiadakan oleh rumah sakit.'} Batalkan tiket ini lalu pilih jadwal lain.</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" onClick={() => handleCancel(active)} className="btn-secondary px-4 py-2 text-xs">Batalkan tiket</button>
                    <Link to={`/janji-temu?poli=${active.poliId}`} className="btn-primary px-4 py-2 text-xs">Pilih jadwal lain</Link>
                  </div>
                </div>
              </div>
            )}
            {override?.status === 'late' && (
              <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-5">
                <FiClock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-amber-800">Dokter terlambat ±{override.delay} menit</p>
                  <p className="mt-0.5 text-xs text-amber-800/90">
                    Praktik diperkirakan mulai {formatHours(effectiveSlot)} WIB. {override.note}
                  </p>
                </div>
              </div>
            )}

            <div className="card p-5 sm:p-6">
              <h2 className="text-base font-bold text-slate-900">
                {progress.phase === 'scheduled' ? 'Kunjungan Anda sudah terjadwal' : progress.phase === 'absent' ? 'Kunjungan perlu dijadwalkan ulang' : 'Giliran Anda semakin dekat'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {progress.phase === 'scheduled'
                  ? `${relativeDayLabel(activeDate, startOfDay(now))} · simulasi antrean aktif pada hari kunjungan.`
                  : 'Pantau nomor antrean sebelum menuju ruang pemeriksaan.'}
              </p>
              <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
                <div>
                  <p className="text-xl font-extrabold text-slate-900 sm:text-2xl">{active.number}</p>
                  <p className="mt-0.5 text-xs text-slate-400">Nomor Anda</p>
                </div>
                <div>
                  <p className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                    {progress.ahead !== null ? `${progress.ahead} pasien` : '—'}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">Sebelum giliran Anda</p>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <p className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                    {progress.phase === 'absent'
                      ? '—'
                      : progress.wait !== null && progress.wait !== undefined
                        ? `± ${progress.wait} menit`
                        : `${progress.daysLeft} hari lagi`}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">Estimasi waktu tunggu</p>
                </div>
              </div>
            </div>

            {upcoming.length > 1 && (
              <div className="card p-5 sm:p-6">
                <h3 className="mb-3 text-sm font-bold text-slate-900">Janji temu mendatang ({upcoming.length})</h3>
                <div className="space-y-2">
                  {upcoming.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedId(t.id)}
                      className={`flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border p-3.5 text-left transition ${
                        t.id === active.id ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block text-sm font-bold text-slate-900">
                          {t.number} · Poli {t.poliName}
                        </span>
                        <span className="block truncate text-xs text-slate-500">
                          {t.doctorName} · {formatShortDate(parseISODate(t.date))}, {formatHours(t)}
                        </span>
                      </span>
                      <span className="text-[11px] font-semibold text-brand-600">
                        {relativeDayLabel(parseISODate(t.date), startOfDay(now))}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="card p-5 sm:p-6">
              <h3 className="mb-3 text-sm font-bold text-slate-900">Sebelum giliran Anda</h3>
              <ol className="space-y-2.5 text-xs text-slate-600">
                <li><span className="mr-2 font-bold text-brand-500">01</span> Siapkan KTP/KIA dan kartu penjamin (BPJS/asuransi).</li>
                <li><span className="mr-2 font-bold text-brand-500">02</span> Datang 30 menit sebelum jam praktik dan konfirmasi ke loket poli.</li>
                <li className="text-slate-400"><span className="mr-2 font-bold">03</span> Estimasi dapat berubah sesuai kondisi pelayanan.</li>
              </ol>
            </div>
          </div>

          <aside className="order-first space-y-5 lg:order-none lg:col-span-4">
            <div className="card space-y-4 p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <span className="eyebrow">Kunjungan Anda</span>
                {override?.status === 'absent' ? (
                  <StatusBadge type="absent" label="Dokter berhalangan" />
                ) : (
                  <StatusBadge type="available" label="Terkonfirmasi" />
                )}
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">{active.patientName}</h3>
                <p className="mt-0.5 text-xs text-slate-400">No. RM: {active.rm}</p>
              </div>
              <div className="space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-500">
                <p className="text-sm font-bold text-slate-900">{active.doctorName}</p>
                <p>Poli {active.poliName}</p>
                <p className="flex items-center gap-1.5"><FiCalendar className="h-3.5 w-3.5" /> {formatLongDate(activeDate)}</p>
                <p className="flex items-center gap-1.5"><FiClock className="h-3.5 w-3.5" /> {formatHours(effectiveSlot)} WIB{effectiveSlot.delay ? ' (bergeser)' : ''}</p>
              </div>
              <button type="button" onClick={() => setModalTicket(active)} className="btn-primary w-full py-3">
                Lihat & Download Tiket
              </button>
              <button
                type="button"
                onClick={() => handleCancel(active)}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-slate-500 hover:bg-accent-50 hover:text-accent-600"
              >
                <FiXCircle className="h-4 w-4" /> Batalkan janji temu
              </button>
            </div>
          </aside>
        </div>
      )}

      {history.length > 0 && (
        <section className="card overflow-hidden">
          <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-bold text-slate-900">Riwayat janji temu</h2>
          <div className="divide-y divide-slate-100">
            {history.map((t) => (
              <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900">{t.number} · Poli {t.poliName}</p>
                  <p className="truncate text-xs text-slate-500">
                    {t.doctorName} · {formatShortDate(parseISODate(t.date))}
                  </p>
                </div>
                <StatusBadge
                  type={{ cancelled: 'cancelled', served: 'served', noshow: 'noshow' }[t.status] || 'finished'}
                  label={{ cancelled: t.cancelledBy === 'admin' ? 'Dibatalkan RS' : 'Dibatalkan', served: 'Selesai dilayani', noshow: 'Tidak hadir' }[t.status] || 'Selesai'}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {modalTicket && <TicketModal ticket={modalTicket} onClose={() => setModalTicket(null)} />}
    </div>
  );
}

export default QueuePage;
