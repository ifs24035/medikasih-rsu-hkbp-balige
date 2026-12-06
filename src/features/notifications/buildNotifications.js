import { diffInDays, formatLongDate, parseISODate, startOfDay } from '../../helpers/dateHelper';
import { formatHours } from '../../helpers/scheduleHelper';

const SYSTEM_NOTIFICATIONS = [
  {
    id: 'sys-update-3',
    category: 'layanan',
    title: 'Reservasi kini hingga 30 hari ke depan',
    desc: 'Pilih tanggal kunjungan lewat kalender yang lebih luas dan fleksibel.',
    link: '/janji-temu',
    linkText: 'Buat janji temu',
    time: 'Pembaruan sistem',
  },
  {
    id: 'sys-update-2',
    category: 'layanan',
    title: 'Daftar 13 poliklinik kini lengkap',
    desc: 'Seluruh poli beserta jam operasionalnya dapat dilihat dalam satu halaman.',
    link: '/poliklinik',
    linkText: 'Lihat poliklinik',
    time: 'Pembaruan sistem',
  },
  {
    id: 'sys-update-1',
    category: 'layanan',
    title: 'Jadwal dokter 1 minggu ke depan',
    desc: 'Rencanakan konsultasi lebih awal dengan jadwal mingguan seluruh dokter.',
    link: '/jadwal',
    linkText: 'Lihat jadwal',
    time: 'Pembaruan sistem',
  },
  {
    id: 'sys-welcome',
    category: 'akun',
    title: 'Selamat datang di MediKasih',
    desc: 'Lengkapi data profil agar pendaftaran kunjungan lebih mudah.',
    link: '/portal',
    linkText: 'Buka portal pasien',
    time: 'Akun',
  },
];

export const buildNotifications = (tickets, now = new Date()) => {
  const today = startOfDay(now);
  const fromTickets = tickets.flatMap((t) => {
    const date = parseISODate(t.date);
    const diff = diffInDays(date, today);
    const when = `${formatLongDate(date)} · ${formatHours(t)} WIB`;
    const items = [];
    if (t.status === 'cancelled') {
      items.push({
        id: `cancel-${t.id}`,
        category: 'kunjungan',
        title: `Janji temu ${t.number} dibatalkan`,
        desc: `Kunjungan ke ${t.doctorName} pada ${when} telah dibatalkan.`,
        link: '/janji-temu',
        linkText: 'Buat janji baru',
        time: 'Dibatalkan',
      });
      return items;
    }
    if (diff === 0) {
      items.push({
        id: `today-${t.id}`,
        category: 'kunjungan',
        title: 'Kunjungan Anda hari ini',
        desc: `Nomor ${t.number} · Poli ${t.poliName}, ${formatHours(t)} WIB. Pantau antrean secara langsung.`,
        link: '/antrean',
        linkText: 'Pantau antrean',
        time: 'Hari ini',
      });
    } else if (diff === 1) {
      items.push({
        id: `reminder-${t.id}`,
        category: 'kunjungan',
        title: 'Pengingat: kunjungan besok',
        desc: `${t.doctorName} · ${when}. Siapkan identitas dan kartu penjamin.`,
        link: '/antrean',
        linkText: 'Lihat tiket',
        time: 'Besok',
      });
    }
    items.push({
      id: `confirm-${t.id}`,
      category: 'kunjungan',
      title: `Janji temu ${t.number} terkonfirmasi`,
      desc: `Kunjungan ke ${t.doctorName} (Poli ${t.poliName}) pada ${when}.`,
      link: '/antrean',
      linkText: 'Lihat tiket',
      time: diff < 0 ? 'Selesai' : 'Terdaftar',
    });
    return items;
  });
  return [...fromTickets, ...SYSTEM_NOTIFICATIONS];
};
