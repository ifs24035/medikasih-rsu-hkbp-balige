import { FiActivity, FiClock, FiMail, FiMapPin, FiPhone } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import PageHeader from '../../../components/PageHeader';
import { HOSPITAL, toTelLink } from '../../../data/hospitalData';
import { showToast } from '../../../helpers/toolsHelper';

function ContactPage() {
  const handleSubmit = (event) => {
    event.preventDefault();
    event.target.reset();
    showToast('Pesan Anda telah terkirim ke tim informasi MediKasih.');
  };

  const contactCards = [
    {
      icon: FiPhone,
      title: 'Telepon rumah sakit',
      content: HOSPITAL.phones.map((phone) => (
        <a key={phone} href={toTelLink(phone)} className="block hover:text-brand-600 hover:underline">
          {phone}
        </a>
      )),
    },
    {
      icon: FiMail,
      title: 'Email informasi',
      content: (
        <a href={`mailto:${HOSPITAL.email}`} className="break-all hover:text-brand-600 hover:underline">
          {HOSPITAL.email}
        </a>
      ),
    },
    { icon: FiActivity, title: 'Layanan darurat', content: 'IGD siap melayani 24 jam.', accent: true },
  ];

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader title="Kontak" description="Kami siap membantu Anda menemukan informasi dan layanan yang tepat." crumbs={[{ label: 'Kontak' }]} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {contactCards.map(({ icon: Icon, title, content, accent }) => (
          <div key={title} className="card p-5">
            <p className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Icon className={`h-4 w-4 ${accent ? 'text-accent-500' : 'text-brand-500'}`} /> {title}
            </p>
            <div className="mt-2 space-y-0.5 text-xs text-slate-500">{content}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <form onSubmit={handleSubmit} className="card space-y-4 p-5 sm:p-6 lg:col-span-8">
          <div>
            <h2 className="text-base font-bold text-slate-900">Kirim pesan kepada kami</h2>
            <p className="mt-0.5 text-xs text-slate-500">Untuk informasi umum dan pertanyaan non-darurat.</p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="c-name" className="label-field">Nama lengkap *</label>
              <input id="c-name" required placeholder="Masukkan nama Anda" className="input-field" />
            </div>
            <div>
              <label htmlFor="c-email" className="label-field">Email *</label>
              <input id="c-email" type="email" required placeholder="nama@email.com" className="input-field" />
            </div>
          </div>
          <div>
            <label htmlFor="c-topic" className="label-field">Topik pesan *</label>
            <select id="c-topic" required defaultValue="" className="input-field">
              <option value="" disabled>Pilih topik pesan</option>
              <option>Informasi Jadwal Dokter</option>
              <option>Bantuan Antrean Online</option>
              <option>Informasi Layanan & Penjaminan</option>
              <option>Saran & Masukan</option>
            </select>
          </div>
          <div>
            <label htmlFor="c-msg" className="label-field">Pesan *</label>
            <textarea id="c-msg" rows={4} required placeholder="Tuliskan pertanyaan atau kebutuhan Anda..." className="input-field" />
          </div>
          <label className="flex items-start gap-2.5 text-xs text-slate-600">
            <input type="checkbox" required className="mt-0.5 h-4 w-4 accent-brand-500" />
            Saya menyetujui penggunaan data untuk menanggapi pesan ini.
          </label>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <button type="submit" className="btn-primary">Kirim pesan</button>
            <span className="text-[11px] text-slate-400">Jangan sertakan data medis sensitif pada pesan umum.</span>
          </div>
        </form>

        <div className="space-y-4 lg:col-span-4">
          <div className="rounded-2xl bg-brand-500 p-6 text-white">
            <h3 className="flex items-center gap-2 text-base font-bold"><FiMapPin className="h-4 w-4" /> Kunjungi RSU HKBP Balige</h3>
            <p className="mt-4 text-sm font-semibold">
              {HOSPITAL.address}
              <br />
              Kode Pos {HOSPITAL.postalCode}, {HOSPITAL.province}
            </p>
            <p className="mt-3 text-xs leading-relaxed text-white/80">
              {HOSPITAL.fullName}. Gunakan peta untuk petunjuk arah menuju rumah sakit.
            </p>
            <a
              href={HOSPITAL.mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-brand-600 hover:bg-brand-50"
            >
              <FiMapPin className="h-3.5 w-3.5" /> Buka di Google Maps
            </a>
          </div>
          <div className="card space-y-3 p-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900"><FiClock className="h-4 w-4 text-brand-500" /> Jam pelayanan</h3>
            {[
              ['IGD', '24 jam'],
              ['Faal Hemostasis & Swab Antigen', '24 jam'],
              ['Poliklinik', 'Sesuai jadwal dokter'],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 border-t border-slate-100 pt-2 text-xs">
                <span className="font-medium text-slate-600">{k}</span>
                <span className="text-right font-bold text-brand-600">{v}</span>
              </div>
            ))}
            <Link to="/poliklinik" className="block pt-1 text-xs font-bold text-brand-600 hover:underline">Lihat jam operasional tiap poli →</Link>
          </div>
          <div className="card p-5">
            <h3 className="text-xs font-bold text-accent-500">Untuk kondisi darurat</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Jangan menunggu balasan pesan. Segera datang ke IGD atau hubungi layanan darurat 112.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ContactPage;