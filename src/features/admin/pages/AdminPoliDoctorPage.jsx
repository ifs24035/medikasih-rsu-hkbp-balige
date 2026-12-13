import { useState } from 'react';
import { FiDatabase, FiSearch } from 'react-icons/fi';
import DoctorAvatar from '../../../components/DoctorAvatar';
import { DOCTORS, POLIES } from '../../../data/hospitalData';
import { DAY_SHORT } from '../../../helpers/dateHelper';
import { formatHours, getPoliWeeklyHours } from '../../../helpers/scheduleHelper';
import { AdminPageHeader } from '../components/AdminUi';

function AdminPoliDoctorPage() {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const polies = POLIES.filter((p) => !q || p.name.toLowerCase().includes(q) || p.doctors.some((d) => d.name.toLowerCase().includes(q)));

  return (
    <div className="animate-fade-in space-y-6">
      <AdminPageHeader
        title="Poli & Dokter"
        description={`Data induk ${POLIES.length} poliklinik dan ${DOCTORS.length} dokter spesialis beserta jadwal praktik mingguan.`}
      />

      <div className="flex flex-col gap-3 rounded-2xl border border-brand-100 bg-brand-50 p-4 text-xs text-brand-800 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2">
          <FiDatabase className="mt-0.5 h-4 w-4 shrink-0" />
          Data induk bersumber dari berkas jadwal poli RSU HKBP Balige. Perubahan harian (terlambat, berhalangan, kuota) dilakukan melalui menu Jadwal & Status Dokter.
        </p>
        <div className="relative shrink-0 sm:w-64">
          <FiSearch className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari poli atau dokter" className="input-field bg-white py-2 pl-10" aria-label="Cari poli atau dokter" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {polies.map((poli) => {
          const weekly = getPoliWeeklyHours(poli);
          return (
            <article key={poli.id} className="card overflow-hidden">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-5">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-slate-400">Kode antrean {poli.prefix}</p>
                  <h2 className="text-base font-bold text-slate-900">Poli {poli.name}</h2>
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{poli.description}</p>
                </div>
                <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">{poli.doctors.length} dokter</span>
              </div>
              {poli.onCall ? (
                <p className="px-5 py-4 text-xs font-semibold text-violet-700">Layanan ON CALL — bertugas sesuai kebutuhan tindakan, tidak melalui antrean poli.</p>
              ) : (
                <div className="grid grid-cols-7 gap-1 px-5 pt-4">
                  {weekly.map(({ day, hours }) => (
                    <div key={day} className={`rounded-lg px-1 py-2 text-center ${hours ? 'bg-brand-50 text-brand-700' : 'bg-slate-50 text-slate-300'}`}>
                      <p className="text-[10px] font-bold">{DAY_SHORT[day]}</p>
                      <p className="mt-0.5 text-[9px] leading-tight font-semibold sm:text-[10px]">{hours ? hours.label.replace(' – ', '–') : 'Libur'}</p>
                    </div>
                  ))}
                </div>
              )}
              <ul className="divide-y divide-slate-100 p-2">
                {poli.doctors.map((doc) => (
                  <li key={doc.id} className="flex items-start gap-3 px-3 py-3">
                    <DoctorAvatar name={doc.name} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">{doc.name}</p>
                      <p className="text-[11px] text-slate-500">{doc.specialty}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {doc.onCall || !doc.schedule?.length ? (
                          <span className="rounded-md bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700">ON CALL</span>
                        ) : (
                          doc.schedule.map((s) => (
                            <span key={`${s.day}-${s.start}`} className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                              {DAY_SHORT[s.day]} {formatHours(s)}
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export default AdminPoliDoctorPage;
