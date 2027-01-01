import React, { useMemo, useState } from 'react';
import { ArrowUpDown, ChevronLeft, ChevronRight, Search, Table2 } from 'lucide-react';
import SummaryCards from '../components/SummaryCards';

export default function ResultsPage({ analysis, onNavigateTab }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [eligibilityFilter, setEligibilityFilter] = useState('all'); // all | eligible | outside
  const [sortField, setSortField] = useState('serial_number');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const [intervalSearch, setIntervalSearch] = useState('');

  const filteredRecords = useMemo(() => {
    if (!analysis) return [];
    const q = searchQuery.trim().toLowerCase();
    return analysis.record_results
      .filter((r) => {
        if (eligibilityFilter === 'eligible' && !r.eligible) return false;
        if (eligibilityFilter === 'outside' && r.eligible) return false;
        if (!q) return true;
        return (
          String(r.serial_number).includes(q) ||
          (r.datetime_utc || '').toLowerCase().includes(q) ||
          String(r.magnitude).includes(q) ||
          String(r.latitude ?? '').includes(q) ||
          String(r.longitude ?? '').includes(q)
        );
      })
      .sort((a, b) => {
        const av = a[sortField];
        const bv = b[sortField];
        if (av === null || av === undefined) return 1;
        if (bv === null || bv === undefined) return -1;
        if (typeof av === 'number' && typeof bv === 'number') {
          return sortAsc ? av - bv : bv - av;
        }
        return sortAsc
          ? String(av).localeCompare(String(bv))
          : String(bv).localeCompare(String(av));
      });
  }, [analysis, searchQuery, eligibilityFilter, sortField, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedRecords = filteredRecords.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const filteredIntervals = useMemo(() => {
    if (!analysis) return [];
    const q = intervalSearch.trim().toLowerCase();
    if (!q) return analysis.interval_probabilities;
    return analysis.interval_probabilities.filter((p) =>
      p.interval_label.toLowerCase().includes(q)
    );
  }, [analysis, intervalSearch]);

  if (!analysis) {
    return (
      <div className="scientific-card p-8 text-center space-y-3">
        <Table2 className="w-10 h-10 text-teal-600 mx-auto" />
        <h3 className="text-base font-bold text-navy-900 dark:text-white">
          No Analysis Results Available
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Configure your Gutenberg-Richter parameters and click &ldquo;Calculate PDF&rdquo; to inspect
          summary cards, per-earthquake PDF/CDF values, and interval probabilities.
        </p>
        <button type="button" onClick={() => onNavigateTab('analysis')} className="btn-primary">
          Go to Probability Analysis
        </button>
      </div>
    );
  }

  const handleSort = (field) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
    setPage(1);
  };

  const columns = [
    { key: 'serial_number', label: 'S.No' },
    { key: 'datetime_utc', label: 'Date and Time (UTC)' },
    { key: 'latitude', label: 'Latitude' },
    { key: 'longitude', label: 'Longitude' },
    { key: 'distance_km', label: 'Distance (km)' },
    { key: 'magnitude', label: 'Magnitude (Mw)' },
    { key: 'depth', label: 'Depth (km)' },
    { key: 'pdf_value', label: 'PDF f(m)' },
    { key: 'cdf_value', label: 'CDF F(m)' },
  ];

  return (
    <div className="space-y-6">
      <SummaryCards summary={analysis.summary} />

      {/* Magnitude Interval Probability Table */}
      <div className="scientific-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-navy-900 dark:text-white">
              Discrete Magnitude Interval Probabilities
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Baker (2013) Eq. D: P(M<sub>j</sub>) = F(M<sub>j+1</sub>) − F(M<sub>j</sub>) | Total Sum ={' '}
              <strong className="font-mono text-teal-700 dark:text-teal-400">
                {analysis.summary.total_probability.toFixed(6)}
              </strong>
            </p>
          </div>
          <div className="relative w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={intervalSearch}
              onChange={(e) => setIntervalSearch(e.target.value)}
              placeholder="Filter interval (e.g. 5.00)"
              className="input-field pl-8 py-1.5 text-xs"
            />
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
          <table className="w-full text-xs text-left">
            <thead className="bg-navy-900 text-white">
              <tr>
                <th className="px-3 py-2.5">#</th>
                <th className="px-3 py-2.5">Magnitude Interval (Mw)</th>
                <th className="px-3 py-2.5 text-right">F(Mj)</th>
                <th className="px-3 py-2.5 text-right">F(Mj+1)</th>
                <th className="px-3 py-2.5 text-right">Theoretical P(Mj)</th>
                <th className="px-3 py-2.5 text-right">Observed Count</th>
                <th className="px-3 py-2.5 text-right">Observed Rel. Freq.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredIntervals.map((p) => (
                <tr key={p.index} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="px-3 py-2 font-mono text-slate-500">{p.index}</td>
                  <td className="px-3 py-2 font-mono font-semibold text-navy-900 dark:text-slate-100">
                    {p.interval_label}
                  </td>
                  <td className="px-3 py-2 font-mono text-right">{p.cdf_lower.toFixed(4)}</td>
                  <td className="px-3 py-2 font-mono text-right">{p.cdf_upper.toFixed(4)}</td>
                  <td className="px-3 py-2 font-mono text-right font-semibold text-teal-700 dark:text-teal-400">
                    {p.probability.toFixed(4)}
                  </td>
                  <td className="px-3 py-2 font-mono text-right">{p.observed_count}</td>
                  <td className="px-3 py-2 font-mono text-right">
                    {p.observed_relative_frequency.toFixed(4)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-100 dark:bg-slate-800 font-semibold">
              <tr>
                <td className="px-3 py-2" colSpan={4}>
                  Total (Normalized Verification)
                </td>
                <td className="px-3 py-2 font-mono text-right text-teal-700 dark:text-teal-400">
                  {analysis.summary.total_probability.toFixed(6)}
                </td>
                <td className="px-3 py-2 font-mono text-right">
                  {analysis.summary.eligible_earthquakes}
                </td>
                <td className="px-3 py-2 font-mono text-right">
                  {analysis.summary.eligible_earthquakes > 0 ? '1.0000' : '0.0000'}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Interactive Earthquake Results Table */}
      <div className="scientific-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-navy-900 dark:text-white">
              Individual Earthquake PDF &amp; CDF Results ({filteredRecords.length} records)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click column headers to sort; search by S.No, UTC date, coordinate, or magnitude.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search records..."
                className="input-field pl-8 py-1.5 text-xs"
              />
            </div>

            <select
              value={eligibilityFilter}
              onChange={(e) => {
                setEligibilityFilter(e.target.value);
                setPage(1);
              }}
              className="input-field w-auto py-1.5 text-xs"
            >
              <option value="all">All Records</option>
              <option value="eligible">Eligible [Mmin, Mmax]</option>
              <option value="outside">Outside Bounds</option>
            </select>

            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="input-field w-auto py-1.5 text-xs"
            >
              {[10, 15, 25, 50, 100].map((sz) => (
                <option key={sz} value={sz}>
                  {sz} / page
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
          <table className="w-full text-xs text-left">
            <thead className="bg-navy-900 text-white">
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    onClick={() => handleSort(col.key)}
                    className="px-3 py-2.5 whitespace-nowrap cursor-pointer hover:bg-navy-800 select-none"
                  >
                    <span className="inline-flex items-center gap-1">
                      {col.label}
                      <ArrowUpDown className="w-3 h-3 opacity-70" />
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {pagedRecords.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-8 text-center text-slate-500">
                    No matching earthquake records to display.
                  </td>
                </tr>
              ) : (
                pagedRecords.map((r) => (
                  <tr
                    key={`${r.serial_number}-${r.magnitude}`}
                    className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                      !r.eligible ? 'opacity-60' : ''
                    }`}
                  >
                    <td className="px-3 py-2 font-mono">{r.serial_number}</td>
                    <td className="px-3 py-2 font-mono whitespace-nowrap">
                      {r.datetime_utc || 'Manual Input'}
                    </td>
                    <td className="px-3 py-2 font-mono">
                      {r.latitude !== null && r.latitude !== undefined ? r.latitude.toFixed(4) : '-'}
                    </td>
                    <td className="px-3 py-2 font-mono">
                      {r.longitude !== null && r.longitude !== undefined ? r.longitude.toFixed(4) : '-'}
                    </td>
                    <td className="px-3 py-2 font-mono">
                      {r.distance_km !== null && r.distance_km !== undefined ? r.distance_km.toFixed(2) : '-'}
                    </td>
                    <td className="px-3 py-2 font-mono font-semibold text-navy-900 dark:text-white">
                      {r.magnitude.toFixed(2)}
                    </td>
                    <td className="px-3 py-2 font-mono">
                      {r.depth !== null && r.depth !== undefined ? r.depth.toFixed(1) : '-'}
                    </td>
                    <td className="px-3 py-2 font-mono text-teal-700 dark:text-teal-400">
                      {r.pdf_value.toFixed(6)}
                    </td>
                    <td className="px-3 py-2 font-mono">
                      {r.cdf_value.toFixed(6)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
          <div>
            Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong> ({filteredRecords.length}{' '}
            total rows)
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="btn-secondary px-2.5 py-1.5 text-xs disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="btn-secondary px-2.5 py-1.5 text-xs disabled:opacity-40"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
