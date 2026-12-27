import { Filter, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { dashboardService } from '../services/dashboardService';

export function FilterBar({
  filters,
  onChange,
  onReset,
  showPosyandu = true,
  showPeriode = true,
  extraActions = null,
}) {
  const [options, setOptions] = useState({
    wilayah: [],
    puskesmas: [],
    posyandu: [],
    periode: ['Februari 2026'],
  });

  useEffect(() => {
    let active = true;
    dashboardService
      .getFilterOptions()
      .then((res) => {
        if (active && res) setOptions(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const filteredPosyandu = options.posyandu.filter((p) => {
    if (filters.wilayah && filters.wilayah !== 'semua' && p.wilayahId !== filters.wilayah) {
      return false;
    }
    if (filters.puskesmas && filters.puskesmas !== 'semua' && p.puskesmas !== filters.puskesmas) {
      return false;
    }
    return true;
  });

  const handleField = (key, value) => {
    const next = { ...filters, [key]: value };
    if (key === 'wilayah') {
      next.posyandu = 'semua';
    }
    if (key === 'puskesmas') {
      next.posyandu = 'semua';
    }
    onChange(next);
  };

  return (
    <div className="bg-surface border border-border rounded-lg p-3.5 card-elevation">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary uppercase tracking-wide mr-1">
          <Filter className="w-3.5 h-3.5 text-primary" />
          <span>Filter Wilayah</span>
        </div>

        <select
          aria-label="Filter Kecamatan"
          value={filters.wilayah || 'semua'}
          onChange={(e) => handleField('wilayah', e.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-3 text-sm text-text-primary focus:outline-none focus:border-border-focus"
        >
          <option value="semua">Semua Kecamatan</option>
          {options.wilayah.map((w) => (
            <option key={w.id} value={w.id}>
              {w.nama}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter Puskesmas"
          value={filters.puskesmas || 'semua'}
          onChange={(e) => handleField('puskesmas', e.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-3 text-sm text-text-primary focus:outline-none focus:border-border-focus"
        >
          <option value="semua">Semua Puskesmas</option>
          {options.puskesmas.map((pkm) => (
            <option key={pkm} value={pkm}>
              {pkm}
            </option>
          ))}
        </select>

        {showPosyandu && (
          <select
            aria-label="Filter Posyandu"
            value={filters.posyandu || 'semua'}
            onChange={(e) => handleField('posyandu', e.target.value)}
            className="h-9 rounded-lg border border-border bg-background px-3 text-sm text-text-primary focus:outline-none focus:border-border-focus"
          >
            <option value="semua">Semua Posyandu</option>
            {filteredPosyandu.map((pos) => (
              <option key={pos.id} value={pos.id}>
                {pos.nama}
              </option>
            ))}
          </select>
        )}

        {showPeriode && (
          <select
            aria-label="Filter Periode"
            value={filters.periode || 'Februari 2026'}
            onChange={(e) => handleField('periode', e.target.value)}
            className="h-9 rounded-lg border border-border bg-background px-3 text-sm text-text-primary focus:outline-none focus:border-border-focus"
          >
            {options.periode.map((prd) => (
              <option key={prd} value={prd}>
                {prd}
              </option>
            ))}
          </select>
        )}

        {onReset && (
          <button
            type="button"
            onClick={onReset}
            className="h-9 inline-flex items-center gap-1.5 px-3 rounded-lg border border-border bg-surface text-xs font-semibold text-text-secondary hover:bg-surface-muted hover:text-text-primary transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Atur Ulang
          </button>
        )}

        {extraActions && <div className="ml-auto flex flex-wrap items-center gap-2">{extraActions}</div>}
      </div>
    </div>
  );
}
