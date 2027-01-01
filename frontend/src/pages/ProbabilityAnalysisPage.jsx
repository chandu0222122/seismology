import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  CheckCircle2,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { runAnalysis } from '../api/client';
import KatexFormula from '../components/KatexFormula';

export default function ProbabilityAnalysisPage({
  datasetState,
  locationState,
  params,
  onUpdateParams,
  analysis,
  onAnalysisComplete,
  onNavigateTab,
}) {
  const [theoreticalOnly, setTheoreticalOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const activeRecords = locationState.applied
    ? locationState.filteredRecords
    : datasetState.records;

  const suggestedMin = locationState.applied
    ? locationState.observedMin
    : datasetState.observedMin;
  const suggestedMax = locationState.applied
    ? locationState.observedMax
    : datasetState.observedMax;

  const handleUseObservedBounds = () => {
    if (suggestedMin !== null && suggestedMax !== null) {
      const mMin = Number(Math.floor(suggestedMin * 10) / 10);
      const mMax = Number(Math.ceil(suggestedMax * 10) / 10);
      onUpdateParams({
        m_min: mMin,
        m_max: mMax > mMin ? mMax : Number((mMin + 0.5).toFixed(2)),
      });
    }
  };

  const handleLoadBakerValidation = () => {
    setTheoreticalOnly(true);
    onUpdateParams({
      b_value: 1.0,
      m_min: 5.0,
      m_max: 8.0,
      magnitude_interval: 0.25,
    });
  };

  const handleCalculate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const resp = await runAnalysis({
        records: theoreticalOnly ? [] : activeRecords,
        b_value: Number(params.b_value),
        m_min: Number(params.m_min),
        m_max: Number(params.m_max),
        magnitude_interval: Number(params.magnitude_interval),
        magnitude_scale_confirmed_mw: theoreticalOnly ? true : datasetState.mwConfirmed,
        total_earthquake_records: theoreticalOnly ? 0 : datasetState.records.length,
        selected_radius_km: locationState.applied ? locationState.radiusKm : null,
        site_latitude: locationState.applied ? locationState.siteLat : null,
        site_longitude: locationState.applied ? locationState.siteLon : null,
        theoretical_only: theoreticalOnly,
      });
      onAnalysisComplete(resp);
    } catch (err) {
      setError(err.message || 'Calculation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="scientific-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-lg bg-navy-50 dark:bg-navy-900 text-navy-900 dark:text-teal-400">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-navy-900 dark:text-white">
              Gutenberg-Richter Probability Analysis Configuration
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Configure the Gutenberg-Richter b-value, magnitude bounds (M<sub>min</sub>, M<sub>max</sub>), and interval ΔM.
              All calculations execute on the Python SciPy/NumPy backend.
            </p>
          </div>
        </div>

        <button type="button" onClick={handleLoadBakerValidation} className="btn-secondary text-xs">
          <Sparkles className="w-3.5 h-3.5 text-teal-600" />
          <span>Baker (2013) Table 2.1 Test Case</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleCalculate} className="lg:col-span-7 scientific-card p-6 space-y-5">
          {/* Dataset Summary Strip */}
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              Active Records:{' '}
              <strong className="text-navy-900 dark:text-white">
                {theoreticalOnly ? '0 (Theoretical Model Mode)' : activeRecords.length}
              </strong>
              {suggestedMin !== null && suggestedMax !== null && !theoreticalOnly && (
                <span className="ml-2 text-slate-500 dark:text-slate-400">
                  (Observed M<sub>w</sub>: {suggestedMin.toFixed(2)} to {suggestedMax.toFixed(2)})
                </span>
              )}
            </div>
            {suggestedMin !== null && suggestedMax !== null && (
              <button
                type="button"
                onClick={handleUseObservedBounds}
                className="text-teal-700 dark:text-teal-400 font-semibold hover:underline"
              >
                Use Observed Min/Max Bounds
              </button>
            )}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={theoreticalOnly}
              onChange={(e) => setTheoreticalOnly(e.target.checked)}
              className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <span>Run theoretical distribution only (without empirical records)</span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Gutenberg-Richter b-value (b &gt; 0)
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
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Manually editable; typically ~0.8 to 1.2 globally.
              </p>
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
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Discrete bin width for P(M<sub>j</sub>) = F(M<sub>j+1</sub>) − F(M<sub>j</sub>).
              </p>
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
                Maximum Magnitude (M<sub>max</sub> &gt; M<sub>min</sub>)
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
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button type="submit" disabled={loading} className="btn-primary">
              <Calculator className="w-4 h-4" />
              <span>{loading ? 'Calculating PDF & CDF...' : 'Calculate PDF'}</span>
            </button>

            {analysis && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateTab('results')}
                  className="btn-teal text-xs"
                >
                  <span>View Results</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('graphs')}
                  className="btn-secondary text-xs"
                >
                  <span>View Graphs</span>
                </button>
              </div>
            )}
          </div>
        </form>

        {/* Live Equations & Normalization Verification */}
        <div className="lg:col-span-5 space-y-4">
          <div className="scientific-card p-5 space-y-3">
            <h3 className="text-sm font-bold text-navy-900 dark:text-white">
              Active Bounded Distribution Equations
            </h3>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Bounded PDF</div>
              <KatexFormula
                tex={String.raw`f(m) = \frac{b \ln(10)\,10^{-b(m - M_{\min})}}{1 - 10^{-b(M_{\max} - M_{\min})}}`}
              />
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Bounded CDF</div>
              <KatexFormula
                tex={String.raw`F(m) = \frac{1 - 10^{-b(m - M_{\min})}}{1 - 10^{-b(M_{\max} - M_{\min})}}`}
              />
            </div>
          </div>

          {analysis && (
            <div className="scientific-card p-5 border-l-4 border-l-teal-500 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-teal-800 dark:text-teal-300">
                <CheckCircle2 className="w-4 h-4" />
                <span>Normalization &amp; Integral Verified</span>
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1 font-mono">
                <div>∑ P(Mj) = {analysis.summary.total_probability.toFixed(8)}</div>
                <div>∫ f(m) dm = {analysis.summary.numerical_integral_pdf.toFixed(8)}</div>
                <div>Eligible Events = {analysis.summary.eligible_earthquakes}</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
