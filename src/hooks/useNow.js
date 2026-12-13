import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

// Waktu saat ini yang diperbarui berkala agar status poli & antrean selalu "live".
// Nilai juga diperbarui setiap kali admin mengubah konfigurasi (status dokter,
// panggilan antrean, kuota) sehingga halaman pasien langsung menghitung ulang.
const useNow = (intervalMs = 30000) => {
  const adminConfig = useSelector((state) => state.adminConfig);
  const [now, setNow] = useState(() => new Date());
  const [syncedConfig, setSyncedConfig] = useState(adminConfig);

  // Pola "adjust state on prop change": perbarui waktu saat konfigurasi admin berubah
  if (syncedConfig !== adminConfig) {
    setSyncedConfig(adminConfig);
    setNow(new Date());
  }

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  return now;
};

export default useNow;
