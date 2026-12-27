export function formatInt(value) {
  const num = Number(value || 0);
  return num.toLocaleString('id-ID');
}

export function formatPct(part, total, digits = 1) {
  if (!total || total <= 0) return '0,0%';
  const ratio = (Number(part) / Number(total)) * 100;
  return `${ratio.toFixed(digits).replace('.', ',')}%`;
}

export function formatZScore(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '-';
  }
  const num = Number(value);
  const sign = num > 0 ? '+' : '';
  return `${sign}${num.toFixed(2).replace('.', ',')}`;
}

export function formatMeters(meters) {
  const m = Math.round(Number(meters || 0));
  return {
    m: `${formatInt(m)} m`,
    km: `${(m / 1000).toFixed(2).replace('.', ',')} km`,
  };
}

export function formatRadiusKm(meters) {
  const km = Number(meters || 0) / 1000;
  return `${km.toFixed(meters % 1000 === 0 ? 0 : 1).replace('.', ',')} km`;
}

export function getCurrentWibTimestamp() {
  const now = new Date();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const day = String(now.getDate()).padStart(2, '0');
  const month = months[now.getMonth()];
  const year = now.getFullYear();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hh}:${mm} WIB`;
}
