/**
 * API client for communicating with the SeismoPDF FastAPI backend.
 * In Vite dev mode, connects directly to port 8000 on the same host (CORS-enabled).
 * In production/Docker builds, uses relative /api paths (proxied by Nginx).
 */

export const API_BASE =
  import.meta.env.VITE_API_BASE ||
  (import.meta.env.DEV && typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:8000/api`
    : '/api');

async function handleResponse(res) {
  if (!res.ok) {
    if (
      (res.status === 404 || res.status === 405) &&
      !import.meta.env.DEV &&
      !import.meta.env.VITE_API_BASE
    ) {
      throw new Error(
        'Backend API is not connected (VITE_API_BASE is not set). Deploy backend/ on Render, add VITE_API_BASE=https://<your-render-url>/api in Vercel Environment Variables, and redeploy.'
      );
    }
    let message = `Request failed (${res.status})`;
    try {
      const errData = await res.json();
      if (errData?.detail) {
        message = typeof errData.detail === 'string'
          ? errData.detail
          : JSON.stringify(errData.detail);
      }
    } catch {
      const text = await res.text().catch(() => '');
      if (text) message = text;
    }
    throw new Error(message);
  }
  return res;
}

export async function checkHealth() {
  const res = await handleResponse(await fetch(`${API_BASE}/health`));
  return res.json();
}

export async function uploadAndParseFile(file, columnMapping = null, confirmMw = false) {
  const formData = new FormData();
  formData.append('file', file);
  if (columnMapping) {
    formData.append('column_mapping', JSON.stringify(columnMapping));
  }
  formData.append('confirm_mw', confirmMw ? 'true' : 'false');

  const res = await handleResponse(
    await fetch(`${API_BASE}/upload/parse`, {
      method: 'POST',
      body: formData,
    })
  );
  return res.json();
}

export async function validateManualMagnitudes(magnitudes, confirmMw) {
  const res = await handleResponse(
    await fetch(`${API_BASE}/manual/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        magnitudes,
        magnitude_scale_confirmed_mw: confirmMw,
      }),
    })
  );
  return res.json();
}

export async function filterByLocation(records, siteLatitude, siteLongitude, radiusKm) {
  const res = await handleResponse(
    await fetch(`${API_BASE}/filter/location`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        records,
        site_latitude: Number(siteLatitude),
        site_longitude: Number(siteLongitude),
        radius_km: Number(radiusKm),
      }),
    })
  );
  return res.json();
}

export async function runAnalysis(payload) {
  const res = await handleResponse(
    await fetch(`${API_BASE}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  );
  return res.json();
}

export async function fetchSampleCsvFile() {
  const res = await handleResponse(await fetch(`${API_BASE}/samples/csv`));
  const blob = await res.blob();
  return new File([blob], 'synthetic_earthquake_catalog_Mw.csv', { type: 'text/csv' });
}

export async function downloadSampleDataset(fmt) {
  const res = await handleResponse(await fetch(`${API_BASE}/samples/${fmt}`));
  const blob = await res.blob();
  const filename = `synthetic_earthquake_catalog_Mw.${fmt}`;
  triggerBlobDownload(blob, filename);
}

export async function downloadFilteredDataset(fmt, records) {
  const res = await handleResponse(
    await fetch(`${API_BASE}/export/filtered/${fmt}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(records),
    })
  );
  const blob = await res.blob();
  triggerBlobDownload(blob, `seismopdf_filtered_dataset.${fmt}`);
}

export async function downloadResultsExport(fmt, analysis) {
  const res = await handleResponse(
    await fetch(`${API_BASE}/export/results/${fmt}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ analysis }),
    })
  );
  const blob = await res.blob();
  const ext = fmt === 'pdf' ? 'pdf' : fmt === 'xlsx' ? 'xlsx' : 'csv';
  const filename = fmt === 'pdf' ? 'seismopdf_analysis_report.pdf' : `seismopdf_results.${ext}`;
  triggerBlobDownload(blob, filename);
}

export function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
