/**
 * Konfigurasi peta Leaflet (SRID 4326 / WGS84) untuk wilayah Kabupaten Bandung.
 */
export const DEFAULT_MAP_CENTER = [-6.9825, 107.6345];
export const DEFAULT_MAP_ZOOM = 13;

export const OSM_TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
export const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>';

export const PRIORITY_COLORS = {
  Tinggi: {
    stroke: '#DC2626',
    fill: '#DC2626',
    fillOpacity: 0.16,
  },
  Sedang: {
    stroke: '#D97706',
    fill: '#D97706',
    fillOpacity: 0.14,
  },
  Rendah: {
    stroke: '#16A34A',
    fill: '#16A34A',
    fillOpacity: 0.12,
  },
  Nol: {
    stroke: '#64748B',
    fill: '#64748B',
    fillOpacity: 0.09,
  },
};
