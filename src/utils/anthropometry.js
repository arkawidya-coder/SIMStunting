const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function deriveHazStatus(haz) {
  const z = Number(haz);
  if (z < -3) return 'Sangat Pendek';
  if (z < -2) return 'Pendek';
  if (z <= 3) return 'Normal';
  return 'Tinggi';
}

export function deriveWazStatus(waz) {
  const z = Number(waz);
  if (z < -3) return 'Berat Badan Sangat Kurang';
  if (z < -2) return 'Berat Badan Kurang';
  if (z <= 1) return 'Normal';
  return 'Risiko Berat Badan Lebih';
}

export function deriveWhzStatus(whz) {
  const z = Number(whz);
  if (z < -3) return 'Gizi Buruk';
  if (z < -2) return 'Gizi Kurang';
  if (z <= 1) return 'Gizi Baik';
  if (z <= 2) return 'Berisiko Gizi Lebih';
  if (z <= 3) return 'Gizi Lebih';
  return 'Obesitas';
}

/**
 * Estimasi Z-score WHO Child Growth Standards (0-60 bulan) untuk membantu pratinjau cepat.
 */
export function estimateWhoZScores({ jenisKelamin, usiaBulan, beratKg, tinggiCm }) {
  const age = Math.max(0, Math.min(60, Number(usiaBulan) || 0));
  const weight = Number(beratKg) || 0;
  const height = Number(tinggiCm) || 0;
  const isBoy = jenisKelamin !== 'Perempuan';

  // Kurva referensi median & SD WHO 2006 (aproksimasi polinomial halus 0-60 bulan)
  const birthLen = isBoy ? 49.9 : 49.1;
  const medianH =
    birthLen +
    25.2 * (1 - Math.exp(-age / 12.5)) +
    0.58 * age;
  const sdH = 1.9 + 0.042 * age;

  const birthWt = isBoy ? 3.3 : 3.2;
  const medianW =
    birthWt +
    6.4 * (1 - Math.exp(-age / 8.5)) +
    0.165 * age;
  const sdW = 0.42 + 0.029 * age;

  // Median berat terhadap tinggi (WHZ) aproksimasi WHO 45-120 cm
  const clampedH = Math.max(45, Math.min(120, height || medianH));
  const medianWforH =
    2.4 +
    0.125 * (clampedH - 45) +
    0.0022 * Math.pow(clampedH - 45, 2) * (isBoy ? 1.01 : 0.99);
  const sdWforH = 0.28 + 0.017 * (clampedH - 45);

  const haz = height > 0 ? Number(((height - medianH) / sdH).toFixed(2)) : 0;
  const waz = weight > 0 ? Number(((weight - medianW) / sdW).toFixed(2)) : 0;
  const whz = weight > 0 && height > 0 ? Number(((weight - medianWforH) / sdWforH).toFixed(2)) : 0;

  return { haz, waz, whz };
}

export function formatTanggalIndo(isoDate) {
  if (!isoDate) return '';
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  const day = String(d.getDate()).padStart(2, '0');
  const mon = SHORT_MONTHS[d.getMonth()];
  const yr = d.getFullYear();
  return `${day} ${mon} ${yr}`;
}

export function formatBulanPendek(isoDate) {
  if (!isoDate) return '';
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  const mon = SHORT_MONTHS[d.getMonth()];
  const yr = String(d.getFullYear()).slice(-2);
  return `${mon} ${yr}`;
}

export function maskNik(rawNik) {
  const digits = String(rawNik || '').replace(/\D/g, '');
  if (digits.length >= 8) {
    return `${digits.slice(0, 4)}********${digits.slice(-4)}`;
  }
  return '6471********0000';
}
