'use client';

import { Map as MapLibreMap, NavigationControl, Popup } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect, useRef } from 'react';
import type { Segment } from '@/lib/data';

// Free OpenStreetMap-based vector tiles, no key needed.
const STYLE = 'https://tiles.openfreemap.org/styles/positron';

/** Street segments coloured by reports in the last 90 days. */
export default function SegmentMap({ segments }: { segments: Segment[] }) {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!el.current) return;
    const map = new MapLibreMap({
      container: el.current,
      style: STYLE,
      center: [20.4573, 44.8125],
      zoom: 12,
      attributionControl: { compact: true },
    });
    map.addControl(new NavigationControl({ showCompass: false }), 'top-right');

    map.on('load', () => {
      map.addSource('segments', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: segments
            .filter((s) => s.geometry)
            .map((s) => ({
              type: 'Feature' as const,
              geometry: s.geometry!,
              properties: { street: s.street_name ?? '', municipality: s.municipality ?? '', reports: s.reports },
            })),
        },
      });
      map.addLayer({
        id: 'segments',
        type: 'line',
        source: 'segments',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ['step', ['get', 'reports'], '#f4a6a6', 3, '#e8564f', 10, '#c8102e'],
          'line-width': ['interpolate', ['linear'], ['zoom'], 11, 3, 16, 9],
        },
      });
      map.on('click', 'segments', (e) => {
        const f = e.features?.[0];
        if (!f) return;
        const p = f.properties as { street: string; municipality: string; reports: number };
        new Popup()
          .setLngLat(e.lngLat)
          .setHTML(
            `<strong>${escapeHtml(p.street)}</strong><br>${escapeHtml(p.municipality)}<br>${p.reports} prijava u 90 dana`,
          )
          .addTo(map);
      });
      map.on('mouseenter', 'segments', () => (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', 'segments', () => (map.getCanvas().style.cursor = ''));
    });
    return () => map.remove();
  }, [segments]);

  return (
    <>
      <div ref={el} className="map" />
      <div className="legend">
        <span style={{ ['--c' as string]: '#f4a6a6' }}>1–2 prijave</span>
        <span style={{ ['--c' as string]: '#e8564f' }}>3–9</span>
        <span style={{ ['--c' as string]: '#c8102e' }}>10 i više</span>
      </div>
    </>
  );
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
