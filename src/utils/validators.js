export function validateEmail(email) {
  const value = String(email || '').trim();
  if (!value) return 'Email wajib diisi.';
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!pattern.test(value)) return 'Format email tidak valid.';
  return null;
}

export function validatePassword(password) {
  const value = String(password || '');
  if (!value.trim()) return 'Kata sandi wajib diisi.';
  if (value.length < 6) return 'Kata sandi minimal terdiri dari 6 karakter.';
  return null;
}

export function validateRequiredText(value, fieldName, minLength = 3) {
  const text = String(value || '').trim();
  if (!text) return `${fieldName} wajib diisi.`;
  if (text.length < minLength) {
    return `${fieldName} minimal terdiri dari ${minLength} karakter.`;
  }
  return null;
}

export function validateRadiusMeters(meters) {
  const num = Number(meters);
  if (Number.isNaN(num)) return 'Radius harus berupa angka.';
  if (num < 500 || num > 10000) {
    return 'Radius buffer harus berada di rentang 500 m hingga 10.000 m.';
  }
  return null;
}
