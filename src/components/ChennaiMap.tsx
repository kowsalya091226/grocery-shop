import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { Shop } from '../types/domain';

interface ChennaiMapProps {
  centerLat: number;
  centerLng: number;
  radiusKm?: number;
  shops?: Array<Shop & { distanceKm?: number }>;
  focusedShopId?: string | null;
  pickMode?: boolean;
  pickedLat?: number;
  pickedLng?: number;
  onPickLocation?: (lat: number, lng: number) => void;
  heightClass?: string;
}

function createPinIcon(color: string, label?: string) {
  return L.divIcon({
    className: 'custom-np-pin',
    html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
      <div style="width:28px;height:28px;border-radius:9999px;background:${color};border:3px solid #ffffff;box-shadow:0 4px 10px rgba(0,0,0,0.28);display:flex;align-items:center;justify-content:center;color:#ffffff;font-weight:700;font-size:11px;">${label || ''}</div>
      <div style="width:2px;height:6px;background:${color};"></div>
    </div>`,
    iconSize: [28, 34],
    iconAnchor: [14, 34],
  });
}

export function ChennaiMap({
  centerLat,
  centerLng,
  radiusKm,
  shops = [],
  focusedShopId,
  pickMode = false,
  pickedLat,
  pickedLng,
  onPickLocation,
  heightClass = 'h-96',
}: ChennaiMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [centerLat, centerLng],
      zoom: 13,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!pickMode || !onPickLocation) return;
    const handleClick = (e: L.LeafletMouseEvent) => {
      onPickLocation(
        Math.round(e.latlng.lat * 100000) / 100000,
        Math.round(e.latlng.lng * 100000) / 100000
      );
    };
    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [pickMode, onPickLocation]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (pickMode) {
      const lat = typeof pickedLat === 'number' ? pickedLat : centerLat;
      const lng = typeof pickedLng === 'number' ? pickedLng : centerLng;
      const pin = L.marker([lat, lng], {
        icon: createPinIcon('#FF8A00', 'S'),
      }).addTo(group);
      pin.bindPopup('<strong>Selected Shop Location</strong><br/>Click map to adjust coordinates.');
      map.setView([lat, lng], map.getZoom());
      return;
    }

    // Customer location marker + optional radius circle
    const userMarker = L.marker([centerLat, centerLng], {
      icon: createPinIcon('#16A34A', 'You'),
    }).addTo(group);
    userMarker.bindPopup('<strong>Your Selected Location</strong>');

    if (radiusKm && radiusKm > 0) {
      L.circle([centerLat, centerLng], {
        radius: radiusKm * 1000,
        color: '#16A34A',
        fillColor: '#16A34A',
        fillOpacity: 0.08,
        weight: 1.5,
      }).addTo(group);
    }

    const markersById = new Map<string, L.Marker>();
    for (const shop of shops) {
      const marker = L.marker([shop.lat, shop.lng], {
        icon: createPinIcon('#FF8A00', '₹'),
      }).addTo(group);
      const distText =
        typeof shop.distanceKm === 'number' ? `<br/><span>${shop.distanceKm} km away</span>` : '';
      marker.bindPopup(
        `<div style="min-width:160px">
          <strong style="color:#0f172a">${shop.shopName}</strong><br/>
          <span style="font-size:12px;color:#475569">${shop.address}</span>${distText}
        </div>`
      );
      markersById.set(shop.id, marker);
    }

    if (focusedShopId && markersById.has(focusedShopId)) {
      const target = markersById.get(focusedShopId)!;
      const pos = target.getLatLng();
      map.setView([pos.lat, pos.lng], 15, { animate: true });
      target.openPopup();
    } else {
      map.setView([centerLat, centerLng], radiusKm && radiusKm >= 15 ? 11 : 13, {
        animate: true,
      });
    }
  }, [centerLat, centerLng, radiusKm, shops, focusedShopId, pickMode, pickedLat, pickedLng]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-2xl border border-slate-200 overflow-hidden bg-slate-100`}
    />
  );
}
