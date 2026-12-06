import { useState } from 'react';
import { FiChevronDown, FiSearch } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import PageHeader from '../../../components/PageHeader';
import { BOOKING_RANGE_DAYS, POLIES } from '../../../data/hospitalData';

const FAQS = [
  {
    q: 'Bagaimana cara masuk ke akun pasien?',
    a: 'Klik tombol Masuk di pojok kanan atas, lalu masukkan nama lengkap yang terdaftar beserta kata sandi akun Anda.',
    link: { to: '/auth/login', text: 'Masuk sekarang' },
  },
  {
    q: 'Seberapa jauh saya bisa melihat jadwal dokter?',
    a: 'Jadwal seluruh dokter dapat dilihat mulai hari ini hingga 4 minggu ke depan, baik per hari maupun dalam tampilan mingguan.',
    link: { to: '/jadwal', text: 'Buka jadwal dokter' },
  },
  {
    q: `Poli apa saja yang tersedia di RSU HKBP Balige?`,
    a: `Saat ini terdapat ${POLIES.length} poliklinik: ${POLIES.map((p) => p.name).join(', ')}. Jam operasional setiap poli dapat dilihat di halaman Poliklinik.`,
    link: { to: '/poliklinik', text: 'Lihat daftar poli' },
  },
  {
    q: 'Berapa lama ke depan saya bisa membuat janji temu?',
    a: `Reservasi dapat dilakukan hingga ${BOOKING_RANGE_DAYS} hari ke depan. Kalender hanya menampilkan tanggal ketika dokter pilihan Anda praktik dan kuota masih tersedia.`,
    link: { to: '/janji-temu', text: 'Buat janji temu' },
  },
  {
    q: 'Bagaimana jika saya ingin membatalkan janji temu?',
    a: 'Buka halaman Antrean Online lalu pilih "Batalkan janji temu". Kuota akan dikembalikan sehingga dapat digunakan pasien lain.',
    link: { to: '/antrean', text: 'Buka antrean online' },
  },
  {
    q: 'Apakah IGD memerlukan janji temu?',
    a: 'Tidak. IGD, pemeriksaan Faal Hemostasis, dan Swab Antigen melayani 24 jam tanpa janji temu.',
  },
  {
    q: 'Apa yang harus dibawa saat berkunjung?',
    a: 'Siapkan kartu identitas (KTP/KIA), kartu kepesertaan penjamin (BPJS/asuransi jika ada), serta tiket antrean digital yang telah diunduh.',
  },
];

function HelpPage() {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(0);
  const list = FAQS.filter((f) => `${f.q} ${f.a}`.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader title="Pusat Bantuan" description="Temukan jawaban seputar jadwal, antrean, dan akun pasien." crumbs={[{ label: 'Pusat Bantuan' }]} />

      <div className="rounded-2xl bg-brand-500 p-6 text-white sm:p-8">
        <h2 className="text-lg font-bold sm:text-xl">Apa yang bisa kami bantu?</h2>
        <div className="relative mt-4 max-w-xl">
          <FiSearch className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari pertanyaan atau topik bantuan..."
            aria-label="Cari bantuan"
            className="input-field pl-10"
          />
        </div>
      </div>

      <div className="card divide-y divide-slate-100">
        {list.map((faq, index) => (
          <div key={faq.q} className="p-4 sm:p-5">
            <button
              type="button"
              onClick={() => setOpen(open === index ? -1 : index)}
              aria-expanded={open === index}
              className="flex w-full items-center justify-between gap-4 text-left"
            >
              <span className="text-sm font-bold text-slate-900">{faq.q}</span>
              <FiChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition ${open === index ? 'rotate-180' : ''}`} />
            </button>
            {open === index && (
              <div className="animate-fade-in mt-2.5 text-xs leading-relaxed text-slate-500">
                <p>{faq.a}</p>
                {faq.link && (
                  <Link to={faq.link.to} className="mt-2 inline-block font-bold text-brand-600 hover:underline">
                    {faq.link.text} →
                  </Link>
                )}
              </div>
            )}
          </div>
        ))}
        {!list.length && <p className="p-8 text-center text-sm text-slate-400">Tidak ada pertanyaan yang cocok.</p>}
      </div>
    </div>
  );
}

export default HelpPage;
