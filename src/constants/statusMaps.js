/**
 * Pemetaan warna dan label semantik yang selalu memadukan warna + teks eksplisit.
 */
export const PRIORITY_BADGE_MAP = {
  Tinggi: {
    label: 'Prioritas Tinggi',
    className: 'bg-danger-subtle text-on-danger-subtle border border-danger/20',
  },
  Sedang: {
    label: 'Prioritas Sedang',
    className: 'bg-warning-subtle text-on-warning-subtle border border-warning/20',
  },
  Rendah: {
    label: 'Prioritas Rendah',
    className: 'bg-success-subtle text-on-success-subtle border border-success/20',
  },
  Nol: {
    label: '0 Kasus',
    className: 'bg-surface-muted text-text-secondary border border-border',
  },
};

export const REVIEW_STATUS_MAP = {
  'Perlu Verifikasi': {
    label: 'Perlu Verifikasi',
    className: 'bg-warning-subtle text-on-warning-subtle border border-warning/20',
  },
  Terverifikasi: {
    label: 'Terverifikasi',
    className: 'bg-success-subtle text-on-success-subtle border border-success/20',
  },
  Pendek: {
    label: 'Pendek (Stunting)',
    className: 'bg-danger-subtle text-on-danger-subtle border border-danger/20',
  },
  Normal: {
    label: 'Normal',
    className: 'bg-success-subtle text-on-success-subtle border border-success/20',
  },
};

export const USER_STATUS_MAP = {
  Aktif: {
    label: 'Aktif',
    className: 'bg-success-subtle text-on-success-subtle border border-success/20',
  },
  Nonaktif: {
    label: 'Nonaktif',
    className: 'bg-danger-subtle text-on-danger-subtle border border-danger/20',
  },
};
