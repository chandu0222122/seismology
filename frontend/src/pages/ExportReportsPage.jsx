import React, { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Download,
  FileSpreadsheet,
  FileText,
  Table,
} from 'lucide-react';
import { downloadFilteredDataset, downloadResultsExport } from '../api/client';

export default function ExportReportsPage({
  analysis,
  datasetState,
  locationState,
  onNavigateTab,
}) {
  const [busyKey, setBusyKey] = useState('');
  const [error, setError] = useState('');

  const filteredRecords = locationState.applied
    ? locationState.filteredRecords
    : datasetState.records;

  const runDownload = async (key, fn) => {
    setBusyKey(key);
    setError('');
    try {
      await fn();
    } catch (err) {
      setError(err.message || 'Export failed.');
    } finally {
      setBusyKey('');
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="scientific-card p-5">
        <h2 className="text-lg font-bold text-navy-900 dark:text-white">
          Export Datasets, Results &amp; Scientific PDF Report
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
          Download filtered earthquake catalogues, multi-sheet Excel workbooks, CSV calculation tables,
          high-resolution PNG figures, and a complete PDF report including parameters, equations, charts,
          results, and UTC analysis timestamp.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Complete PDF Report */}
        <div className="scientific-card p-5 flex flex-col justify-between space-y-4 border-t-4 border-t-navy-900 dark:border-t-teal-500">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-navy-900 dark:text-white font-bold">
              <FileText className="w-5 h-5 text-teal-600" />
              <span>Complete Analysis Report (PDF)</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Publication-ready PDF report containing input parameters, Baker (2013) equations, embedded
              PDF/CDF/Gutenberg-Richter figures, discrete interval probabilities, record results, and UTC timestamp.
            </p>
          </div>
          <button
            type="button"
            disabled={!analysis || busyKey === 'pdf'}
            onClick={() => runDownload('pdf', () => downloadResultsExport('pdf', analysis))}
            className="btn-primary w-full"
          >
            <Download className="w-4 h-4" />
            <span>{busyKey === 'pdf' ? 'Generating PDF Report...' : 'Download PDF Report'}</span>
          </button>
        </div>

        {/* Excel Results */}
        <div className="scientific-card p-5 flex flex-col justify-between space-y-4 border-t-4 border-t-teal-600">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-navy-900 dark:text-white font-bold">
              <FileSpreadsheet className="w-5 h-5 text-teal-600" />
              <span>Calculated Results Workbook (Excel .xlsx)</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Four-sheet OpenPyXL workbook containing Summary Parameters, Interval Probabilities,
              Per-Event PDF/CDF values, and Theoretical Curves.
            </p>
          </div>
          <button
            type="button"
            disabled={!analysis || busyKey === 'xlsx'}
            onClick={() => runDownload('xlsx', () => downloadResultsExport('xlsx', analysis))}
            className="btn-teal w-full"
          >
            <Download className="w-4 h-4" />
            <span>{busyKey === 'xlsx' ? 'Exporting Excel...' : 'Download Results (.xlsx)'}</span>
          </button>
        </div>

        {/* CSV Results */}
        <div className="scientific-card p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-navy-900 dark:text-white font-bold">
              <Table className="w-5 h-5 text-sky-600" />
              <span>Calculated Results Table (CSV)</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Machine-readable CSV containing calculated Bounded PDF, Bounded CDF, and Unbounded PDF values for
              each earthquake record (or interval probabilities in theoretical mode).
            </p>
          </div>
          <button
            type="button"
            disabled={!analysis || busyKey === 'csv'}
            onClick={() => runDownload('csv', () => downloadResultsExport('csv', analysis))}
            className="btn-secondary w-full"
          >
            <Download className="w-4 h-4 text-teal-600" />
            <span>{busyKey === 'csv' ? 'Exporting CSV...' : 'Download Results (.csv)'}</span>
          </button>
        </div>

        {/* Filtered Earthquake Dataset */}
        <div className="scientific-card p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-navy-900 dark:text-white font-bold">
              <FileSpreadsheet className="w-5 h-5 text-amber-600" />
              <span>Filtered Earthquake Dataset</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Download the active filtered earthquake catalogue ({filteredRecords.length} records) with
              Haversine site distances and GMT/UTC timestamps.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={!filteredRecords.length || busyKey === 'filt-csv'}
              onClick={() =>
                runDownload('filt-csv', () => downloadFilteredDataset('csv', filteredRecords))
              }
              className="btn-secondary text-xs"
            >
              <Download className="w-3.5 h-3.5 text-teal-600" />
              <span>Filtered CSV</span>
            </button>
            <button
              type="button"
              disabled={!filteredRecords.length || busyKey === 'filt-xlsx'}
              onClick={() =>
                runDownload('filt-xlsx', () => downloadFilteredDataset('xlsx', filteredRecords))
              }
              className="btn-secondary text-xs"
            >
              <Download className="w-3.5 h-3.5 text-teal-600" />
              <span>Filtered Excel</span>
            </button>
          </div>
        </div>
      </div>

      {/* PNG Graph Export Reminder */}
      <div className="scientific-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <BarChart3 className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-navy-900 dark:text-white">
              Individual Graph PNG Exports
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Every Plotly figure in the Graphs and Visualization tab includes a dedicated PNG download button
              (2x retina resolution).
            </p>
          </div>
        </div>
        <button type="button" onClick={() => onNavigateTab('graphs')} className="btn-secondary text-xs">
          Open Graphs &amp; Visualization
        </button>
      </div>
    </div>
  );
}
