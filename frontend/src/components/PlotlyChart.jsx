import React, { useEffect, useRef } from 'react';
import Plotly from 'plotly.js-dist-min';
import { Download } from 'lucide-react';

/**
 * Interactive Plotly.js wrapper with theme support, responsive resizing,
 * hover inspection, zoom/pan controls, and direct PNG export.
 */
export default function PlotlyChart({
  title,
  subtitle,
  data,
  layout = {},
  darkMode = false,
  filename = 'seismopdf-chart',
  height = 380,
}) {
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const textColor = darkMode ? '#e2e8f0' : '#0f2942';
    const gridColor = darkMode ? 'rgba(148, 163, 184, 0.16)' : 'rgba(148, 163, 184, 0.25)';
    const bgColor = darkMode ? '#0f172a' : '#ffffff';

    const mergedLayout = {
      autosize: true,
      height,
      margin: { t: 28, r: 24, b: 56, l: 64 },
      paper_bgcolor: bgColor,
      plot_bgcolor: bgColor,
      font: {
        family: 'Inter, system-ui, sans-serif',
        color: textColor,
        size: 12,
      },
      hovermode: 'closest',
      legend: {
        orientation: 'h',
        yanchor: 'bottom',
        y: 1.02,
        xanchor: 'right',
        x: 1,
        bgcolor: 'rgba(0,0,0,0)',
      },
      ...layout,
      xaxis: {
        gridcolor: gridColor,
        zerolinecolor: gridColor,
        ...layout.xaxis,
      },
      yaxis: {
        gridcolor: gridColor,
        zerolinecolor: gridColor,
        ...layout.yaxis,
      },
    };

    const config = {
      responsive: true,
      displaylogo: false,
      modeBarButtonsToRemove: ['lasso2d', 'select2d'],
      toImageButtonOptions: {
        format: 'png',
        filename,
        height: 700,
        width: 1100,
        scale: 2,
      },
    };

    Plotly.react(el, data, mergedLayout, config);

    const observer = new ResizeObserver(() => {
      if (el) Plotly.Plots.resize(el);
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [data, layout, darkMode, filename, height]);

  useEffect(() => {
    const el = containerRef.current;
    return () => {
      if (el) Plotly.purge(el);
    };
  }, []);

  const handleDownloadPng = () => {
    if (!containerRef.current) return;
    Plotly.downloadImage(containerRef.current, {
      format: 'png',
      filename,
      width: 1200,
      height: 750,
      scale: 2,
    });
  };

  return (
    <div className="scientific-card p-4 sm:p-5 flex flex-col">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div>
          <h3 className="text-sm sm:text-base font-semibold text-navy-900 dark:text-slate-100">
            {title}
          </h3>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
          )}
        </div>
        <button
          type="button"
          onClick={handleDownloadPng}
          title="Download graph as high-resolution PNG"
          className="btn-secondary text-xs px-2.5 py-1.5 shrink-0"
        >
          <Download className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
          <span>PNG</span>
        </button>
      </div>
      <div ref={containerRef} className="w-full min-h-[340px]" />
    </div>
  );
}
