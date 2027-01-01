import React from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Database,
  ExternalLink,
  FileSpreadsheet,
  Keyboard,
  MapPin,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import SummaryCards from '../components/SummaryCards';

export default function DashboardPage({
  datasetState,
  locationState,
  analysis,
  onNavigateTab,
  onLoadSyntheticSample,
  loadingSample,
}) {
  const activeRecordsCount = locationState.filteredRecords
    ? locationState.filteredRecords.length
    : datasetState.records.length;

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="scientific-card p-6 bg-gradient-to-br from-navy-900 via-navy-900 to-teal-900 text-white border-0 shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-200 text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Probabilistic Seismic Hazard Analysis • Baker (2013) Chapter 2</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Gutenberg-Richter Magnitude Probability Density Analyzer
            </h2>
            <p className="text-sm text-slate-200/90 leading-relaxed">
              Upload real earthquake catalogues (e.g., from NCS India) or enter moment magnitudes (M<sub>w</sub>) manually,
              filter epicentres by Haversine site distance, and compute bounded Gutenberg-Richter PDFs, CDFs, and discrete
              interval probabilities in Python.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateTab('upload')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-navy-950 font-semibold text-sm transition-colors shadow"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Upload Catalogue</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('manual')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium text-sm border border-white/20 transition-colors"
            >
              <Keyboard className="w-4 h-4" />
              <span>Manual Input</span>
            </button>
            <button
              type="button"
              onClick={onLoadSyntheticSample}
              disabled={loadingSample}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white text-navy-900 hover:bg-slate-100 font-semibold text-sm transition-colors disabled:opacity-60"
            >
              <Database className="w-4 h-4 text-teal-600" />
              <span>{loadingSample ? 'Loading...' : 'Load Synthetic Sample'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Scientific Disclaimer */}
      <div className="scientific-card p-4 border-l-4 border-l-amber-500 bg-amber-50/70 dark:bg-amber-950/30 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-amber-950 dark:text-amber-200 leading-relaxed">
          <span className="font-semibold">Scientific Scope Notice:</span> SeismoPDF calculates{' '}
          <span className="font-semibold">conditional earthquake magnitude probability distributions</span>{' '}
          given earthquake occurrence using Jack W. Baker&apos;s (2013) bounded Gutenberg-Richter formulation.{' '}
          <span className="font-semibold">It does NOT predict when an earthquake will occur.</span>{' '}
          Only verified Moment Magnitude (M<sub>w</sub>) values should be used; non-M<sub>w</sub> scales are never silently converted.
        </div>
      </div>

      {/* Pipeline Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="scientific-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              1. Active Dataset
            </span>
            {datasetState.records.length > 0 ? (
              <CheckCircle2 className="w-4 h-4 text-teal-600" />
            ) : (
              <AlertCircle className="w-4 h-4 text-slate-400" />
            )}
          </div>
          <div className="text-lg font-bold text-navy-900 dark:text-white">
            {datasetState.records.length > 0
              ? `${datasetState.records.length} Valid Records`
              : 'No Dataset Loaded'}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {datasetState.sourceLabel || 'Upload a .xlsx, .csv, or .txt catalogue or enter magnitudes manually.'}
          </p>
          <button
            type="button"
            onClick={() => onNavigateTab('upload')}
            className="text-xs font-semibold text-teal-700 dark:text-teal-400 inline-flex items-center gap-1 hover:underline"
          >
            <span>Go to Data Input</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="scientific-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              2. Geographical Filter
            </span>
            <MapPin className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-lg font-bold text-navy-900 dark:text-white">
            {locationState.applied
              ? `${activeRecordsCount} Within ${locationState.radiusKm} km`
              : datasetState.hasGeo
              ? 'Ready to Filter'
              : 'Optional (No Coordinates)'}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {locationState.applied
              ? `Site: ${locationState.siteLat.toFixed(3)}°, ${locationState.siteLon.toFixed(3)}°`
              : 'Filter epicentres using the Haversine distance formula on an interactive map.'}
          </p>
          <button
            type="button"
            onClick={() => onNavigateTab('location')}
            className="text-xs font-semibold text-teal-700 dark:text-teal-400 inline-flex items-center gap-1 hover:underline"
          >
            <span>Configure Site Location</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="scientific-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              3. PDF Calculation
            </span>
            <Activity className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-lg font-bold text-navy-900 dark:text-white">
            {analysis
              ? `Normalized (∑P = ${analysis.summary.total_probability.toFixed(4)})`
              : 'Pending Calculation'}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {analysis
              ? `b = ${analysis.summary.selected_b_value}, Mmin = ${analysis.summary.selected_m_min}, Mmax = ${analysis.summary.selected_m_max}`
              : 'Set b-value, Mmin, Mmax, and interval ΔM to compute bounded PDF & CDF.'}
          </p>
          <button
            type="button"
            onClick={() => onNavigateTab(analysis ? 'results' : 'analysis')}
            className="text-xs font-semibold text-teal-700 dark:text-teal-400 inline-flex items-center gap-1 hover:underline"
          >
            <span>{analysis ? 'View Results & Graphs' : 'Run Probability Analysis'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Official Data Source Card */}
      <div className="scientific-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            Official Earthquake Data Source
          </div>
          <h3 className="text-base font-bold text-navy-900 dark:text-white">
            National Center for Seismology (NCS), Ministry of Earth Sciences, India
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-2xl">
            Download verified historical earthquake catalogues (2000–present, GMT/UTC) from the official NCS Data Portal
            and upload them directly into SeismoPDF. SeismoPDF never fabricates historical earthquake records.
          </p>
        </div>
        <a
          href="https://seismo.gov.in/data-portal/"
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary shrink-0"
        >
          <span>Open NCS Data Portal</span>
          <ExternalLink className="w-4 h-4" />
        </a>
      </div>

      {/* Latest Analysis Summary if available */}
      {analysis && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-navy-900 dark:text-white">
              Latest Analysis Snapshot
            </h3>
            <div className="flex gap-2">
              <button type="button" onClick={() => onNavigateTab('graphs')} className="btn-secondary text-xs">
                View All 7 Graphs
              </button>
              <button type="button" onClick={() => onNavigateTab('export')} className="btn-teal text-xs">
                Export PDF / Excel
              </button>
            </div>
          </div>
          <SummaryCards summary={analysis.summary} />
        </div>
      )}
    </div>
  );
}
