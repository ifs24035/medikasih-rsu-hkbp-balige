import PropTypes from 'prop-types';
import { FiDownload, FiPrinter, FiX } from 'react-icons/fi';
import Modal from '../../../components/Modal';
import { formatLongDate, parseISODate } from '../../../helpers/dateHelper';
import { formatHours } from '../../../helpers/scheduleHelper';
import { downloadTicketPNG } from '../../../helpers/ticketHelper';
import { showToast } from '../../../helpers/toolsHelper';

function TicketModal({ ticket, onClose, title = 'Tiket Antrean Digital' }) {
  const date = parseISODate(ticket.date);
  const rows = [
    ['Pasien', ticket.patientName],
    ['No. RM', ticket.rm],
    ['Poliklinik', `Poli ${ticket.poliName}`],
    ['Dokter', ticket.doctorName],
    ['Tanggal', formatLongDate(date)],
    ['Jam praktik', `${formatHours(ticket)} WIB`],
    ['Penjamin', ticket.payment],
  ];

  const handleDownload = async () => {
    await downloadTicketPNG(ticket);
    showToast(`Tiket ${ticket.number} berhasil diunduh.`);
  };

  return (
    <Modal title={title} onClose={onClose} size="sm" bare>
      <div className="flex items-center justify-between bg-brand-500 p-5 text-white">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-white/80 uppercase">{title}</p>
          <h3 className="mt-0.5 text-lg font-bold">MediKasih RSU HKBP Balige</h3>
        </div>
        <button type="button" onClick={onClose} aria-label="Tutup" className="rounded-full p-1.5 text-white/80 hover:bg-white/10 hover:text-white">
          <FiX className="h-5 w-5" />
        </button>
      </div>
      <div className="space-y-4 p-5 text-center sm:p-6">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs text-slate-500">Nomor Antrean Anda</p>
          <p className="mt-1 text-4xl font-extrabold tracking-tight text-slate-900">{ticket.number}</p>
          {ticket.status === 'cancelled' ? (
            <span className="chip mt-2 bg-slate-200 text-slate-600">Dibatalkan</span>
          ) : (
            <span className="chip mt-2 bg-emerald-50 text-emerald-700">✓ Terkonfirmasi · Kode {ticket.code}</span>
          )}
        </div>
        <dl className="space-y-2 border-y border-slate-100 py-3.5 text-left text-xs">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4">
              <dt className="shrink-0 text-slate-500">{label}</dt>
              <dd className="text-right font-semibold text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-[11px] text-slate-400">
          Datang 30 menit sebelum jam praktik dan tunjukkan tiket ini kepada petugas loket poliklinik.
        </p>
        <div className="grid grid-cols-1 gap-2">
          <button type="button" onClick={handleDownload} className="btn-primary w-full">
            <FiDownload className="h-4 w-4" /> Download Tiket (PNG)
          </button>
          <button type="button" onClick={() => window.print()} className="btn-secondary w-full py-2 text-xs">
            <FiPrinter className="h-4 w-4" /> Cetak / Simpan PDF
          </button>
        </div>
      </div>
    </Modal>
  );
}

TicketModal.propTypes = {
  ticket: PropTypes.object.isRequired,
  onClose: PropTypes.func.isRequired,
  title: PropTypes.string,
};

export default TicketModal;
