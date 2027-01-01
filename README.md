# SeismoPDF – Earthquake Magnitude Probability Density Analyzer

**SeismoPDF** is a full-stack scientific research web application for calculating conditional earthquake magnitude Probability Density Functions (PDF), Cumulative Distribution Functions (CDF), and discrete interval probabilities using the bounded Gutenberg-Richter recurrence relation, following **Chapter 2 of Jack W. Baker's *Introduction to Probabilistic Seismic Hazard Analysis* (2013)**.

> **Scientific Scope Notice:** SeismoPDF computes **conditional earthquake magnitude probability distributions** given that an earthquake occurs. It does **not** predict when an earthquake will occur. All magnitudes must be verified as **Moment Magnitude ($M_w$)**; non-$M_w$ scales are never silently treated as $M_w$.

---

## Features

- **Dual Data Input**:
  - **File Upload**: Drag-and-drop `.xlsx`, `.csv`, and `.txt` catalogues with automatic column detection, manual column mapping, GMT/UTC date-time validation (2000–present), and explicit $M_w$ scale verification.
  - **Manual Input**: Single or multiple $M_w$ values, editable $b$-value, $M_{\min}$, $M_{\max}$, and magnitude interval $\Delta M$.
  - **Official Data Portal Link**: Direct link to the [National Center for Seismology (NCS), India](https://seismo.gov.in/data-portal/) — no fabricated historical records.
  - **Synthetic Sample Datasets**: Downloadable `.xlsx`, `.csv`, and `.txt` datasets in `backend/samples/` clearly labelled as synthetic for software testing.
- **Geographical Haversine Filtering**:
  - Enter Site Latitude & Longitude or click directly on an interactive **React Leaflet / OpenStreetMap** view.
  - Preset (`100 km`, `300 km`, `500 km`) and custom search radii.
  - Magnitude-colored and sized epicentre markers with popup event details.
- **Python Scientific Engine (FastAPI + NumPy + SciPy + Pandas)**:
  - Unbounded PDF, Bounded CDF, Bounded PDF, and Discrete Interval Probabilities $P(M_j) = F(M_{j+1}) - F(M_j)$.
  - Numerical integration verification ($\int_{M_{\min}}^{M_{\max}} f(m)\,dm = 1$) using `scipy.integrate.quad` and discrete sum verification ($\sum P(M_j) = 1$).
- **Interactive Plotly.js Scientific Visualizations**:
  1. Probability Density Function curve (Bounded & Unbounded vs Observed)
  2. Cumulative Distribution Function curve
  3. Magnitude frequency histogram
  4. Discrete interval probability bar chart
  5. Gutenberg-Richter magnitude-frequency graph ($\log_{10} N(\ge M)$ vs $M$)
  6. Earthquake magnitude vs UTC time
  7. Geographical earthquake distribution map
- **Exports**:
  - Filtered earthquake dataset (`.csv`, `.xlsx`)
  - Calculated results (`.csv`, multi-sheet `.xlsx`)
  - High-resolution PNG chart downloads
  - Complete PDF analysis report (`ReportLab` + `Matplotlib`) with parameters, equations, figures, tables, and UTC timestamp.

---

## Mathematical Formulation (Baker, 2013, Chapter 2)

1. **Unbounded Gutenberg-Richter PDF**:
   $$f(m) = b \ln(10) \cdot 10^{-b(m - M_{\min})}$$
2. **Bounded Gutenberg-Richter CDF**:
   $$F(m) = \frac{1 - 10^{-b(m - M_{\min})}}{1 - 10^{-b(M_{\max} - M_{\min})}}$$
3. **Bounded Gutenberg-Richter PDF**:
   $$f(m) = \frac{b \ln(10) \cdot 10^{-b(m - M_{\min})}}{1 - 10^{-b(M_{\max} - M_{\min})}}$$
4. **Discrete Interval Probability**:
   $$P(M_j) = F(M_{j+1}) - F(M_j)$$

Reference: [Jack W. Baker (2013) — Intro to PSHA v2](https://www.jackwbaker.com/Publications/Baker_(2013)_Intro_to_PSHA_v2.pdf)

---

## Step-by-Step Windows Installation Instructions

### Prerequisites
1. **Python 3.11+** ([python.org/downloads](https://www.python.org/downloads/)) — check **"Add Python to PATH"** during installation.
2. **Node.js 20 LTS+** ([nodejs.org](https://nodejs.org/)).

### 1. Start the Python Backend (PowerShell / Command Prompt)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
*(If PowerShell blocks script activation, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` or activate via `.\.venv\Scripts\activate.bat` in Command Prompt.)*

### 2. Start the React Frontend (in a second terminal)
```powershell
cd frontend
npm install
npm run dev
```

### 3. Open the Application
- Frontend UI: `http://localhost:5173`
- Backend OpenAPI Docs: `http://127.0.0.1:8000/docs`

---

## Running with Docker

```bash
docker compose up --build
```
- Frontend UI: `http://localhost:5173`
- Backend API: `http://localhost:8000`

---

## Cloud Deployment (Vercel Frontend + Render/Railway Backend)

Because this repository contains both `frontend/` (React + Vite) and `backend/` (Python FastAPI + NumPy/SciPy/Pandas/ReportLab/Matplotlib), deploy them as two connected services:

### 1. Deploy the Backend (Render or Railway)
**Option A — Render (`render.yaml` included):**
1. Go to [render.com](https://render.com) → **New +** → **Blueprint** (or **Web Service**) and connect `chandu0222122/seismology`.
2. If creating a Web Service manually, set:
   - **Root Directory:** `backend`
   - **Runtime:** `Python 3`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
3. Once live, copy your backend URL (e.g. `https://seismopdf-backend.onrender.com`) and verify `https://<your-backend-url>/api/health`.

**Option B — Railway:**
1. Connect `chandu0222122/seismology` on [railway.app](https://railway.app), set Root Directory to `backend` (uses `backend/Dockerfile`), and generate a public domain.

### 2. Deploy the Frontend (Vercel — `vercel.json` included)
1. In Vercel → **Project Settings → Environment Variables**, add:
   - `VITE_API_BASE` = `https://<your-backend-url>/api` *(for example `https://seismopdf-backend.onrender.com/api`)*
2. Root `vercel.json` automatically builds `frontend/` and outputs `frontend/dist` (or you can set **Root Directory** to `frontend` with Framework Preset **Vite**).
3. Trigger a **Redeploy** in Vercel after setting `VITE_API_BASE`.

---

## Automated Validation Tests

Run the pytest suite (includes Baker 2013 Chapter 2 Table 2.1 validation, boundary checks, Haversine filtering, parser tests, non-$M_w$ scale rejection, empty datasets, and full API end-to-end tests):

```bash
cd backend
pytest -v
```
# seismology
