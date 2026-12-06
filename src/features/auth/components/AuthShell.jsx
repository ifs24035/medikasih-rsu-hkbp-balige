import PropTypes from 'prop-types';
import { FiCalendar, FiCheckCircle, FiClipboard, FiGrid } from 'react-icons/fi';
import { BOOKING_RANGE_DAYS, POLIES } from '../../../data/hospitalData';
import HkbpLogo from '../../../components/HkbpLogo';

// Bingkai halaman login & daftar: panel informasi + kartu formulir
function AuthShell({ children }) {
  return (
    <div className="animate-fade-in mx-auto grid max-w-5xl grid-cols-1 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-brand-500 p-8 text-white lg:flex xl:p-10">
        <div>
          <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-white p-2">
            <HkbpLogo className="h-full w-full" />
          </span>
          <p className="text-[11px] font-bold tracking-widest text-white/70 uppercase">Portal Pasien MediKasih</p>
          <h1 className="mt-4 text-2xl leading-tight font-extrabold xl:text-3xl">
            Satu akun untuk jadwal, janji temu, dan antrean Anda.
          </h1>
          <ul className="mt-8 space-y-4 text-sm text-white/90">
            {[
              { icon: FiCalendar, text: 'Lihat jadwal dokter hingga 4 minggu ke depan' },
              { icon: FiGrid, text: `Akses ${POLIES.length} poliklinik lengkap dengan jam operasional` },
              { icon: FiClipboard, text: `Reservasi kunjungan hingga ${BOOKING_RANGE_DAYS} hari ke depan` },
              { icon: FiCheckCircle, text: 'Unduh tiket antrean digital dalam format PNG' },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="pt-1.5">{text}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-white/60">RSU HKBP Balige · Melayani dengan kasih.</p>
      </div>
      <div className="p-6 sm:p-10">{children}</div>
    </div>
  );
}

AuthShell.propTypes = { children: PropTypes.node.isRequired };

export default AuthShell;
