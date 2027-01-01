import React, { useEffect, useMemo, useState } from 'react';
import 'katex/dist/katex.min.css';
import 'leaflet/dist/leaflet.css';

import Sidebar from './components/Sidebar';
import Header from './components/Header';
import DashboardPage from './pages/DashboardPage';
import UploadDatasetPage from './pages/UploadDatasetPage';
import ManualInputPage from './pages/ManualInputPage';
import SiteLocationPage from './pages/SiteLocationPage';
import ProbabilityAnalysisPage from './pages/ProbabilityAnalysisPage';
import GraphsVisualizationPage from './pages/GraphsVisualizationPage';
import ResultsPage from './pages/ResultsPage';
import ExportReportsPage from './pages/ExportReportsPage';
import MathReferencePage from './pages/MathReferencePage';
import { fetchSampleCsvFile, uploadAndParseFile } from './api/client';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('seismopdf_theme') === 'dark';
    }
    return false;
  });

  const [datasetState, setDatasetState] = useState({
    records: [],
    hasGeo: false,
    observedMin: null,
    observedMax: null,
    mwConfirmed: false,
    sourceLabel: '',
    parseResult: null,
  });

  const [locationState, setLocationState] = useState({
    siteLat: 28.6139,
    siteLon: 77.209,
    radiusKm: 300,
    allWithDistance: null,
    filteredRecords: null,
    observedMin: null,
    observedMax: null,
    applied: false,
  });

  const [params, setParams] = useState({
    b_value: 1.0,
    m_min: 3.0,
    m_max: 7.5,
    magnitude_interval: 0.25,
  });

  const [analysis, setAnalysis] = useState(null);
  const [loadingSample, setLoadingSample] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('seismopdf_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('seismopdf_theme', 'light');
    }
  }, [darkMode]);

  const handleDatasetLoaded = (nextDataset) => {
    setDatasetState(nextDataset);
    setLocationState((prev) => ({
      ...prev,
      allWithDistance: null,
      filteredRecords: null,
      observedMin: null,
      observedMax: null,
      applied: false,
    }));
    setAnalysis(null);

    if (nextDataset.observedMin !== null && nextDataset.observedMax !== null) {
      const mMin = Number(Math.floor(nextDataset.observedMin * 10) / 10);
      const mMax = Number(Math.ceil(nextDataset.observedMax * 10) / 10);
      setParams((prev) => ({
        ...prev,
        m_min: mMin,
        m_max: mMax > mMin ? mMax : Number((mMin + 0.5).toFixed(2)),
      }));
    }
  };

  const handleLoadSyntheticSample = async () => {
    setLoadingSample(true);
    try {
      const file = await fetchSampleCsvFile();
      const parsed = await uploadAndParseFile(file, null, true);

      handleDatasetLoaded({
        records: parsed.records,
        hasGeo: parsed.has_geographical_data,
        observedMin: parsed.observed_min_mag,
        observedMax: parsed.observed_max_mag,
        mwConfirmed: true,
        sourceLabel: `Synthetic Test Sample (${parsed.valid_rows} Mw events — NOT historical)`,
        parseResult: parsed,
      });
      setActiveTab('location');
    } catch (err) {
      alert(err.message || 'Failed to load synthetic sample dataset.');
    } finally {
      setLoadingSample(false);
    }
  };

  const completedSteps = useMemo(() => {
    const done = [];
    if (datasetState.records.length > 0) done.push(1);
    if (datasetState.records.length > 0 && datasetState.mwConfirmed) done.push(2);
    if (locationState.applied || (datasetState.records.length > 0 && !datasetState.hasGeo)) {
      done.push(3, 4);
    }
    if (analysis) {
      done.push(5, 6, 7);
    }
    return done;
  }, [datasetState, locationState, analysis]);

  const handleUpdateParams = (patch) => {
    setParams((prev) => ({ ...prev, ...patch }));
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        hasData={datasetState.records.length > 0}
        hasAnalysis={Boolean(analysis)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          completedSteps={completedSteps}
          onNavigateTab={setActiveTab}
        />

        <main className="flex-1 p-4 sm:p-6 overflow-y-auto">
          {activeTab === 'dashboard' && (
            <DashboardPage
              datasetState={datasetState}
              locationState={locationState}
              analysis={analysis}
              onNavigateTab={setActiveTab}
              onLoadSyntheticSample={handleLoadSyntheticSample}
              loadingSample={loadingSample}
            />
          )}

          {activeTab === 'upload' && (
            <UploadDatasetPage
              datasetState={datasetState}
              onDatasetLoaded={handleDatasetLoaded}
              onConfirmMwChange={(checked) =>
                setDatasetState((prev) => ({ ...prev, mwConfirmed: checked }))
              }
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'manual' && (
            <ManualInputPage
              params={params}
              onUpdateParams={handleUpdateParams}
              onDatasetLoaded={handleDatasetLoaded}
              onAnalysisComplete={setAnalysis}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'location' && (
            <SiteLocationPage
              datasetState={datasetState}
              locationState={locationState}
              onLocationUpdated={(nextLoc) => {
                setLocationState(nextLoc);
                setAnalysis(null);
                if (nextLoc.observedMin !== null && nextLoc.observedMax !== null) {
                  const mMin = Number(Math.floor(nextLoc.observedMin * 10) / 10);
                  const mMax = Number(Math.ceil(nextLoc.observedMax * 10) / 10);
                  setParams((prev) => ({
                    ...prev,
                    m_min: mMin,
                    m_max: mMax > mMin ? mMax : Number((mMin + 0.5).toFixed(2)),
                  }));
                }
              }}
              onResetFilter={() =>
                setLocationState((prev) => ({
                  ...prev,
                  allWithDistance: null,
                  filteredRecords: null,
                  observedMin: null,
                  observedMax: null,
                  applied: false,
                }))
              }
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'analysis' && (
            <ProbabilityAnalysisPage
              datasetState={datasetState}
              locationState={locationState}
              params={params}
              onUpdateParams={handleUpdateParams}
              analysis={analysis}
              onAnalysisComplete={setAnalysis}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'graphs' && (
            <GraphsVisualizationPage
              analysis={analysis}
              datasetState={datasetState}
              locationState={locationState}
              darkMode={darkMode}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'results' && (
            <ResultsPage analysis={analysis} onNavigateTab={setActiveTab} />
          )}

          {activeTab === 'export' && (
            <ExportReportsPage
              analysis={analysis}
              datasetState={datasetState}
              locationState={locationState}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'reference' && <MathReferencePage />}
        </main>
      </div>
    </div>
  );
}
