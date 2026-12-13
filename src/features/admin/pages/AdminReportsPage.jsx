import { useMemo, useState } from 'react';
import { FiCheckCircle, FiDownload, FiUsers, FiWifi, FiXCircle } from 'react-icons/fi';
import { useSelector } from 'react-redux';
import StatusBadge from '../../../components/StatusBadge';
import { addDays, DAY_SHORT, formatMediumDate, formatShortDate, parseISODate, startOfDay, toISODate } from '../../../helpers/dateHelper';
import { buildSessionQueue } from '../../../helpers/queueBuilder';
import { getScheduleForDate } from '../../../helpers/scheduleHelper';
import { showToast } from '../../../helpers/toolsHelper';
import useNow from '../../../hooks/useNow';
import { AdminPageHeader, BarList, ColumnChart, StatCard } from '../components/AdminUi';

const PERIODS = [
  { id: 7, label: '7 hari terakhir' },
  { id: 14, label: '14 hari terakhir' },
  { id: 30, label: '30 hari terakhir' },
];

const STATUS_LABEL = {
  active: { type: 'available', label: 'Terjadwal' },
  served: { type: 'served', label: 'Selesai' },
  noshow: { type: 'noshow', label: 'Tidak hadir' },
  cancelled: { type: 'cancelled', label: 'Dibatalkan' },
};

const downloadCsv = (filename, rows) => {
  const csv = rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';')).join('\n');
  const blob = new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

function AdminReportsPage() {
  const tickets = useSelector((state) => state.tickets);
  const adminConfig = useSelector((state) => state.adminConfig);
  const [period, setPeriod] = useState(7);
  const now = useNow(60000);
  const today = startOfDay(now);
  const todayISO = toISODate(today);
  const fromISO = toISODate(addDays(today, -(period - 1)));

  const report = useMemo(() => {
    const days = [];
    const poli = {};
    const payment = {};
    let served = 0;
    let noshow = 0;
    for (let i = period - 1; i >= 0; i -= 1) {
      const date = addDays(today, -i);
      const iso = toISODate(date);
      let base = 0;
      let online = 0;
      getScheduleForDate(date).forEach((e) => {
        const q = buildSessionQueue({ doctor: e.doctor, dateISO: iso, tickets, today });
        online += q.stats.online;
        base += q.stats.total - q.stats.online;
        served += q.stats.served;
        noshow += q.stats.noshow;
        poli[e.poli.name] = (poli[e.poli.name] || 0) + q.stats.total;
        q.entries.forEach((en) => {
          const key = (en.payment || 'Lainnya').includes('BPJS') ? 'BPJS Kesehatan' : en.payment;
          payment[key] = (payment[key] || 0) + 1;
        });
      });
      days.push({ key: iso, label: period > 14 ? `${date.getDate()}` : `${DAY_SHORT[date.getDay()]} ${date.getDate()}`, value: base, extra: online });
    }
    const total = days.reduce((s, d) => s + d.value + d.extra, 0);
    const onlineTotal = days.reduce((s, d) => s + d.extra, 0);
    return {
      days,
      total,
      onlineTotal,
      served,
      noshow,
      poli: Object.entries(poli).map(([label, value]) => ({ label: `Poli ${label}`, value })).sort((a, b) => b.value - a.value),
      payment: Object.entries(payment)
        .map(([label, value]) => ({ label, value, color: label.includes('BPJS') ? 'bg-emerald-500' : label.includes('Asuransi') ? 'bg-violet-500' : 'bg-amber-500' }))
        .sort((a, b) => b.value - a.value),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, todayISO, tickets, adminConfig]);

  const periodTickets = tickets
    .filter((t) => t.date >= fromISO && t.date <= todayISO)
    .sort((a, b) => b.date.localeCompare(a.date) || a.queueNo - b.queueNo);
  const cancelled = periodTickets.filter((t) => t.status === 'cancelled').length;
  const attendance = report.served + report.noshow ? Math.round((report.served / (report.served + report.noshow)) * 100) : null;

  const exportSummary = () => {
    downloadCsv(`rekap-kunjungan-${fromISO}_${todayISO}.csv`, [
      ['Tanggal', 'Pendaftar loket & perangkat lain (simulasi)', 'Antrean online & loket admin', 'Total'],
      ...report.days.map((d) => [d.key, d.value, d.extra, d.value + d.extra]),
      [],
      ['Poli', 'Total pendaftar'],
      ...report.poli.map((p) => [p.label, p.value]),
    ]);
    showToast('Rekap kunjungan diunduh (CSV).');
  };

  const exportTickets = () => {
    downloadCsv(`janji-online-${fromISO}_${todayISO}.csv`, [
      ['Tanggal', 'Nomor', 'Nama pasien', 'No. RM', 'Poli', 'Dokter', 'Jam', 'Penjamin', 'Kanal', 'Status', 'Keluhan'],
      ...periodTickets.map((t) => [t.date, t.number, t.patientName, t.rm, t.poliName, t.doctorName, `${t.start}-${t.end || 'selesai'}`, t.payment, t.source === 'loket' ? 'Loket admin' : 'Online', STATUS_LABEL[t.status]?.label || t.status, t.complaint]),
    ]);
    showToast('Data janji online diunduh (CSV).');
  };

  return (
    <div className="animate-fade-in space-y-6">
      <AdminPageHeader title="Laporan" description={`Rekap kunjungan poliklinik ${formatMediumDate(parseISODate(fromISO))} – ${formatMediumDate(today)}.`}>
        <button type="button" onClick={exportSummary} className="btn-secondary"><FiDownload className="h-4 w-4" /> Rekap (CSV)</button>
        <button type="button" onClick={exportTickets} className="btn-brand"><FiDownload className="h-4 w-4" /> Janji online (CSV)</button>
      </AdminPageHeader>

      <div className="flex gap-2">
        {PERIODS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPeriod(p.id)}
            className={`rounded-full px-4 py-2 text-xs font-bold transition ${period === p.id ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard icon={FiUsers} label="Total pendaftar" value={report.total} hint="Seluruh kanal pendaftaran" />
        <StatCard icon={FiWifi} label="Lewat MediKasih" value={report.onlineTotal} hint={`${report.total ? Math.round((report.onlineTotal / report.total) * 100) : 0}% dari total pendaftar`} tone="red" />
        <StatCard icon={FiCheckCircle} label="Tingkat kehadiran" value={attendance === null ? '—' : `${attendance}%`} hint={`${report.served} selesai · ${report.noshow} tidak hadir (ditandai)`} tone="green" />
        <StatCard icon={FiXCircle} label="Janji dibatalkan" value={cancelled} hint="Janji online pada periode ini" tone="slate" />
      </div>

      <section className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Pendaftar per hari</h2>
            <p className="text-xs text-slate-500">Jumlah pasien pada seluruh sesi praktik</p>
          </div>
          <div className="flex flex-wrap gap-3 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-brand-400" /> Loket & perangkat lain (simulasi)</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-accent-400" /> MediKasih (online & loket admin)</span>
          </div>
        </div>
        <div className="mt-6 overflow-x-auto">
          <div className={period > 14 ? 'min-w-[640px]' : ''}>
            <ColumnChart data={report.days} highlightKey={todayISO} height={200} />
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="text-base font-bold text-slate-900">Pendaftar per poli</h2>
          <div className="mt-4">{report.poli.length ? <BarList items={report.poli} /> : <p className="text-sm text-slate-500">Belum ada data.</p>}</div>
        </section>
        <section className="card p-5">
          <h2 className="text-base font-bold text-slate-900">Komposisi penjamin</h2>
          <div className="mt-4">{report.payment.length ? <BarList items={report.payment} /> : <p className="text-sm text-slate-500">Belum ada data.</p>}</div>
        </section>
      </div>

      <section className="card overflow-hidden">
        <h2 className="border-b border-slate-100 px-5 py-4 text-base font-bold text-slate-900">Janji temu lewat MediKasih ({periodTickets.length})</h2>
        {periodTickets.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">Belum ada janji online pada periode ini.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {periodTickets.slice(0, 50).map((t) => (
              <li key={t.id} className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">{t.number} · {t.patientName}</p>
                  <p className="truncate text-xs text-slate-500">
                    {formatShortDate(parseISODate(t.date))} · Poli {t.poliName} · {t.payment} · {t.source === 'loket' ? 'Loket admin' : 'Online'}
                  </p>
                </div>
                <StatusBadge type={STATUS_LABEL[t.status]?.type || 'finished'} label={STATUS_LABEL[t.status]?.label || t.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default AdminReportsPage;
