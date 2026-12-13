// =====================================================================
// Data Poliklinik & Jadwal Dokter Spesialis RSU HKBP Balige
// Sumber: "Jadwal_Poli_RSU_HKBP_Balige.xlsx" (hasil pengumpulan data tim)
// Kode hari mengikuti Date.getDay(): 0 = Minggu, 1 = Senin, ... 6 = Sabtu
// end: null berarti "selesai" (dokter melayani sampai pasien habis)
// =====================================================================

export const HOSPITAL = {
  name: 'RSU HKBP Balige',
  fullName: 'Rumah Sakit Umum HKBP Balige',
  appName: 'MediKasih',
  tagline: 'Melayani dengan kasih.',
  city: 'Balige, Kabupaten Toba',
  province: 'Sumatera Utara',
  address: 'Jalan Gereja No. 17, Balige – Toba',
  postalCode: '22314',
  phones: ['0852-7655-3672', '0853-5884-8964'],
  email: 'rshkbp@yahoo.co.id',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=RSU+HKBP+Balige+Jalan+Gereja+No.+17+Balige',
};

// Ubah "0852-7655-3672" menjadi "tel:+6285276553672" agar bisa langsung ditelepon dari HP
export const toTelLink = (phone) => `tel:+62${phone.replace(/\D/g, '').replace(/^0/, '')}`;

// Layanan yang buka 24 jam (tidak memerlukan janji temu)
export const SERVICES_24H = [
  {
    id: 'igd',
    name: 'Instalasi Gawat Darurat (IGD)',
    description:
      'Penanganan kegawatdaruratan setiap hari. Pelayanan IGD oleh dokter sesuai dengan jadwal poli.',
  },
  {
    id: 'faal-hemostasis',
    name: 'Pemeriksaan Faal Hemostasis',
    description: 'Pemeriksaan pembekuan darah di laboratorium, tersedia 24 jam.',
  },
  {
    id: 'swab-antigen',
    name: 'Swab Antigen',
    description: 'Layanan swab antigen tanpa janji temu, tersedia 24 jam.',
  },
];

const s = (day, start, end = null) => ({ day, start, end });

export const POLIES = [
  {
    id: 'penyakit-dalam',
    name: 'Penyakit Dalam',
    prefix: 'A',
    description:
      'Diagnosis dan penanganan penyakit organ dalam pada dewasa seperti diabetes, hipertensi, dan gangguan pencernaan.',
    doctors: [
      {
        id: 'yunita-tampubolon',
        name: 'dr. Yunita V Tampubolon, SpPD',
        specialty: 'Spesialis Penyakit Dalam',
        schedule: [s(2, '09:00', '13:00'), s(5, '09:00', '13:00')],
      },
      {
        id: 'gopas-simanjuntak',
        name: 'dr. Gopas Simanjuntak, SpPD',
        specialty: 'Spesialis Penyakit Dalam',
        schedule: [
          s(1, '09:00', '13:00'),
          s(3, '09:00', '13:00'),
          s(4, '09:00', '13:00'),
        ],
      },
    ],
  },
  {
    id: 'anak',
    name: 'Anak',
    prefix: 'B',
    description:
      'Layanan kesehatan bayi, anak, dan remaja termasuk tumbuh kembang serta imunisasi.',
    doctors: [
      {
        id: 'pantas-saing',
        name: 'dr. Pantas Martin Saing, SpA',
        specialty: 'Spesialis Anak',
        schedule: [
          s(1, '11:30', '14:00'),
          s(2, '11:30', '14:00'),
          s(4, '11:30', '14:00'),
        ],
      },
      {
        id: 'dame-sitompul',
        name: 'dr. Dame Lamtiur Sitompul, SpA',
        specialty: 'Spesialis Anak',
        schedule: [s(3, '10:00', '11:00'), s(5, '10:00', '11:00')],
      },
    ],
  },
  {
    id: 'bedah-umum',
    name: 'Bedah Umum',
    prefix: 'C',
    description:
      'Konsultasi dan tindakan bedah umum. Hari Minggu dokter bedah bertugas ON CALL secara bergilir.',
    doctors: [
      {
        id: 'benni-sinaga',
        name: 'dr. Benni Sinaga, SpB',
        specialty: 'Spesialis Bedah Umum',
        schedule: [s(2, '09:00', '14:00'), s(4, '09:00', '14:00')],
      },
      {
        id: 'reynold-sianturi',
        name: 'dr. Reynold Sianturi, SpB',
        specialty: 'Spesialis Bedah Umum',
        schedule: [s(1, '09:00', '14:00'), s(6, '09:00', '12:00')],
      },
      {
        id: 'velrones-tampubolon',
        name: 'dr. Velrones Tampubolon, SpB',
        specialty: 'Spesialis Bedah Umum',
        schedule: [s(3, '09:00', '14:00'), s(5, '09:00', '14:00')],
      },
    ],
    // Dinas hari Minggu (ON CALL) berdasarkan urutan Minggu dalam bulan
    sundayOnCall: {
      1: 'benni-sinaga',
      2: 'velrones-tampubolon',
      3: 'reynold-sianturi',
      4: 'benni-sinaga',
    },
  },
  {
    id: 'paru',
    name: 'Paru',
    prefix: 'D',
    description:
      'Pemeriksaan dan penanganan penyakit saluran napas seperti asma, PPOK, dan TBC.',
    doctors: [
      {
        id: 'desmon-damanik',
        name: 'dr. Desmon Damanik, SpP',
        specialty: 'Spesialis Paru',
        schedule: [s(2, '10:30', '14:00'), s(4, '08:00', '14:00')],
      },
    ],
  },
  {
    id: 'saraf',
    name: 'Saraf',
    prefix: 'E',
    description:
      'Penanganan gangguan sistem saraf seperti stroke, nyeri kepala kronis, dan kejang.',
    doctors: [
      {
        id: 'feryari-sembiring',
        name: 'dr. Feryari D Sembiring, SpS',
        specialty: 'Spesialis Saraf',
        schedule: [
          s(1, '08:00', '12:00'),
          s(3, '12:30', '17:00'),
          s(5, '12:30', '17:00'),
        ],
      },
    ],
  },
  {
    id: 'kandungan',
    name: 'Kebidanan & Kandungan',
    prefix: 'F',
    description:
      'Pemeriksaan kehamilan, persalinan, dan kesehatan reproduksi wanita.',
    doctors: [
      {
        id: 'tunggul-pasaribu',
        name: 'dr. Tunggul Pasaribu, SpOG',
        specialty: 'Spesialis Obstetri & Ginekologi',
        schedule: [s(1, '13:00'), s(2, '13:00')],
      },
      {
        id: 'sahat-siburian',
        name: 'dr. Sahat Siburian, SpOG, M.Kes',
        specialty: 'Spesialis Obstetri & Ginekologi',
        schedule: [s(4, '08:00', '10:00'), s(5, '08:00', '10:00')],
      },
      {
        id: 'sintyche-marpaung',
        name: 'dr. Sintyche E Marpaung, SpOG',
        specialty: 'Spesialis Obstetri & Ginekologi',
        schedule: [s(3, '11:00', '14:00'), s(6, '11:00', '14:00')],
      },
    ],
  },
  {
    id: 'jantung',
    name: 'Jantung',
    prefix: 'G',
    description:
      'Pemeriksaan dan penanganan penyakit jantung serta pembuluh darah.',
    doctors: [
      {
        id: 'masta-ginting',
        name: 'dr. Masta Nova Ginting, SpJP',
        specialty: 'Spesialis Jantung & Pembuluh Darah',
        schedule: [
          s(1, '13:30', '16:00'),
          s(2, '13:30', '16:00'),
          s(3, '13:30', '16:00'),
        ],
      },
    ],
  },
  {
    id: 'mata',
    name: 'Mata',
    prefix: 'H',
    description:
      'Pemeriksaan kesehatan mata, gangguan penglihatan, dan konsultasi katarak.',
    doctors: [
      {
        id: 'mahar-purba',
        name: 'dr. Mahar Jaya Purba, SpM',
        specialty: 'Spesialis Mata',
        schedule: [s(1, '08:00', '09:30'), s(5, '13:00')],
      },
    ],
  },
  {
    id: 'kesehatan-jiwa',
    name: 'Kesehatan Jiwa',
    prefix: 'J',
    description:
      'Konsultasi kesehatan mental seperti kecemasan, depresi, dan gangguan tidur.',
    doctors: [
      {
        id: 'yusak-simanjuntak',
        name: 'dr. Yusak Simanjuntak, SpKJ',
        specialty: 'Spesialis Kedokteran Jiwa',
        schedule: [s(5, '09:00')],
      },
    ],
  },
  {
    id: 'radiologi',
    name: 'Radiologi',
    prefix: 'K',
    description:
      'Pemeriksaan penunjang pencitraan medis seperti rontgen dan USG.',
    doctors: [
      {
        id: 'berlin-hutahaean',
        name: 'dr. Berlin Hutahaean, SpRad',
        specialty: 'Spesialis Radiologi',
        schedule: [s(6, '14:00', '18:00')],
      },
    ],
  },
  {
    id: 'anestesi',
    name: 'Anestesi',
    prefix: 'L',
    onCall: true,
    description:
      'Layanan anestesi untuk tindakan operasi. Dokter bertugas ON CALL sesuai kebutuhan.',
    doctors: [
      {
        id: 'saut-hutasoit',
        name: 'dr. Saut Hutasoit, SpAn',
        specialty: 'Spesialis Anestesiologi',
        schedule: [],
        onCall: true,
      },
      {
        id: 'budi-span',
        name: 'dr. Budi, SpAn',
        specialty: 'Spesialis Anestesiologi',
        schedule: [],
        onCall: true,
      },
    ],
  },
  {
    id: 'patologi-klinik',
    name: 'Patologi Klinik',
    prefix: 'M',
    description:
      'Konsultasi hasil laboratorium klinik dan pemeriksaan penunjang diagnosis.',
    doctors: [
      {
        id: 'pita-lumbangaol',
        name: 'dr. Pita Omas Lumban Gaol, Sp.PK',
        specialty: 'Spesialis Patologi Klinik',
        schedule: [
          s(1, '10:00', '14:00'),
          s(2, '10:00', '14:00'),
          s(3, '10:00', '14:00'),
          s(4, '10:00', '14:00'),
        ],
      },
      {
        id: 'josua-sinambela',
        name: 'dr. Josua Sinambela, Sp.PK',
        specialty: 'Spesialis Patologi Klinik',
        schedule: [s(6, '10:00', '15:00'), s(0, '10:00', '15:00')],
      },
    ],
  },
  {
    id: 'tht',
    name: 'THT',
    prefix: 'N',
    description:
      'Pemeriksaan telinga, hidung, tenggorokan, serta bedah kepala dan leher.',
    doctors: [
      {
        id: 'christopel-sinaga',
        name: 'dr. Christopel Victor Sinaga, Sp.THT-KL',
        specialty: 'Spesialis THT - Bedah Kepala Leher',
        schedule: [s(1, '10:00', '12:00'), s(2, '10:00', '12:00')],
      },
    ],
  },
];

// Daftar seluruh dokter (rata) lengkap dengan informasi poli
export const DOCTORS = POLIES.flatMap((poli) =>
  poli.doctors.map((doctor) => ({
    ...doctor,
    poliId: poli.id,
    poliName: poli.name,
    prefix: poli.prefix,
  })),
);

export const getPoliById = (id) => POLIES.find((poli) => poli.id === id) || null;

export const getDoctorById = (id) =>
  DOCTORS.find((doctor) => doctor.id === id) || null;

// ===== Pengaturan layanan antrean online =====
// Perbaikan #3: rentang tanggal reservasi diperluas menjadi 30 hari ke depan
export const BOOKING_RANGE_DAYS = 30;
// Perbaikan #1: jadwal terlihat minimal 1 minggu (dapat digeser hingga 4 minggu)
export const SCHEDULE_WEEKS_AHEAD = 4;
export const SESSION_QUOTA = 20;
export const MINUTES_PER_PATIENT = 10;
