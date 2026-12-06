import { parseISODate, formatLongDate } from './dateHelper';
import { formatHours } from './scheduleHelper';

// Membuat gambar PNG tiket antrean menggunakan Canvas lalu mengunduhnya
export const downloadTicketPNG = async (ticket) => {
  const canvas = document.createElement('canvas');
  const scale = 2;
  const w = 440;
  const h = 600;
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#356888';
  ctx.fillRect(0, 0, w, 110);

  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('TIKET ANTREAN DIGITAL', 28, 36);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('MediKasih RSU HKBP Balige', 28, 66);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '12px sans-serif';
  ctx.fillText('Melayani dengan kasih.', 28, 88);
  // Logo HKBP di pojok kanan atas header tiket
  try {
    const logo = new Image();
    logo.src = '/logo-hkbp.png';
    await logo.decode();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(w - 86, 24, 60, 60, 12);
    else ctx.rect(w - 86, 24, 60, 60);
    ctx.fill();
    ctx.drawImage(logo, w - 80, 30, 48, 48);
  } catch {
    // jika logo gagal dimuat, tiket tetap dibuat tanpa logo
  }

  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(28, 130, w - 56, 130, 16);
  else ctx.rect(28, 130, w - 56, 130);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#64748B';
  ctx.font = '13px sans-serif';
  ctx.fillText('Nomor Antrean Anda', w / 2, 160);
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 48px sans-serif';
  ctx.fillText(ticket.number, w / 2, 214);
  ctx.fillStyle = '#047857';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(`✓ Terkonfirmasi · Kode ${ticket.code}`, w / 2, 242);

  ctx.textAlign = 'left';
  const date = parseISODate(ticket.date);
  const rows = [
    ['Nama Pasien', ticket.patientName],
    ['No. RM', ticket.rm],
    ['Poliklinik', `Poli ${ticket.poliName}`],
    ['Dokter', ticket.doctorName],
    ['Tanggal', date ? formatLongDate(date) : ticket.date],
    ['Jam Praktik', `${formatHours(ticket)} WIB`],
    ['Penjamin', ticket.payment],
  ];
  let y = 296;
  rows.forEach(([label, value]) => {
    ctx.fillStyle = '#64748B';
    ctx.font = '12px sans-serif';
    ctx.fillText(label, 28, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(String(value || '-'), w - 28, y);
    ctx.textAlign = 'left';
    ctx.strokeStyle = '#F1F5F9';
    ctx.beginPath();
    ctx.moveTo(28, y + 11);
    ctx.lineTo(w - 28, y + 11);
    ctx.stroke();
    y += 34;
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '11px sans-serif';
  ctx.fillText('Datang 30 menit sebelum jam praktik dan tunjukkan tiket ini', w / 2, 556);
  ctx.fillText('kepada petugas loket poliklinik.', w / 2, 572);

  const link = document.createElement('a');
  link.download = `Tiket-Antrean-${ticket.number}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
};
