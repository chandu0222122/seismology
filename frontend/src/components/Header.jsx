import React from 'react';
import { AlertTriangle, Check, Moon, Sun } from 'lucide-react';

const WORKFLOW_STEPS = [
  { num: 1, label: 'Data Input', tab: 'upload' },
  { num: 2, label: 'Validate', tab: 'upload' },
  { num: 3, label: 'Site & Radius', tab: 'location' },
  { num: 4, label: 'Filter', tab: 'location' },
  { num: 5, label: 'b & Bounds', tab: 'analysis' },
  { num: 6, label: 'Calculate PDF', tab: 'analysis' },
  { num: 7, label: 'Results & Graphs', tab: 'results' },
  { num: 8, label: 'Export', tab: 'export' },
];

export default function Header({
  darkMode,
  onToggleDarkMode,
  completedSteps,
  onNavigateTab,
}) {
  return (
    <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-base sm:text-lg font-bold text-navy-900 dark:text-white tracking-tight">
            SeismoPDF – Earthquake Magnitude Probability Density Analyzer
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Gutenberg-Richter Magnitude PDF &amp; CDF Engine (Jack W. Baker, 2013 — Intro to PSHA, Chapter 2)
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/80 text-[11px] font-medium text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>Conditional magnitude distribution only — does not predict when earthquakes occur</span>
          </div>

          <button
            type="button"
            onClick={onToggleDarkMode}
            className="btn-secondary p-2 rounded-lg"
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {darkMode ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-navy-700" />
            )}
          </button>
        </div>
      </div>

      {/* 8-Step Scientific Workflow Strip */}
      <div className="flex flex-wrap items-center gap-1.5">
        {WORKFLOW_STEPS.map((step, idx) => {
          const done = completedSteps.includes(step.num);
          return (
            <React.Fragment key={step.num}>
              <button
                type="button"
                onClick={() => onNavigateTab(step.tab)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
                  done
                    ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-transparent hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${
                    done
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {done ? <Check className="w-2.5 h-2.5" /> : step.num}
                </span>
                <span>{step.label}</span>
              </button>
              {idx < WORKFLOW_STEPS.length - 1 && (
                <div className="w-3 h-[1px] bg-slate-300 dark:bg-slate-700 shrink-0" />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </header>
  );
}
