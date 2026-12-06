const BRAND_COLOR = '#356888';
const DANGER_COLOR = '#D63333';

// SweetAlert2 dimuat saat pertama dibutuhkan agar tidak membebani bundle awal
const loadSwal = async () => (await import('sweetalert2')).default;

export const showSuccessDialog = async (message, title = 'Berhasil') => {
  const Swal = await loadSwal();
  return Swal.fire({
    icon: 'success',
    title,
    text: message,
    timer: 2000,
    showConfirmButton: false,
  });
};

export const showErrorDialog = async (message) => {
  const Swal = await loadSwal();
  return Swal.fire({
    icon: 'error',
    title: 'Oops...',
    text: message,
    confirmButtonColor: BRAND_COLOR,
  });
};

export const showConfirmDialog = async (title, text, confirmText = 'Ya, lanjutkan') => {
  const Swal = await loadSwal();
  const result = await Swal.fire({
    icon: 'question',
    title,
    text,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: 'Batal',
    confirmButtonColor: DANGER_COLOR,
    cancelButtonColor: '#94a3b8',
    reverseButtons: true,
  });
  return result.isConfirmed;
};

export const showToast = async (message, icon = 'success') => {
  const Swal = await loadSwal();
  return Swal.fire({
    toast: true,
    position: 'bottom-end',
    icon,
    title: message,
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
  });
};

export const getInitials = (name) => {
  if (!name || !name.trim()) return '?';
  return name
    .replace(/^dr\.?\s*/i, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
};

export const firstName = (name = '') => name.trim().split(/\s+/)[0] || '';
