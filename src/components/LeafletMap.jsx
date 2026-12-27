import L from 'leaflet';
import { LocateFixed, Minus, Plus, WifiOff } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
  OSM_ATTRIBUTION,
  OSM_TILE_URL,
  PRIORITY_COLORS,
} from '../lib/leafletConfig';
import { formatMeters, formatPct } from '../utils/formatters';

/**
 * Komponen Peta WebGIS interaktif berbasis Leaflet (SRID 4326 / WGS84).
 *
 * Prinsip privasi dan arsitektur:
 * - Hanya merender agregasi tingkat Posyandu, batas wilayah GeoJSON, poligon buffer PostGIS,
 *   dan kandidat Dapur MBG aktif yang dikirim oleh backend.
 * - Tidak pernah menampilkan titik koordinat rumah balita atau PII individu di atas peta.
 */
export function LeafletMap({
  heightClass = 'h-[420px]',
  wilayahGeoJson = [],
  posyanduMarkers = [],
  zoneBuffers = [],
  mbgData = null, // { activeZone, candidates, maxServiceRadiusMeters }
  layers = {
    boundaries: true,
    markers: true,
    heatmap: false,
    anomalies: false,
    buffers: false,
  },
  selectedId = null,
  onSelectPosyandu = null,
  onSelectZone = null,
  onSelectMbg = null,
  center = DEFAULT_MAP_CENTER,
  zoom = DEFAULT_MAP_ZOOM,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const [tileOfflineWarning, setTileOfflineWarning] = useState(false);

  // Inisialisasi instance Leaflet satu kali
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      zoomControl: false,
      attributionControl: true,
    });

    const tileLayer = L.tileLayer(OSM_TILE_URL, {
      attribution: OSM_ATTRIBUTION,
      maxZoom: 18,
    });

    tileLayer.on('tileerror', () => {
      setTileOfflineWarning(true);
    });

    tileLayer.addTo(map);
    const group = L.layerGroup().addTo(map);

    mapRef.current = map;
    layerGroupRef.current = group;

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Render ulang lapisan spasial setiap kali data atau toggle layer berubah
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const boundsPoints = [];

    // 1. Lapisan Batas Wilayah GeoJSON (entitas wilayah)
    if (layers.boundaries && Array.isArray(wilayahGeoJson) && wilayahGeoJson.length > 0) {
      wilayahGeoJson.forEach((wil) => {
        if (!wil.geometry) return;
        const geo = L.geoJSON(
          {
            type: 'Feature',
            properties: { nama: wil.nama, puskesmas: wil.puskesmas },
            geometry: wil.geometry,
          },
          {
            style: {
              color: '#64748B',
              weight: 1.5,
              dashArray: '5 4',
              fillColor: '#2563EB',
              fillOpacity: 0.04,
            },
          }
        );
        geo.bindTooltip(`${wil.nama} (${wil.puskesmas})`, { sticky: true });
        geo.addTo(group);
      });
    }

    // 2. Lapisan Poligon Buffer PostGIS (entitas zone_analysis)
    if (layers.buffers && Array.isArray(zoneBuffers) && zoneBuffers.length > 0) {
      zoneBuffers.forEach((zone) => {
        const palette = PRIORITY_COLORS[zone.priorityLevel] || PRIORITY_COLORS.Nol;
        const isSelected = selectedId && (selectedId === zone.id || selectedId === zone.posyanduId);

        if (zone.bufferGeoJson) {
          const poly = L.geoJSON(
            {
              type: 'Feature',
              properties: { namaZona: zone.namaZona },
              geometry: zone.bufferGeoJson,
            },
            {
              style: {
                color: isSelected ? '#2563EB' : palette.stroke,
                weight: isSelected ? 2.5 : 1.5,
                fillColor: palette.fill,
                fillOpacity: isSelected ? 0.24 : palette.fillOpacity,
              },
            }
          );
          poly.bindTooltip(
            `#${zone.peringkat} ${zone.namaZona} • ${zone.kasusStunting} stunting (Radius ${zone.radiusMeters} m)`,
            { sticky: true }
          );
          if (onSelectZone) {
            poly.on('click', () => onSelectZone(zone));
          }
          poly.addTo(group);
        }

        const centerMarker = L.circleMarker([zone.latitude, zone.longitude], {
          radius: isSelected ? 9 : 7,
          color: '#FFFFFF',
          weight: 2,
          fillColor: isSelected ? '#2563EB' : palette.stroke,
          fillOpacity: 1,
        });
        centerMarker.bindTooltip(`${zone.posyandu} (Skor ${zone.skorPrioritas})`, {
          direction: 'top',
        });
        if (onSelectZone) {
          centerMarker.on('click', () => onSelectZone(zone));
        }
        centerMarker.addTo(group);
        boundsPoints.push([zone.latitude, zone.longitude]);
      });
    }

    // 3. Lapisan Heatmap Intensitas Stunting (berbasis agregat Posyandu)
    if (layers.heatmap && Array.isArray(posyanduMarkers)) {
      posyanduMarkers.forEach((pos) => {
        if (!pos.stuntingCount || pos.stuntingCount <= 0) return;
        const radiusMeters = Math.min(1400, 350 + pos.stuntingCount * 35);
        const palette = PRIORITY_COLORS[pos.priorityLevel] || PRIORITY_COLORS.Rendah;
        L.circle([pos.latitude, pos.longitude], {
          radius: radiusMeters,
          color: 'transparent',
          fillColor: palette.fill,
          fillOpacity: 0.22,
          interactive: false,
        }).addTo(group);
      });
    }

    // 4. Lapisan Marker Agregat Posyandu (entitas posyandu)
    if (layers.markers && Array.isArray(posyanduMarkers)) {
      posyanduMarkers.forEach((pos) => {
        const palette = PRIORITY_COLORS[pos.priorityLevel] || PRIORITY_COLORS.Nol;
        const isSelected = selectedId === pos.id;
        const markerRadius = Math.max(7, Math.min(14, 6 + Math.round((pos.stuntingCount || 0) / 4)));

        const marker = L.circleMarker([pos.latitude, pos.longitude], {
          radius: isSelected ? markerRadius + 3 : markerRadius,
          color: isSelected ? '#0F172A' : '#FFFFFF',
          weight: isSelected ? 3 : 2,
          fillColor: palette.stroke,
          fillOpacity: 0.92,
        });

        const prevText = formatPct(pos.stuntingCount, pos.balitaDiukur);
        marker.bindTooltip(
          `${pos.nama} • ${pos.stuntingCount} Stunting (${prevText})`,
          { direction: 'top' }
        );

        if (onSelectPosyandu) {
          marker.on('click', () => onSelectPosyandu(pos));
        }
        marker.addTo(group);
        boundsPoints.push([pos.latitude, pos.longitude]);
      });
    }

    // 5. Lapisan Anomali Koordinat Posyandu
    if (layers.anomalies && Array.isArray(posyanduMarkers)) {
      posyanduMarkers
        .filter((pos) => pos.koordinatAnomali)
        .forEach((pos) => {
          const ring = L.circleMarker([pos.latitude, pos.longitude], {
            radius: 17,
            color: '#D97706',
            weight: 2,
            dashArray: '4 3',
            fillColor: '#D97706',
            fillOpacity: 0.14,
          });
          ring.bindTooltip(`Anomali Koordinat: ${pos.nama}`, { direction: 'bottom' });
          if (onSelectPosyandu) {
            ring.on('click', () => onSelectPosyandu(pos));
          }
          ring.addTo(group);
        });
    }

    // 6. Lapisan Khusus Kandidat Dapur MBG + Garis Lurus PostGIS (WEB-08)
    if (mbgData && mbgData.activeZone) {
      const { activeZone, candidates = [], maxServiceRadiusMeters = 6000 } = mbgData;

      // Radius layanan 6 km dari pusat zona prioritas
      L.circle([activeZone.latitude, activeZone.longitude], {
        radius: maxServiceRadiusMeters,
        color: '#2563EB',
        weight: 1.5,
        dashArray: '6 5',
        fillColor: '#2563EB',
        fillOpacity: 0.05,
        interactive: false,
      }).addTo(group);

      // Buffer zona prioritas aktif
      if (activeZone.bufferGeoJson) {
        L.geoJSON(
          {
            type: 'Feature',
            properties: {},
            geometry: activeZone.bufferGeoJson,
          },
          {
            style: {
              color: '#DC2626',
              weight: 2,
              fillColor: '#DC2626',
              fillOpacity: 0.14,
            },
          }
        ).addTo(group);
      }

      // Titik pusat zona prioritas
      const zoneCenter = L.circleMarker([activeZone.latitude, activeZone.longitude], {
        radius: 9,
        color: '#FFFFFF',
        weight: 2.5,
        fillColor: '#DC2626',
        fillOpacity: 1,
      });
      zoneCenter.bindTooltip(`Pusat ${activeZone.namaZona}`, { permanent: false, direction: 'top' });
      zoneCenter.addTo(group);
      boundsPoints.push([activeZone.latitude, activeZone.longitude]);

      // Garis lurus PostGIS + marker Dapur MBG aktif
      candidates.forEach((dapur) => {
        const isSelected = selectedId === dapur.id;
        const dist = formatMeters(dapur.jarakMeters);

        const line = L.polyline(
          [
            [activeZone.latitude, activeZone.longitude],
            [dapur.latitude, dapur.longitude],
          ],
          {
            color: isSelected ? '#2563EB' : '#0284C7',
            weight: isSelected ? 3 : 2,
            dashArray: isSelected ? undefined : '5 5',
            opacity: isSelected ? 0.95 : 0.7,
          }
        );
        line.bindTooltip(`${dapur.nama}: ${dist.m} (${dist.km})`, { sticky: true });
        line.addTo(group);

        const icon = L.divIcon({
          className: 'mbg-marker-icon',
          html: `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:8px;background:${
            isSelected ? '#1D4ED8' : '#2563EB'
          };color:#FFFFFF;font-weight:700;font-size:12px;border:2px solid #FFFFFF;box-shadow:0 2px 6px rgba(15,23,42,0.22);">${dapur.peringkat}</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });

        const dapurMarker = L.marker([dapur.latitude, dapur.longitude], { icon });
        dapurMarker.bindTooltip(`#${dapur.peringkat} ${dapur.nama} • ${dist.km}`, {
          direction: 'top',
        });
        if (onSelectMbg) {
          dapurMarker.on('click', () => onSelectMbg(dapur));
        }
        dapurMarker.addTo(group);
        boundsPoints.push([dapur.latitude, dapur.longitude]);
      });
    }

    if (boundsPoints.length > 1) {
      map.fitBounds(L.latLngBounds(boundsPoints), { padding: [36, 36], maxZoom: 14 });
    } else if (boundsPoints.length === 1) {
      map.setView(boundsPoints[0], 14);
    }
  }, [
    wilayahGeoJson,
    posyanduMarkers,
    zoneBuffers,
    mbgData,
    layers,
    selectedId,
    onSelectPosyandu,
    onSelectZone,
    onSelectMbg,
  ]);

  const handleZoomIn = () => mapRef.current?.zoomIn();
  const handleZoomOut = () => mapRef.current?.zoomOut();
  const handleResetView = () => mapRef.current?.setView(center, zoom);

  return (
    <div className={`relative w-full ${heightClass} rounded-lg overflow-hidden border border-border bg-surface-muted`}>
      <div ref={containerRef} className="w-full h-full" />

      {/* Kontrol Zoom & Reset Kustom */}
      <div className="absolute top-3 right-3 z-[400] flex flex-col bg-surface border border-border rounded-lg overflow-hidden card-elevation">
        <button
          type="button"
          onClick={handleZoomIn}
          title="Perbesar peta"
          aria-label="Perbesar peta"
          className="w-8 h-8 flex items-center justify-center text-text-primary hover:bg-surface-muted border-b border-border cursor-pointer"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          title="Perkecil peta"
          aria-label="Perkecil peta"
          className="w-8 h-8 flex items-center justify-center text-text-primary hover:bg-surface-muted border-b border-border cursor-pointer"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleResetView}
          title="Pusatkan ulang wilayah Kabupaten Bandung"
          aria-label="Pusatkan ulang wilayah"
          className="w-8 h-8 flex items-center justify-center text-text-primary hover:bg-surface-muted cursor-pointer"
        >
          <LocateFixed className="w-4 h-4" />
        </button>
      </div>

      {/* Penanda Privasi & SRID */}
      <div className="absolute bottom-3 left-3 z-[400] bg-surface/95 border border-border rounded-md px-2.5 py-1 text-[11px] font-medium text-text-secondary shadow-sm">
        WGS84 (SRID 4326) • Agregasi Posyandu (Tanpa Koordinat Rumah Balita)
      </div>

      {tileOfflineWarning && (
        <div className="absolute top-3 left-3 z-[400] flex items-center gap-1.5 bg-warning-subtle border border-warning/30 text-on-warning-subtle rounded-md px-2.5 py-1 text-xs font-medium shadow-sm">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>Sebagian ubin peta dasar tidak termuat; lapisan vektor tetap aktif.</span>
        </div>
      )}
    </div>
  );
}
