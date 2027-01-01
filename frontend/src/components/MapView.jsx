import React, { useEffect } from 'react';
import {
  Circle,
  CircleMarker,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';

// Fix default Leaflet marker icon paths in Vite bundles
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

function MapClickHandler({ onSelectSite, interactive }) {
  useMapEvents({
    click(e) {
      if (interactive && onSelectSite) {
        onSelectSite(Number(e.latlng.lat.toFixed(4)), Number(e.latlng.lng.toFixed(4)));
      }
    },
  });
  return null;
}

function MapRecenter({ lat, lon }) {
  const map = useMap();
  useEffect(() => {
    if (Number.isFinite(lat) && Number.isFinite(lon)) {
      map.setView([lat, lon], map.getZoom(), { animate: true });
    }
  }, [lat, lon, map]);
  return null;
}

function magnitudeColor(mag) {
  if (mag >= 6.5) return '#dc2626'; // red-600
  if (mag >= 5.5) return '#ea580c'; // orange-600
  if (mag >= 4.5) return '#d97706'; // amber-600
  if (mag >= 3.5) return '#0d9488'; // teal-600
  return '#0284c7'; // sky-600
}

function magnitudeRadius(mag) {
  return Math.max(4, Math.min(18, (mag - 2.0) * 3.0));
}

export default function MapView({
  siteLat = 28.6139,
  siteLon = 77.209,
  radiusKm = 300,
  allRecords = [],
  filteredRecords = [],
  onSelectSite = null,
  interactive = true,
  heightClass = 'h-[430px]',
}) {
  const filteredSet = new Set(
    filteredRecords.map((r) => `${r.serial_number}-${r.latitude}-${r.longitude}-${r.magnitude}`)
  );

  const geoRecords = allRecords.filter(
    (r) => r.latitude !== null && r.latitude !== undefined && r.longitude !== null && r.longitude !== undefined
  );

  return (
    <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm">
      <MapContainer
        center={[siteLat, siteLon]}
        zoom={6}
        scrollWheelZoom={true}
        className={`w-full ${heightClass}`}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapClickHandler onSelectSite={onSelectSite} interactive={interactive} />
        <MapRecenter lat={siteLat} lon={siteLon} />

        {/* Selected Site Marker */}
        <Marker position={[siteLat, siteLon]}>
          <Popup>
            <div className="text-xs space-y-1">
              <div className="font-semibold text-navy-900">Selected Analysis Site</div>
              <div>Lat: {siteLat.toFixed(4)}°, Lon: {siteLon.toFixed(4)}°</div>
              <div>Search Radius: {radiusKm} km</div>
            </div>
          </Popup>
        </Marker>

        {/* Circular Radius Boundary */}
        {radiusKm > 0 && (
          <Circle
            center={[siteLat, siteLon]}
            radius={radiusKm * 1000}
            pathOptions={{
              color: '#0d9488',
              fillColor: '#14b8a6',
              fillOpacity: 0.08,
              weight: 2,
              dashArray: '6 4',
            }}
          />
        )}

        {/* Earthquake Epicentre Markers */}
        {geoRecords.map((eq, idx) => {
          const key = `${eq.serial_number}-${eq.latitude}-${eq.longitude}-${eq.magnitude}`;
          const isInside = filteredRecords.length === 0 ? true : filteredSet.has(key);
          const color = magnitudeColor(eq.magnitude);
          return (
            <CircleMarker
              key={`${key}-${idx}`}
              center={[eq.latitude, eq.longitude]}
              radius={magnitudeRadius(eq.magnitude)}
              pathOptions={{
                color: isInside ? '#0f2942' : '#94a3b8',
                weight: isInside ? 1.2 : 0.8,
                fillColor: isInside ? color : '#cbd5e1',
                fillOpacity: isInside ? 0.82 : 0.35,
              }}
            >
              <Popup>
                <div className="text-xs space-y-1 min-w-[175px]">
                  <div className="font-semibold text-navy-900 border-b border-slate-200 pb-1">
                    Earthquake #{eq.serial_number ?? idx + 1} — Mw {eq.magnitude.toFixed(2)}
                  </div>
                  <div><span className="font-medium">UTC Time:</span> {eq.datetime_utc || 'N/A'}</div>
                  <div><span className="font-medium">Epicentre:</span> {eq.latitude.toFixed(4)}°, {eq.longitude.toFixed(4)}°</div>
                  <div><span className="font-medium">Depth:</span> {eq.depth !== null && eq.depth !== undefined ? `${eq.depth} km` : 'N/A'}</div>
                  {eq.distance_km !== null && eq.distance_km !== undefined && (
                    <div><span className="font-medium">Distance from Site:</span> {eq.distance_km.toFixed(2)} km</div>
                  )}
                  <div className={isInside ? 'text-teal-700 font-semibold' : 'text-slate-500'}>
                    {isInside ? 'Within Search Radius' : 'Outside Search Radius'}
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>

      {/* Magnitude Legend Overlay */}
      <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-medium text-slate-600 dark:text-slate-300">Magnitude Scale (Mw):</span>
          {[
            { label: '< 3.5', color: '#0284c7' },
            { label: '3.5 – 4.5', color: '#0d9488' },
            { label: '4.5 – 5.5', color: '#d97706' },
            { label: '5.5 – 6.5', color: '#ea580c' },
            { label: '≥ 6.5', color: '#dc2626' },
          ].map((item) => (
            <span key={item.label} className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <span
                className="w-2.5 h-2.5 rounded-full inline-block"
                style={{ backgroundColor: item.color }}
              />
              {item.label}
            </span>
          ))}
        </div>
        {interactive && (
          <span className="text-slate-500 dark:text-slate-400">
            Click anywhere on the map to set Site Coordinates
          </span>
        )}
      </div>
    </div>
  );
}
