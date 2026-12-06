import { useEffect, useState } from 'react';

// Waktu saat ini yang diperbarui berkala agar status poli & antrean selalu "live"
const useNow = (intervalMs = 30000) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  return now;
};

export default useNow;
