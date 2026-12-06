import { useMemo, useState } from 'react';
import { FiActivity, FiClock, FiGrid, FiList, FiSearch } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import EmptyState from '../../../components/EmptyState';
import PageHeader from '../../../components/PageHeader';
import UpdateTag from '../../../components/UpdateTag';
import { DOCTORS, POLIES, SERVICES_24H } from '../../../data/hospitalData';
import { DAY_SHORT, WEEK_ORDER } from '../../../helpers/dateHelper';
import { getPoliStatusNow, getPoliWeeklyHours } from '../../../helpers/scheduleHelper';
import useNow from '../../../hooks/useNow';
import PoliCard from '../components/PoliCard';

function ClinicsPage() {
  const now = useNow();
  const [query, setQuery] = useState('');
  const [onlyOpenToday, setOnlyOpenToday] = useState(false);
  const [view, setView] = useState('kartu');

  const polies = useMemo(() => {
    const q = query.trim().toLowerCase();
    return POLIES.filter((poli) => {
      const matchQ =
        !q ||
        poli.name.toLowerCase().includes(q) ||
        poli.doctors.some((d) => d.name.toLowerCase().includes(q));
      const status = getPoliStatusNow(poli, now);
      const matchToday = !onlyOpenToday || ['open', 'later'].includes(status.type);
      return matchQ && matchToday;
    });
  }, [query, onlyOpenToday, now]);

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        title="Daftar Poliklinik"
        description="Seluruh poliklinik RSU HKBP Balige lengkap dengan dokter spesialis dan jam operasional setiap harinya."
        crumbs={[{ label: 'Poliklinik' }]}
      >
        <UpdateTag number={2}>Daftar poli lengkap + jam operasional</UpdateTag>
      </PageHeader>

      {/* Ringkasan */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: 'Poliklinik', value: POLIES.length },
          { label: 'Dokter spesialis', value: DOCTORS.length },
          {
            label: 'Buka hari ini',
            value: POLIES.filter((p) => ['open', 'later'].includes(getPoliStatusNow(p, now).type)).length,
          },
          { label: 'Layanan 24 jam', value: SERVICES_24H.length },
        ].map((stat) => (
          <div key={stat.label} className="card p-4">
            <p className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{stat.value}</p>
            <p className="mt-0.5 text-xs text-slate-500">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Layanan 24 jam */}
      <section className="rounded-2xl bg-brand-500 p-5 text-white sm:p-6">
        <div className="flex items-center gap-2 text-sm font-bold">
          <FiActivity className="h-4 w-4" /> Layanan 24 Jam — tanpa janji temu
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {SERVICES_24H.map((service) => (
            <div key={service.id} className="rounded-xl bg-white/10 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold">{service.name}</p>
                <span className="chip shrink-0 bg-white/15 text-white">
                  <FiClock className="h-3 w-3" /> 24 jam
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-white/80">{service.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Filter */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-md">
          <FiSearch className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari poli atau nama dokter..."
            className="input-field pl-10"
            aria-label="Cari poli atau dokter"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={onlyOpenToday}
              onChange={(e) => setOnlyOpenToday(e.target.checked)}
              className="h-4 w-4 accent-brand-500"
            />
            Hanya yang praktik hari ini
          </label>
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            {[
              { id: 'kartu', label: 'Kartu', icon: FiGrid },
              { id: 'tabel', label: 'Tabel', icon: FiList },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setView(id)}
                aria-pressed={view === id}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  view === id ? 'bg-brand-500 text-white' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!polies.length && (
        <div className="card">
          <EmptyState icon={FiSearch} title="Poli tidak ditemukan" description="Coba kata kunci lain." />
        </div>
      )}

      {view === 'kartu' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {polies.map((poli) => (
            <PoliCard key={poli.id} poli={poli} now={now} />
          ))}
        </div>
      ) : (
        polies.length > 0 && (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                    <th className="sticky left-0 bg-white px-4 py-3">Poliklinik</th>
                    {WEEK_ORDER.map((day) => (
                      <th key={day} className={`px-3 py-3 ${day === now.getDay() ? 'text-accent-500' : ''}`}>
                        {DAY_SHORT[day]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {polies.map((poli) => (
                    <tr key={poli.id} className="hover:bg-slate-50/60">
                      <td className="sticky left-0 bg-white px-4 py-3">
                        <Link to={`/poliklinik/${poli.id}`} className="font-bold text-slate-900 hover:text-brand-500">
                          Poli {poli.name}
                        </Link>
                        <p className="text-[11px] text-slate-400">{poli.doctors.length} dokter</p>
                      </td>
                      {poli.onCall ? (
                        <td colSpan={7} className="px-3 py-3 font-semibold text-violet-700">
                          ON CALL setiap hari sesuai kebutuhan
                        </td>
                      ) : (
                        getPoliWeeklyHours(poli).map(({ day, hours }) => (
                          <td key={day} className={`px-3 py-3 whitespace-nowrap ${hours ? 'font-semibold text-slate-700' : 'text-slate-300'}`}>
                            {hours ? hours.label : '—'}
                          </td>
                        ))
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      <p className="text-center text-[11px] text-slate-400">
        Jam operasional merupakan gabungan jadwal seluruh dokter pada poli tersebut. Hari Minggu, dokter Bedah Umum
        bertugas ON CALL bergilir.
      </p>
    </div>
  );
}

export default ClinicsPage;
