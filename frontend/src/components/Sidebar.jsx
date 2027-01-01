import React from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Download,
  Keyboard,
  LayoutDashboard,
  MapPin,
  Table2,
  UploadCloud,
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'upload', label: 'Upload Dataset', icon: UploadCloud },
  { id: 'manual', label: 'Manual Input', icon: Keyboard },
  { id: 'location', label: 'Site Location', icon: MapPin },
  { id: 'analysis', label: 'Probability Analysis', icon: Calculator },
  { id: 'graphs', label: 'Graphs and Visualization', icon: BarChart3 },
  { id: 'results', label: 'Results', icon: Table2 },
  { id: 'export', label: 'Export Reports', icon: Download },
  { id: 'reference', label: 'Mathematical Reference', icon: BookOpen },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  hasData,
  hasAnalysis,
}) {
  return (
    <aside
      className={`flex flex-col shrink-0 bg-navy-950 text-slate-200 border-r border-navy-800 transition-all duration-300 ${
        collapsed ? 'w-[72px]' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-navy-800/80">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-9 h-9 rounded-lg bg-teal-500/20 border border-teal-400/40 flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5 text-teal-400" />
          </div>
          {!collapsed && (
            <div className="leading-tight truncate">
              <div className="font-bold text-white tracking-tight text-base">SeismoPDF</div>
              <div className="text-[11px] text-teal-300/90 font-medium">PSHA Magnitude Analyzer</div>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onToggleCollapse}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-navy-800 transition-colors"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 py-4 px-2.5 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const showReadyDot =
            (item.id === 'location' && hasData) ||
            ((item.id === 'results' || item.id === 'graphs' || item.id === 'export') && hasAnalysis);

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              title={collapsed ? item.label : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                active
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-navy-800/80 hover:text-white'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-teal-400/90'}`} />
              {!collapsed && (
                <span className="truncate flex-1 text-left">{item.label}</span>
              )}
              {!collapsed && showReadyDot && !active && (
                <span className="w-2 h-2 rounded-full bg-teal-400 shrink-0" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer Note */}
      {!collapsed && (
        <div className="p-3.5 m-2.5 rounded-lg bg-navy-900/90 border border-navy-800 text-[11px] text-slate-400 leading-relaxed">
          <div className="font-semibold text-teal-300 mb-1">Baker (2013) Ch. 2</div>
          Conditional magnitude distribution model. Does not predict earthquake occurrence times.
        </div>
      )}
    </aside>
  );
}
