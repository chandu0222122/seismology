import React from 'react';
import {
  Activity,
  CheckCircle2,
  Compass,
  Database,
  Gauge,
  Sigma,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';

export default function SummaryCards({ summary }) {
  if (!summary) return null;

  const cards = [
    {
      label: 'Total Earthquake Records',
      value: summary.total_earthquake_records,
      icon: Database,
      accent: 'text-navy-700 dark:text-sky-400 bg-navy-50 dark:bg-sky-950/50',
    },
    {
      label: 'Earthquakes Within Radius',
      value: summary.earthquakes_within_radius,
      sub: `${summary.eligible_earthquakes} eligible in [Mmin, Mmax]`,
      icon: Activity,
      accent: 'text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/50',
    },
    {
      label: 'Minimum Magnitude (Mw)',
      value: summary.minimum_magnitude !== null ? summary.minimum_magnitude.toFixed(2) : 'N/A',
      sub: `Model Mmin: ${summary.selected_m_min.toFixed(2)}`,
      icon: TrendingDown,
      accent: 'text-sky-700 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/50',
    },
    {
      label: 'Maximum Magnitude (Mw)',
      value: summary.maximum_magnitude !== null ? summary.maximum_magnitude.toFixed(2) : 'N/A',
      sub: `Model Mmax: ${summary.selected_m_max.toFixed(2)}`,
      icon: TrendingUp,
      accent: 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50',
    },
    {
      label: 'Average Magnitude (Mw)',
      value: summary.average_magnitude !== null ? summary.average_magnitude.toFixed(3) : 'N/A',
      icon: Gauge,
      accent: 'text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50',
    },
    {
      label: 'Selected b-value',
      value: summary.selected_b_value.toFixed(3),
      sub: `Interval ΔM: ${summary.selected_interval.toFixed(2)}`,
      icon: Sigma,
      accent: 'text-navy-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800',
    },
    {
      label: 'Selected Radius',
      value:
        summary.selected_radius_km !== null
          ? `${summary.selected_radius_km.toFixed(0)} km`
          : 'Not Filtered',
      sub:
        summary.site_latitude !== null
          ? `${summary.site_latitude.toFixed(2)}°, ${summary.site_longitude.toFixed(2)}°`
          : 'Manual / Full catalogue',
      icon: Compass,
      accent: 'text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/50',
    },
    {
      label: 'Total Probability',
      value: summary.total_probability.toFixed(6),
      sub: summary.normalization_valid ? 'Normalized (≈ 1.0)' : 'Check Bounds',
      icon: CheckCircle2,
      accent: 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div key={card.label} className="scientific-card p-4 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                {card.label}
              </p>
              <p className="text-xl font-bold text-navy-900 dark:text-white mt-1 font-mono">
                {card.value}
              </p>
              {card.sub && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                  {card.sub}
                </p>
              )}
            </div>
            <div className={`p-2.5 rounded-lg shrink-0 ${card.accent}`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
