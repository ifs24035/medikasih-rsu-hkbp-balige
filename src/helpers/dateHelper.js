export const DAY_NAMES = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

export const DAY_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

// Urutan hari kerja ala Indonesia: Senin s.d. Minggu
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const pad = (value) => String(value).padStart(2, '0');

export const startOfDay = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

export const addDays = (date, amount) => {
  const d = startOfDay(date);
  d.setDate(d.getDate() + amount);
  return d;
};

// Format YYYY-MM-DD berdasarkan waktu lokal (bukan UTC)
export const toISODate = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const parseISODate = (value) => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const diffInDays = (later, earlier) =>
  Math.round((startOfDay(later) - startOfDay(earlier)) / 86400000);

export const isSameDay = (a, b) => toISODate(a) === toISODate(b);

export const formatLongDate = (date) =>
  `${DAY_NAMES[date.getDay()]}, ${date.getDate()} ${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;

export const formatMediumDate = (date) =>
  `${date.getDate()} ${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;

export const formatShortDate = (date) =>
  `${DAY_SHORT[date.getDay()]}, ${date.getDate()} ${MONTH_SHORT[date.getMonth()]}`;

export const formatTime = (time) => (time ? time.replace(':', '.') : '');

export const formatClock = (date) =>
  `${pad(date.getHours())}.${pad(date.getMinutes())}`;

export const timeToMinutes = (time) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

export const minutesOfDay = (date) => date.getHours() * 60 + date.getMinutes();

// Minggu ke-berapa dalam bulan (1-5) untuk sebuah tanggal
export const weekOfMonth = (date) => Math.ceil(date.getDate() / 7);

export const relativeDayLabel = (date, today) => {
  const diff = diffInDays(date, today);
  if (diff === 0) return 'Hari ini';
  if (diff === 1) return 'Besok';
  if (diff === 2) return 'Lusa';
  return `${diff} hari lagi`;
};
