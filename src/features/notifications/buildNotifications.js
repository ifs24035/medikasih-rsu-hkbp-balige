import { getActiveAnnouncements, sessionKey } from '../../helpers/adminConfig';
import { diffInDays, formatLongDate, parseISODate, startOfDay, toISODate } from '../../helpers/dateHelper';
import { formatHours, getEffectiveSlot } from '../../helpers/scheduleHelper';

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

export const buildNotifications = (tickets, config = null, now = new Date()) => {
  const today = startOfDay(now);
  const overrides = config?.overrides || {};
  const fromTickets = tickets.flatMap((t) => {
    const date = parseISODate(t.date);
    const diff = diffInDays(date, today);
    const when = `${formatLongDate(date)} · ${formatHours(t)} WIB`;
    const items = [];
    if (t.status === 'cancelled') {
      items.push({
        id: `cancel-${t.id}`,
        category: 'kunjungan',
        title: `Janji temu ${t.number} dibatalkan${t.cancelledBy === 'admin' ? ' oleh rumah sakit' : ''}`,
        desc: t.cancelledBy === 'admin'
          ? `Kunjungan ke ${t.doctorName} pada ${when} dibatalkan petugas. ${t.cancelReason || ''} Mohon maaf atas ketidaknyamanannya.`
          : `Kunjungan ke ${t.doctorName} pada ${when} telah dibatalkan.`,
        link: '/janji-temu',
        linkText: 'Buat janji baru',
        time: 'Dibatalkan',
      });
      return items;
    }
    if (t.status === 'served') {
      items.push({
        id: `served-${t.id}`,
        category: 'kunjungan',
        title: `Pemeriksaan ${t.number} selesai`,
        desc: `Terima kasih telah berkunjung ke Poli ${t.poliName}. Semoga lekas sehat.`,
        link: '/antrean',
        linkText: 'Lihat riwayat',
        time: 'Selesai',
      });
      return items;
    }
    if (t.status === 'noshow') {
      items.push({
        id: `noshow-${t.id}`,
        category: 'kunjungan',
        title: `Nomor ${t.number} tidak hadir saat dipanggil`,
        desc: `Petugas Poli ${t.poliName} menandai Anda tidak hadir. Silakan hubungi loket atau buat janji baru.`,
        link: '/janji-temu',
        linkText: 'Buat janji baru',
        time: 'Tidak hadir',
      });
      return items;
    }
    const override = diff >= 0 ? overrides[sessionKey(t.doctorId, t.date)] : null;
    if (override?.status === 'absent') {
      items.push({
        id: `absent-${t.id}-${override.updatedAt}`,
        category: 'kunjungan',
        title: `Penting: ${t.doctorName} berhalangan`,
        desc: `Praktik pada ${formatLongDate(date)} ditiadakan. ${override.note || ''} Silakan batalkan tiket ${t.number} dan pilih jadwal lain.`,
        link: '/antrean',
        linkText: 'Kelola janji temu',
        time: 'Perubahan jadwal',
      });
    } else if (override?.status === 'late') {
      const slot = getEffectiveSlot({ start: t.start, end: t.end }, override);
      items.push({
        id: `late-${t.id}-${override.updatedAt}`,
        category: 'kunjungan',
        title: `${t.doctorName} terlambat ±${override.delay} menit`,
        desc: `Praktik ${formatLongDate(date)} diperkirakan mulai ${formatHours(slot)} WIB. ${override.note || ''}`,
        link: '/antrean',
        linkText: 'Pantau antrean',
        time: 'Perubahan jadwal',
      });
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
  const announcements = config
    ? getActiveAnnouncements(config, toISODate(today)).map((a) => ({
        id: `ann-${a.id}`,
        category: 'layanan',
        title: a.level === 'penting' ? `Penting: ${a.title}` : a.title,
        desc: a.message,
        link: '/',
        linkText: 'Lihat beranda',
        time: 'Pengumuman RS',
      }))
    : [];
  return [...fromTickets, ...announcements, ...SYSTEM_NOTIFICATIONS];
};
