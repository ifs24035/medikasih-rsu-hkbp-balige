import { FiArrowRight, FiCalendar, FiClock, FiPhoneCall } from 'react-icons/fi';
import { Link, Navigate, useParams } from 'react-router-dom';
import DoctorAvatar from '../../../components/DoctorAvatar';
import PageHeader from '../../../components/PageHeader';
import StatusBadge from '../../../components/StatusBadge';
import { getDoctorById, getPoliById } from '../../../data/hospitalData';
import { DAY_NAMES, WEEK_ORDER } from '../../../helpers/dateHelper';
import { formatHours, getPoliStatusNow, getPoliWeeklyHours } from '../../../helpers/scheduleHelper';
import useNow from '../../../hooks/useNow';

function ClinicDetailPage() {
  const { id } = useParams();
  const now = useNow();
  const poli = getPoliById(id);

  if (!poli) return <Navigate to="/poliklinik" replace />;

  const status = getPoliStatusNow(poli, now);
  const weekly = getPoliWeeklyHours(poli);

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        title={`Poli ${poli.name}`}
        description={poli.description}
        crumbs={[{ label: 'Poliklinik', to: '/poliklinik' }, { label: poli.name }]}
      >
        {!poli.onCall && (
          <Link to={`/janji-temu?poli=${poli.id}`} className="btn-primary w-full md:w-auto">
            <FiCalendar className="h-4 w-4" /> Buat janji di poli ini
          </Link>
        )}
      </PageHeader>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="space-y-4 lg:col-span-8">
          <h2 className="text-base font-bold text-slate-900">Dokter & jadwal praktik</h2>
          {poli.doctors.map((doctor) => (
            <article key={doctor.id} className="card p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-center gap-3">
                  <DoctorAvatar name={doctor.name} size="lg" />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 sm:text-base">{doctor.name}</h3>
                    <p className="text-xs text-slate-500">{doctor.specialty}</p>
                  </div>
                </div>
                {!doctor.onCall && (
                  <Link
                    to={`/janji-temu?dokter=${doctor.id}`}
                    className="btn-secondary shrink-0 px-4 py-2 text-xs"
                  >
                    Pilih dokter ini <FiArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
              {doctor.onCall ? (
                <p className="mt-4 inline-flex items-center gap-2 rounded-xl bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700">
                  <FiPhoneCall className="h-3.5 w-3.5" /> Bertugas ON CALL
                </p>
              ) : (
                <div className="mt-4 flex flex-wrap gap-2">
                  {WEEK_ORDER.flatMap((day) =>
                    doctor.schedule
                      .filter((s) => s.day === day)
                      .map((slot) => (
                        <span
                          key={`${day}-${slot.start}`}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs ${
                            day === now.getDay()
                              ? 'bg-accent-50 font-bold text-accent-600'
                              : 'bg-slate-100 font-semibold text-slate-700'
                          }`}
                        >
                          {DAY_NAMES[day]} · {formatHours(slot)}
                        </span>
                      )),
                  )}
                </div>
              )}
            </article>
          ))}

          {poli.sundayOnCall && (
            <div className="card p-5">
              <h3 className="text-sm font-bold text-slate-900">Dinas hari Minggu (ON CALL)</h3>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {Object.entries(poli.sundayOnCall).map(([week, doctorId]) => (
                  <div key={week} className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Minggu {['I', 'II', 'III', 'IV'][week - 1]}</p>
                    <p className="mt-0.5 text-xs font-semibold text-slate-800">{getDoctorById(doctorId).name}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <aside className="space-y-4 lg:col-span-4">
          <div className="card p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">Status saat ini</h2>
              <StatusBadge type={status.type} label={status.label} />
            </div>
            <p className="mt-2 text-xs text-slate-500">{status.sub}</p>
          </div>

          <div className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <FiClock className="h-4 w-4 text-brand-500" /> Jam operasional
            </h2>
            {poli.onCall ? (
              <p className="mt-3 text-xs font-semibold text-violet-700">ON CALL sesuai kebutuhan</p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100 text-sm">
                {weekly.map(({ day, hours }) => (
                  <li
                    key={day}
                    className={`flex items-center justify-between py-2 ${day === now.getDay() ? 'font-bold text-accent-600' : ''}`}
                  >
                    <span className={hours ? 'text-slate-600' : 'text-slate-300'}>
                      {DAY_NAMES[day]}
                      {day === now.getDay() && ' (hari ini)'}
                    </span>
                    <span className={hours ? 'text-slate-900' : 'text-slate-300'}>
                      {hours ? `${hours.label}` : 'Tutup'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Link
            to={`/jadwal?poli=${poli.id}`}
            className="card flex items-center justify-between p-5 text-sm font-bold text-slate-800 hover:border-brand-200"
          >
            Lihat jadwal 1 minggu ke depan <FiArrowRight className="h-4 w-4" />
          </Link>
        </aside>
      </div>
    </div>
  );
}

export default ClinicDetailPage;
