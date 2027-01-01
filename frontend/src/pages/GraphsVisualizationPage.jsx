import React, { useMemo } from 'react';
import { BarChart3 } from 'lucide-react';
import PlotlyChart from '../components/PlotlyChart';
import MapView from '../components/MapView';

export default function GraphsVisualizationPage({
  analysis,
  datasetState,
  locationState,
  darkMode,
  onNavigateTab,
}) {
  const chartData = useMemo(() => {
    if (!analysis) return null;

    const { curves, record_results, interval_probabilities, gutenberg_richter_plot, summary } =
      analysis;

    const eligibleRecs = record_results.filter((r) => r.eligible);
    const timedRecs = record_results.filter((r) => r.datetime_utc);

    // 1. PDF Curve
    const pdfTraces = [
      {
        x: curves.magnitudes,
        y: curves.bounded_pdf,
        type: 'scatter',
        mode: 'lines',
        name: 'Theoretical Bounded GR PDF',
        line: { color: '#0f2942', width: 2.8 },
      },
      {
        x: curves.magnitudes,
        y: curves.unbounded_pdf,
        type: 'scatter',
        mode: 'lines',
        name: 'Theoretical Unbounded GR PDF',
        line: { color: '#64748b', width: 1.8, dash: 'dash' },
      },
    ];
    if (eligibleRecs.length > 0) {
      pdfTraces.push({
        x: eligibleRecs.map((r) => r.magnitude),
        y: eligibleRecs.map((r) => r.pdf_value),
        type: 'scatter',
        mode: 'markers',
        name: 'Observed Events (Evaluated on PDF)',
        marker: { color: '#0d9488', size: 7, opacity: 0.78 },
        text: eligibleRecs.map((r) => `#${r.serial_number} | Mw ${r.magnitude.toFixed(2)}`),
      });
    }

    // 2. CDF Curve
    const cdfTraces = [
      {
        x: curves.magnitudes,
        y: curves.bounded_cdf,
        type: 'scatter',
        mode: 'lines',
        name: 'Theoretical Bounded GR CDF',
        line: { color: '#0d9488', width: 2.8 },
      },
    ];
    if (eligibleRecs.length > 0) {
      cdfTraces.push({
        x: eligibleRecs.map((r) => r.magnitude),
        y: eligibleRecs.map((r) => r.cdf_value),
        type: 'scatter',
        mode: 'markers',
        name: 'Observed Events (Evaluated on CDF)',
        marker: { color: '#0f2942', size: 7, opacity: 0.78 },
        text: eligibleRecs.map((r) => `#${r.serial_number} | Mw ${r.magnitude.toFixed(2)}`),
      });
    }

    // 3. Magnitude Frequency Histogram (Observed vs Theoretical Expected Counts)
    const binLabels = interval_probabilities.map((p) => p.interval_label);
    const nEligible = summary.eligible_earthquakes;
    const histTraces = [
      {
        x: binLabels,
        y: interval_probabilities.map((p) => p.observed_count),
        type: 'bar',
        name: 'Observed Earthquake Count',
        marker: { color: '#0d9488' },
      },
      {
        x: binLabels,
        y: interval_probabilities.map((p) =>
          nEligible > 0 ? Number((p.probability * nEligible).toFixed(3)) : p.probability
        ),
        type: 'scatter',
        mode: 'lines+markers',
        name: nEligible > 0 ? 'Theoretical Expected Count (N·P(Mj))' : 'Theoretical P(Mj)',
        line: { color: '#0f2942', width: 2.4 },
        marker: { color: '#d97706', size: 7 },
      },
    ];

    // 4. Discrete Probability Bar Chart
    const discreteTraces = [
      {
        x: binLabels,
        y: interval_probabilities.map((p) => p.probability),
        type: 'bar',
        name: 'Theoretical P(Mj) = F(Mj+1) - F(Mj)',
        marker: { color: '#0f2942' },
      },
    ];
    if (nEligible > 0) {
      discreteTraces.push({
        x: binLabels,
        y: interval_probabilities.map((p) => p.observed_relative_frequency),
        type: 'bar',
        name: 'Observed Relative Frequency',
        marker: { color: '#14b8a6', opacity: 0.85 },
      });
    }

    // 5. Gutenberg-Richter Magnitude-Frequency Graph (log10 N(>=M) vs M)
    const grObsPairs = gutenberg_richter_plot.magnitudes
      .map((m, idx) => ({ m, y: gutenberg_richter_plot.observed_log10_n[idx] }))
      .filter((pt) => pt.y !== null && pt.y !== undefined);
    const grTheoPairs = gutenberg_richter_plot.magnitudes
      .map((m, idx) => ({ m, y: gutenberg_richter_plot.theoretical_log10_n[idx] }))
      .filter((pt) => pt.y !== null && pt.y !== undefined);

    const grTraces = [
      {
        x: grTheoPairs.map((pt) => pt.m),
        y: grTheoPairs.map((pt) => pt.y),
        type: 'scatter',
        mode: 'lines',
        name: nEligible > 0 ? 'Theoretical Bounded GR Model' : 'Theoretical log10(1 - F(M))',
        line: { color: '#0f2942', width: 2.6 },
      },
    ];
    if (grObsPairs.length > 0) {
      grTraces.push({
        x: grObsPairs.map((pt) => pt.m),
        y: grObsPairs.map((pt) => pt.y),
        type: 'scatter',
        mode: 'markers',
        name: 'Observed log10 N(≥ M)',
        marker: { color: '#ea580c', size: 8, symbol: 'diamond' },
      });
    }

    // 6. Earthquake Magnitude vs Time
    const timeTraces = [
      {
        x: timedRecs.map((r) => r.datetime_utc.replace(' UTC', '')),
        y: timedRecs.map((r) => r.magnitude),
        type: 'scatter',
        mode: 'markers',
        name: 'Observed Earthquakes (Mw)',
        marker: {
          color: timedRecs.map((r) => r.magnitude),
          colorscale: 'Tealrose',
          size: timedRecs.map((r) => Math.max(6, r.magnitude * 1.9)),
          showscale: true,
          colorbar: { title: 'Mw', thickness: 12 },
        },
        text: timedRecs.map(
          (r) => `#${r.serial_number} | ${r.datetime_utc} | Mw ${r.magnitude.toFixed(2)}`
        ),
      },
    ];

    return {
      pdfTraces,
      cdfTraces,
      histTraces,
      discreteTraces,
      grTraces,
      timeTraces,
      hasTimedEvents: timedRecs.length > 0,
    };
  }, [analysis]);

  if (!analysis || !chartData) {
    return (
      <div className="scientific-card p-8 text-center space-y-3">
        <BarChart3 className="w-10 h-10 text-teal-600 mx-auto" />
        <h3 className="text-base font-bold text-navy-900 dark:text-white">
          No Calculation Results Yet
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Run the Gutenberg-Richter probability calculation first to generate interactive PDF, CDF,
          frequency-magnitude, timeline, and spatial plots.
        </p>
        <button type="button" onClick={() => onNavigateTab('analysis')} className="btn-primary">
          Go to Probability Analysis
        </button>
      </div>
    );
  }

  const allMapRecords = locationState.allWithDistance || datasetState.records;
  const filteredMapRecords = locationState.applied ? locationState.filteredRecords : datasetState.records;
  const hasGeo = allMapRecords.some((r) => r.latitude !== null && r.longitude !== null);

  return (
    <div className="space-y-6">
      <div className="scientific-card p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-navy-900 dark:text-white">
            Interactive Scientific Visualizations
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Zoom, pan, inspect values on hover, and download any graph as high-resolution PNG.
          </p>
        </div>
        <div className="text-xs font-mono px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800">
          b = {analysis.summary.selected_b_value} | Mmin = {analysis.summary.selected_m_min} | Mmax ={' '}
          {analysis.summary.selected_m_max} | ΔM = {analysis.summary.selected_interval}
        </div>
      </div>

      {/* 1 & 2: PDF and CDF Curves */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <PlotlyChart
          title="1. Probability Density Function f(m)"
          subtitle="Theoretical Bounded & Unbounded Gutenberg-Richter PDF vs Observed Events"
          data={chartData.pdfTraces}
          darkMode={darkMode}
          filename="seismopdf_pdf_curve"
          layout={{
            xaxis: { title: 'Moment Magnitude (Mw)' },
            yaxis: { title: 'Probability Density f(m)' },
          }}
        />

        <PlotlyChart
          title="2. Cumulative Distribution Function F(m)"
          subtitle="Theoretical Bounded Gutenberg-Richter CDF vs Observed Events"
          data={chartData.cdfTraces}
          darkMode={darkMode}
          filename="seismopdf_cdf_curve"
          layout={{
            xaxis: { title: 'Moment Magnitude (Mw)' },
            yaxis: { title: 'Cumulative Probability F(m)', range: [-0.03, 1.05] },
          }}
        />

        {/* 3 & 4: Histogram and Discrete Probabilities */}
        <PlotlyChart
          title="3. Magnitude Frequency Histogram"
          subtitle="Observed Earthquake Counts vs Theoretical Expected Frequency"
          data={chartData.histTraces}
          darkMode={darkMode}
          filename="seismopdf_magnitude_histogram"
          layout={{
            xaxis: { title: 'Magnitude Interval (Mw)', tickangle: -30 },
            yaxis: { title: 'Event Count' },
          }}
        />

        <PlotlyChart
          title="4. Discrete Interval Probability P(Mj)"
          subtitle="Theoretical Discrete Probability P(Mj) = F(Mj+1) - F(Mj) vs Observed Rel. Frequency"
          data={chartData.discreteTraces}
          darkMode={darkMode}
          filename="seismopdf_discrete_probabilities"
          layout={{
            barmode: 'group',
            xaxis: { title: 'Magnitude Interval (Mw)', tickangle: -30 },
            yaxis: { title: 'Probability' },
          }}
        />

        {/* 5 & 6: Gutenberg-Richter Log10(N) & Magnitude vs Time */}
        <PlotlyChart
          title="5. Gutenberg-Richter Magnitude-Frequency Graph"
          subtitle="Cumulative exceedance log10 N(≥ M) vs Moment Magnitude (Mw)"
          data={chartData.grTraces}
          darkMode={darkMode}
          filename="seismopdf_gutenberg_richter_logN"
          layout={{
            xaxis: { title: 'Moment Magnitude (Mw)' },
            yaxis: {
              title:
                analysis.summary.eligible_earthquakes > 0
                  ? 'log10 N(≥ M)'
                  : 'log10 [1 - F(M)]',
            },
          }}
        />

        {chartData.hasTimedEvents ? (
          <PlotlyChart
            title="6. Earthquake Magnitude vs Time (UTC)"
            subtitle="Temporal distribution of observed earthquake magnitudes"
            data={chartData.timeTraces}
            darkMode={darkMode}
            filename="seismopdf_magnitude_vs_time"
            layout={{
              xaxis: { title: 'Date & Time (GMT/UTC)' },
              yaxis: { title: 'Moment Magnitude (Mw)' },
            }}
          />
        ) : (
          <div className="scientific-card p-6 flex flex-col items-center justify-center text-center min-h-[380px]">
            <h3 className="text-sm font-semibold text-navy-900 dark:text-white">
              6. Earthquake Magnitude vs Time (UTC)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 max-w-sm">
              No GMT/UTC timestamps are present in the current dataset (e.g., manual entry or theoretical mode).
              Upload a catalogue with Year, Month, Day, Hour, Minute, Second columns to render the timeline.
            </p>
          </div>
        )}
      </div>

      {/* 7. Geographical Distribution Map */}
      <div className="scientific-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-navy-900 dark:text-white">
              7. Geographical Earthquake Distribution Map
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {hasGeo
                ? 'Interactive OpenStreetMap view showing site marker, search radius boundary, and magnitude-scaled epicentres.'
                : 'No geographical coordinates available in current dataset.'}
            </p>
          </div>
        </div>
        {hasGeo && (
          <MapView
            siteLat={locationState.siteLat ?? 28.6139}
            siteLon={locationState.siteLon ?? 77.209}
            radiusKm={locationState.applied ? locationState.radiusKm : 0}
            allRecords={allMapRecords}
            filteredRecords={filteredMapRecords}
            interactive={false}
            heightClass="h-[430px]"
          />
        )}
      </div>
    </div>
  );
}
