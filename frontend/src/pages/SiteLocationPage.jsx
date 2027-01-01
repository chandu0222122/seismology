import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  Filter,
  MapPin,
  RotateCcw,
} from 'lucide-react';
import { filterByLocation } from '../api/client';
import MapView from '../components/MapView';

const RADIUS_PRESETS = [100, 300, 500];

export default function SiteLocationPage({
  datasetState,
  locationState,
  onLocationUpdated,
  onResetFilter,
  onNavigateTab,
}) {
  const [siteLat, setSiteLat] = useState(locationState.siteLat ?? 28.6139);
  const [siteLon, setSiteLon] = useState(locationState.siteLon ?? 77.209);
  const [radiusKm, setRadiusKm] = useState(locationState.radiusKm ?? 300);
  const [isCustomRadius, setIsCustomRadius] = useState(
    !RADIUS_PRESETS.includes(locationState.radiusKm ?? 300)
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const allRecords = locationState.allWithDistance || datasetState.records;
  const filteredRecords = locationState.filteredRecords || [];

  const handleApplyFilter = async (e) => {
    if (e) e.preventDefault();
    if (!datasetState.records.length) {
      setError('Upload an earthquake dataset with Latitude and Longitude first.');
      return;
    }
    if (!datasetState.hasGeo) {
      setError('Current dataset does not contain Latitude/Longitude coordinates.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const resp = await filterByLocation(datasetState.records, siteLat, siteLon, radiusKm);
      onLocationUpdated({
        siteLat: resp.site_latitude,
        siteLon: resp.site_longitude,
        radiusKm: resp.radius_km,
        allWithDistance: resp.all_records_with_distance,
        filteredRecords: resp.filtered_records,
        observedMin: resp.observed_min_mag,
        observedMax: resp.observed_max_mag,
        applied: true,
      });
    } catch (err) {
      setError(err.message || 'Failed to apply Haversine filter.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="scientific-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-navy-900 dark:text-white">
              Site Location &amp; Haversine Geographical Filter
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Enter site coordinates or click directly on the OpenStreetMap below, choose a search radius, and filter epicentres.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <div className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800">
            Total Catalogue: <strong>{datasetState.records.length}</strong>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300">
            Within Radius:{' '}
            <strong>
              {locationState.applied ? filteredRecords.length : 'Not Filtered'}
            </strong>
          </div>
        </div>
      </div>

      {/* Controls + Map Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleApplyFilter} className="lg:col-span-4 scientific-card p-5 space-y-4 h-fit">
          <div className="flex items-center gap-2 text-sm font-bold text-navy-900 dark:text-white">
            <Compass className="w-4 h-4 text-teal-600" />
            <span>Site Coordinates &amp; Radius</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Site Latitude (°)
              </label>
              <input
                type="number"
                step="any"
                min="-90"
                max="90"
                value={siteLat}
                onChange={(e) => setSiteLat(Number(e.target.value))}
                className="input-field font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Site Longitude (°)
              </label>
              <input
                type="number"
                step="any"
                min="-180"
                max="180"
                value={siteLon}
                onChange={(e) => setSiteLon(Number(e.target.value))}
                className="input-field font-mono"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Search Radius (km)
            </label>
            <div className="grid grid-cols-4 gap-2 mb-2.5">
              {RADIUS_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setIsCustomRadius(false);
                    setRadiusKm(preset);
                  }}
                  className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-colors ${
                    !isCustomRadius && Number(radiusKm) === preset
                      ? 'bg-navy-900 text-white border-navy-900 dark:bg-teal-600 dark:border-teal-600'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {preset} km
                </button>
              ))}
              <button
                type="button"
                onClick={() => setIsCustomRadius(true)}
                className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-colors ${
                  isCustomRadius
                    ? 'bg-navy-900 text-white border-navy-900 dark:bg-teal-600 dark:border-teal-600'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-50'
                }`}
              >
                Custom
              </button>
            </div>

            <input
              type="number"
              step="any"
              min="0.1"
              max="20000"
              value={radiusKm}
              onChange={(e) => {
                setIsCustomRadius(true);
                setRadiusKm(Number(e.target.value));
              }}
              className="input-field font-mono"
              placeholder="Custom radius in km"
              required
            />
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {locationState.applied && (
            <div className="p-3 rounded-lg bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-xs text-teal-900 dark:text-teal-200 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-teal-600" />
                <span>Haversine Filter Active</span>
              </div>
              <div>
                <strong>{filteredRecords.length}</strong> of <strong>{datasetState.records.length}</strong> earthquakes
                within <strong>{locationState.radiusKm} km</strong>.
              </div>
              {locationState.observedMin !== null && (
                <div>
                  Observed M<sub>w</sub> range: {locationState.observedMin.toFixed(2)} –{' '}
                  {locationState.observedMax.toFixed(2)}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col gap-2 pt-1">
            <button
              type="submit"
              disabled={loading || !datasetState.records.length || !datasetState.hasGeo}
              className="btn-primary w-full"
            >
              <Filter className="w-4 h-4" />
              <span>{loading ? 'Filtering...' : 'Filter Earthquakes by Radius'}</span>
            </button>

            {locationState.applied && (
              <button
                type="button"
                onClick={onResetFilter}
                className="btn-secondary w-full text-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Geographical Filter</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigateTab('analysis')}
              className="btn-teal w-full"
            >
              <span>Step 5: Probability Analysis</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>

        <div className="lg:col-span-8">
          <MapView
            siteLat={Number(siteLat) || 28.6139}
            siteLon={Number(siteLon) || 77.209}
            radiusKm={Number(radiusKm) || 300}
            allRecords={allRecords}
            filteredRecords={locationState.applied ? filteredRecords : []}
            onSelectSite={(lat, lon) => {
              setSiteLat(lat);
              setSiteLon(lon);
            }}
            interactive={true}
            heightClass="h-[480px]"
          />
        </div>
      </div>
    </div>
  );
}
