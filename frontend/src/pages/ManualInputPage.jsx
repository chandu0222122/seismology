import React, { useState } from 'react';
import { AlertTriangle, Calculator, CheckCircle2, Keyboard, Sparkles } from 'lucide-react';
import { runAnalysis, validateManualMagnitudes } from '../api/client';

export default function ManualInputPage({
  params,
  onUpdateParams,
  onDatasetLoaded,
  onAnalysisComplete,
  onNavigateTab,
}) {
  const [rawText, setRawText] = useState('5.1, 5.35, 5.6, 5.85, 6.2, 6.7, 7.1');
  const [confirmMw, setConfirmMw] = useState(true);
  const [theoreticalOnly, setTheoreticalOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const parseMagnitudeList = (text) => {
    const tokens = text
      .split(/[\s,;]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    const nums = tokens.map((t) => Number(t));
    if (nums.some((n) => !Number.isFinite(n))) {
      throw new Error('All entered magnitude values must be valid numbers.');
    }
    return nums;
  };

  const handleApplyBakerPreset = () => {
    setTheoreticalOnly(true);
    setConfirmMw(true);
    onUpdateParams({
      b_value: 1.0,
      m_min: 5.0,
      m_max: 8.0,
      magnitude_interval: 0.25,
    });
    setSuccessMsg('Loaded Baker (2013) Chapter 2, Table 2.1 validation preset (Mmin=5, Mmax=8, b=1, ΔM=0.25).');
    setError('');
  };

  const handleRunManual = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMsg('');

    try {
      let records = [];
      let obsMin = null;
      let obsMax = null;

      if (!theoreticalOnly) {
        const mags = parseMagnitudeList(rawText);
        const validated = await validateManualMagnitudes(mags, confirmMw);
        records = validated.records;
        obsMin = validated.observed_min_mag;
        obsMax = validated.observed_max_mag;

        onDatasetLoaded({
          records,
          hasGeo: false,
          observedMin: obsMin,
          observedMax: obsMax,
          mwConfirmed: confirmMw,
          sourceLabel: `Manual Mw Input (${records.length} magnitudes)`,
          parseResult: null,
        });
      }

      const result = await runAnalysis({
        records,
        b_value: Number(params.b_value),
        m_min: Number(params.m_min),
        m_max: Number(params.m_max),
        magnitude_interval: Number(params.magnitude_interval),
        magnitude_scale_confirmed_mw: confirmMw,
        total_earthquake_records: records.length,
        theoretical_only: theoreticalOnly,
      });

      onAnalysisComplete(result);
      setSuccessMsg(
        `Calculation complete! Total discrete probability = ${result.summary.total_probability.toFixed(6)}.`
      );
      onNavigateTab('results');
    } catch (err) {
      setError(err.message || 'Manual calculation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="scientific-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400">
            <Keyboard className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-navy-900 dark:text-white">
              Manual Magnitude Input &amp; Quick Analysis
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Enter multiple earthquake magnitudes (M<sub>w</sub>) directly alongside Gutenberg-Richter parameters.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleApplyBakerPreset}
          className="btn-secondary text-xs"
        >
          <Sparkles className="w-3.5 h-3.5 text-teal-600" />
          <span>Baker (2013) Table 2.1 Preset</span>
        </button>
      </div>

      <form onSubmit={handleRunManual} className="scientific-card p-6 space-y-5">
        <div className="flex items-center justify-between">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={theoreticalOnly}
              onChange={(e) => setTheoreticalOnly(e.target.checked)}
              className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <span>Theoretical Gutenberg-Richter curves &amp; interval table only (no observed magnitudes)</span>
          </label>
        </div>

        {!theoreticalOnly && (
          <div>
            <label className="block text-sm font-semibold text-navy-900 dark:text-white mb-1.5">
              Earthquake Magnitudes (M<sub>w</sub>)
            </label>
            <textarea
              rows={4}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Enter M_w values separated by commas, spaces, or new lines (e.g. 5.1, 5.4, 5.8, 6.2)"
              className="input-field font-mono"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Accepts comma, space, semicolon, or newline-separated Moment Magnitude (M<sub>w</sub>) values.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              b-value (b &gt; 0)
            </label>
            <input
              type="number"
              step="any"
              min="0.0001"
              value={params.b_value}
              onChange={(e) => onUpdateParams({ b_value: e.target.value })}
              className="input-field font-mono"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Minimum Magnitude (M<sub>min</sub>)
            </label>
            <input
              type="number"
              step="any"
              value={params.m_min}
              onChange={(e) => onUpdateParams({ m_min: e.target.value })}
              className="input-field font-mono"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Maximum Magnitude (M<sub>max</sub>)
            </label>
            <input
              type="number"
              step="any"
              value={params.m_max}
              onChange={(e) => onUpdateParams({ m_max: e.target.value })}
              className="input-field font-mono"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Magnitude Interval (ΔM)
            </label>
            <input
              type="number"
              step="any"
              min="0.001"
              value={params.magnitude_interval}
              onChange={(e) => onUpdateParams({ magnitude_interval: e.target.value })}
              className="input-field font-mono"
              required
            />
          </div>
        </div>

        <label className="flex items-start gap-2.5 p-3 rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50/50 dark:bg-teal-950/30 cursor-pointer">
          <input
            type="checkbox"
            checked={confirmMw}
            onChange={(e) => setConfirmMw(e.target.checked)}
            className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
          />
          <span className="text-xs text-navy-900 dark:text-slate-200 font-medium">
            I confirm these magnitude values represent Moment Magnitude (M<sub>w</sub>).
          </span>
        </label>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-3">
          <button type="submit" disabled={loading} className="btn-primary">
            <Calculator className="w-4 h-4" />
            <span>{loading ? 'Calculating...' : 'Calculate PDF'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
