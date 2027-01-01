import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  RefreshCw,
  UploadCloud,
} from 'lucide-react';
import { downloadSampleDataset, uploadAndParseFile } from '../api/client';

const CANONICAL_FIELDS = [
  { key: 'latitude', label: 'Latitude', required: false },
  { key: 'longitude', label: 'Longitude', required: false },
  { key: 'year', label: 'Year (≥ 2000)', required: false },
  { key: 'month', label: 'Month', required: false },
  { key: 'day', label: 'Day', required: false },
  { key: 'magnitude', label: 'Magnitude (Mw)', required: true },
  { key: 'depth', label: 'Depth (km)', required: false },
  { key: 'hour', label: 'Hour (UTC)', required: false },
  { key: 'minute', label: 'Minute (UTC)', required: false },
  { key: 'second', label: 'Second (UTC)', required: false },
];

export default function UploadDatasetPage({
  datasetState,
  onDatasetLoaded,
  onConfirmMwChange,
  onNavigateTab,
}) {
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [parseResult, setParseResult] = useState(datasetState.parseResult || null);
  const [mapping, setMapping] = useState(datasetState.parseResult?.mapping_used || {});
  const [confirmMw, setConfirmMw] = useState(datasetState.mwConfirmed || false);

  const handleFileProcess = async (file, customMapping = null, mwFlag = confirmMw) => {
    if (!file) return;
    setSelectedFile(file);
    setLoading(true);
    setError('');
    try {
      const result = await uploadAndParseFile(file, customMapping, mwFlag);
      setParseResult(result);
      setMapping(result.mapping_used);
      const effectiveMw = Boolean(mwFlag || result.magnitude_scale_confirmed);
      setConfirmMw(effectiveMw);
      onDatasetLoaded({
        records: result.records,
        hasGeo: result.has_geographical_data,
        observedMin: result.observed_min_mag,
        observedMax: result.observed_max_mag,
        mwConfirmed: effectiveMw,
        sourceLabel: `Uploaded file: ${result.filename} (${result.valid_rows} valid records)`,
        parseResult: result,
      });
    } catch (err) {
      setError(err.message || 'Failed to parse uploaded file.');
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const handleApplyMapping = () => {
    if (!selectedFile) {
      setError('Re-upload the file to apply a custom column mapping.');
      return;
    }
    handleFileProcess(selectedFile, mapping, confirmMw);
  };

  const handleToggleMw = (checked) => {
    setConfirmMw(checked);
    onConfirmMwChange(checked);
  };

  return (
    <div className="space-y-6">
      {/* Top Info & Official Portal */}
      <div className="scientific-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-navy-900 dark:text-white">
            Upload Earthquake Catalogue
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Supports <span className="font-semibold">.xlsx, .csv, and .txt</span> files with columns:{' '}
            <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
              Latitude | Longitude | Year | Month | Day | Magnitude | Depth | Hour | Minute | Second
            </code>{' '}
            (2000–latest, GMT/UTC).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="https://seismo.gov.in/data-portal/"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary text-xs"
          >
            <span>NCS India Data Portal</span>
            <ExternalLink className="w-3.5 h-3.5 text-teal-600" />
          </a>
        </div>
      </div>

      {/* Synthetic Sample Downloads + Drag-and-Drop Zone */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 scientific-card p-5">
          <div
            onDragEnter={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setDragActive(false);
            }}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
              dragActive
                ? 'border-teal-500 bg-teal-50/70 dark:bg-teal-950/30'
                : 'border-slate-300 dark:border-slate-700 hover:border-teal-500 hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,.txt"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) handleFileProcess(e.target.files[0]);
              }}
            />
            <div className="w-12 h-12 mx-auto rounded-full bg-teal-50 dark:bg-teal-950 flex items-center justify-center mb-3">
              <UploadCloud className="w-6 h-6 text-teal-600 dark:text-teal-400" />
            </div>
            <p className="text-sm font-semibold text-navy-900 dark:text-white">
              {loading
                ? 'Parsing and validating earthquake catalogue...'
                : 'Drag and drop your earthquake file here, or click to browse'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Accepted formats: Excel (.xlsx), Comma-Separated (.csv), Tab/Delimiter Text (.txt)
            </p>
            {selectedFile && (
              <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-navy-50 dark:bg-slate-800 text-xs font-medium text-navy-800 dark:text-slate-200">
                <FileSpreadsheet className="w-3.5 h-3.5 text-teal-600" />
                <span>{selectedFile.name}</span>
              </div>
            )}
          </div>

          {error && (
            <div className="mt-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Sample Datasets Card */}
        <div className="scientific-card p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <span className="inline-block px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[11px] font-semibold">
              SYNTHETIC TEST DATASETS
            </span>
            <h3 className="text-sm font-bold text-navy-900 dark:text-white">
              Download Sample Dataset
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Test SeismoPDF with a synthetic 180-event M<sub>w</sub> catalogue (clearly labelled synthetic, not historical records).
            </p>
          </div>
          <div className="space-y-2">
            {[
              { fmt: 'xlsx', label: 'Download Synthetic Excel (.xlsx)' },
              { fmt: 'csv', label: 'Download Synthetic CSV (.csv)' },
              { fmt: 'txt', label: 'Download Synthetic Text (.txt)' },
            ].map((item) => (
              <button
                key={item.fmt}
                type="button"
                onClick={() => downloadSampleDataset(item.fmt)}
                className="btn-secondary w-full justify-between text-xs"
              >
                <span>{item.label}</span>
                <Download className="w-3.5 h-3.5 text-teal-600" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Explicit Mw Confirmation & Validation Results */}
      {parseResult && (
        <>
          <div className="scientific-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-navy-900 dark:text-white">
                  Dataset Validation &amp; Magnitude Scale Verification
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  File: <span className="font-medium">{parseResult.filename}</span> ({parseResult.file_type.toUpperCase()})
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-xs font-medium">
                  Total Rows: <strong>{parseResult.total_rows}</strong>
                </span>
                <span className="px-2.5 py-1 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 text-xs font-medium">
                  Valid Rows: <strong>{parseResult.valid_rows}</strong>
                </span>
                <span
                  className={`px-2.5 py-1 rounded-md text-xs font-medium ${
                    parseResult.invalid_rows > 0
                      ? 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300'
                      : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  Invalid Rows: <strong>{parseResult.invalid_rows}</strong>
                </span>
              </div>
            </div>

            {parseResult.detected_scale_column && (
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
                Detected scale column <strong>{parseResult.detected_scale_column}</strong> with values:{' '}
                <code className="font-mono">{parseResult.detected_scale_values.join(', ')}</code>. Non-M<sub>w</sub> rows
                are automatically flagged and excluded.
              </div>
            )}

            <label className="flex items-start gap-2.5 p-3.5 rounded-lg border border-teal-200 dark:border-teal-800/80 bg-teal-50/50 dark:bg-teal-950/30 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmMw}
                onChange={(e) => handleToggleMw(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <span className="text-xs sm:text-sm text-navy-900 dark:text-slate-100 font-medium">
                I confirm that all valid magnitude values in this dataset are Moment Magnitude (M<sub>w</sub>).
                Other scales (M<sub>L</sub>, m<sub>b</sub>, M<sub>s</sub>) must not be silently treated as M<sub>w</sub>.
              </span>
            </label>

            {/* Column Mapping */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-navy-900 dark:text-white">
                  Automatic Detection &amp; Manual Column Mapping
                </h4>
                {selectedFile && (
                  <button
                    type="button"
                    onClick={handleApplyMapping}
                    disabled={loading}
                    className="btn-secondary text-xs"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    <span>Apply Mapping &amp; Re-validate</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {CANONICAL_FIELDS.map((field) => (
                  <div key={field.key}>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      {field.label} {field.required && <span className="text-red-500">*</span>}
                    </label>
                    <select
                      value={mapping[field.key] || ''}
                      onChange={(e) =>
                        setMapping((prev) => ({
                          ...prev,
                          [field.key]: e.target.value || null,
                        }))
                      }
                      className="input-field text-xs py-1.5"
                    >
                      <option value="">-- Not Mapped --</option>
                      {parseResult.raw_columns.map((col) => (
                        <option key={col} value={col}>
                          {col}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* Next Step Action */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                {confirmMw && parseResult.valid_rows > 0 ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-teal-600" />
                    <span>
                      Ready for analysis! Observed range:{' '}
                      <strong>
                        M<sub>w</sub> {parseResult.observed_min_mag?.toFixed(2)} – {parseResult.observed_max_mag?.toFixed(2)}
                      </strong>
                    </span>
                  </>
                ) : (
                  <span>Confirm M<sub>w</sub> scale above to proceed with calculations.</span>
                )}
              </div>

              <div className="flex gap-2">
                {parseResult.has_geographical_data && (
                  <button
                    type="button"
                    disabled={!confirmMw || parseResult.valid_rows === 0}
                    onClick={() => onNavigateTab('location')}
                    className="btn-teal text-xs"
                  >
                    <span>Step 3: Site Location &amp; Radius</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  disabled={!confirmMw || parseResult.valid_rows === 0}
                  onClick={() => onNavigateTab('analysis')}
                  className="btn-primary text-xs"
                >
                  <span>Go to Probability Analysis</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Validation Errors Table */}
          {parseResult.validation_errors.length > 0 && (
            <div className="scientific-card p-5 space-y-3">
              <h4 className="text-sm font-bold text-red-700 dark:text-red-400">
                Validation Issues ({parseResult.invalid_rows} rows excluded)
              </h4>
              <div className="overflow-x-auto max-h-60 border border-slate-200 dark:border-slate-800 rounded-lg">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 sticky top-0">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Row #</th>
                      <th className="px-3 py-2 font-semibold">Validation Error</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {parseResult.validation_errors.map((errItem, i) => (
                      <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="px-3 py-2 font-mono">{errItem.row_number}</td>
                        <td className="px-3 py-2 text-red-700 dark:text-red-300">{errItem.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Data Preview Table */}
          <div className="scientific-card p-5 space-y-3">
            <h4 className="text-sm font-bold text-navy-900 dark:text-white">
              Raw Dataset Preview (First {parseResult.preview_rows.length} rows)
            </h4>
            <div className="overflow-x-auto max-h-72 border border-slate-200 dark:border-slate-800 rounded-lg">
              <table className="w-full text-xs text-left">
                <thead className="bg-navy-900 text-white sticky top-0">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    {parseResult.raw_columns.map((col) => (
                      <th key={col} className="px-3 py-2 whitespace-nowrap font-medium">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {parseResult.preview_rows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-3 py-1.5 font-mono text-slate-500">{idx + 1}</td>
                      {parseResult.raw_columns.map((col) => (
                        <td key={col} className="px-3 py-1.5 whitespace-nowrap font-mono">
                          {row[col] !== null && row[col] !== undefined ? String(row[col]) : '-'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
