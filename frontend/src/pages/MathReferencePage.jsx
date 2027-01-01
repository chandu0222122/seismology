import React from 'react';
import { BookOpen, ExternalLink, ShieldAlert } from 'lucide-react';
import KatexFormula from '../components/KatexFormula';

const BAKER_TABLE_2_1 = [
  { interval: '5.00 to 5.25', prob: '0.4381' },
  { interval: '5.25 to 5.50', prob: '0.2464' },
  { interval: '5.50 to 5.75', prob: '0.1385' },
  { interval: '5.75 to 6.00', prob: '0.0779' },
];

export default function MathReferencePage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div className="scientific-card p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-lg bg-navy-50 dark:bg-navy-900 text-navy-900 dark:text-teal-400">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-navy-900 dark:text-white">
              Mathematical Reference &amp; PSHA Formulation
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Jack W. Baker (2013), <em>Introduction to Probabilistic Seismic Hazard Analysis</em>, Version 2, Chapter 2.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="https://www.jackwbaker.com/Publications/Baker_(2013)_Intro_to_PSHA_v2.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary text-xs"
          >
            <span>Baker (2013) Reference PDF</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a
            href="https://seismo.gov.in/data-portal/"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary text-xs"
          >
            <span>NCS India Data Portal</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Scientific Scope Notice */}
      <div className="scientific-card p-4 border-l-4 border-l-amber-500 bg-amber-50/60 dark:bg-amber-950/30 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-amber-950 dark:text-amber-200 leading-relaxed">
          <strong>Important Distinction:</strong> These equations define the{' '}
          <strong>conditional probability distribution of earthquake magnitude given that an earthquake occurs</strong>.
          They describe relative magnitude likelihoods over [M<sub>min</sub>, M<sub>max</sub>] and do{' '}
          <strong>not</strong> predict when an earthquake will occur.
        </p>
      </div>

      {/* Equations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="scientific-card p-5 space-y-2 min-w-0">
          <div className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            Equation A — Gutenberg-Richter PDF (Unbounded)
          </div>
          <KatexFormula tex={String.raw`f(m) = b \ln(10) \, 10^{-b(m - M_{\min})}, \quad m \ge M_{\min}`} />
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Exponentially decaying density parameterized by the Gutenberg-Richter slope <em>b</em> (&gt; 0) and lower
            threshold magnitude M<sub>min</sub>.
          </p>
        </div>

        <div className="scientific-card p-5 space-y-2 min-w-0">
          <div className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            Equation B — Bounded Gutenberg-Richter CDF
          </div>
          <KatexFormula
            tex={String.raw`F(m) = \frac{1 - 10^{-b(m - M_{\min})}}{1 - 10^{-b(M_{\max} - M_{\min})}}, \quad M_{\min} \le m \le M_{\max}`}
          />
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Truncated and normalized over [M<sub>min</sub>, M<sub>max</sub>] so F(M<sub>min</sub>) = 0 and F(M<sub>max</sub>) = 1.
          </p>
        </div>

        <div className="scientific-card p-5 space-y-2 min-w-0">
          <div className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            Equation C — Bounded Gutenberg-Richter PDF
          </div>
          <KatexFormula
            tex={String.raw`f(m) = \frac{b \ln(10) \, 10^{-b(m - M_{\min})}}{1 - 10^{-b(M_{\max} - M_{\min})}}, \quad M_{\min} \le m \le M_{\max}`}
          />
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Satisfies the normalization axiom ∫<sub>Mmin</sub><sup>Mmax</sup> f(m) dm = 1, verified numerically with SciPy.
          </p>
        </div>

        <div className="scientific-card p-5 space-y-2 min-w-0">
          <div className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            Equation D — Discrete Magnitude Probability
          </div>
          <KatexFormula tex={String.raw`P(M_j) = F(M_{j+1}) - F(M_j)`} />
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Assigns exact probability mass to each magnitude bin [M<sub>j</sub>, M<sub>j+1</sub>] such that ∑ P(M<sub>j</sub>) = 1.
          </p>
        </div>
      </div>

      {/* Haversine + Baker Table 2.1 Reference */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="scientific-card p-5 space-y-3 min-w-0">
          <div className="text-xs font-bold uppercase tracking-wider text-navy-800 dark:text-teal-400">
            Haversine Great-Circle Site Distance
          </div>
          <KatexFormula
            tex={String.raw`\begin{gathered} d = 2R \arctan2\!\left(\sqrt{a},\sqrt{1-a}\right) \\ a = \sin^2\!\left(\frac{\Delta\phi}{2}\right) + \cos\phi_1\cos\phi_2\sin^2\!\left(\frac{\Delta\lambda}{2}\right) \end{gathered}`}
          />
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Where R = 6371.0088 km is mean Earth radius, φ is latitude, and λ is longitude in radians.
          </p>
        </div>

        <div className="scientific-card p-5 space-y-3 min-w-0">
          <div className="text-xs font-bold uppercase tracking-wider text-navy-800 dark:text-teal-400">
            Baker (2013) Chapter 2, Table 2.1 Benchmark
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Test Parameters: M<sub>min</sub> = 5, M<sub>max</sub> = 8, b = 1, Interval = 0.25
          </p>
          <table className="w-full text-xs border border-slate-200 dark:border-slate-800 rounded">
            <thead className="bg-navy-900 text-white">
              <tr>
                <th className="px-3 py-2 text-left">Magnitude Interval (Mw)</th>
                <th className="px-3 py-2 text-right">Expected P(Mj)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
              {BAKER_TABLE_2_1.map((row) => (
                <tr key={row.interval}>
                  <td className="px-3 py-1.5">{row.interval}</td>
                  <td className="px-3 py-1.5 text-right font-semibold text-teal-700 dark:text-teal-400">
                    {row.prob}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
