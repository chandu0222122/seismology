"""FastAPI application entrypoint for SeismoPDF."""

from contextlib import asynccontextmanager
import json
from typing import Dict, List, Optional

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response

from .exporter import (
    export_analysis_pdf,
    export_filtered_dataset_csv,
    export_filtered_dataset_xlsx,
    export_results_csv,
    export_results_xlsx,
)
from .math_engine import (
    CONDITIONAL_DISCLAIMER,
    filter_records_by_location,
    run_gutenberg_richter_analysis,
)
from .models import (
    AnalysisRequest,
    AnalysisResponse,
    EarthquakeRecord,
    ExportRequest,
    FilterLocationRequest,
    FilterLocationResponse,
    ManualInputRequest,
    ParseResponse,
)
from .parser import parse_earthquake_file
from .sample_data import ensure_sample_files_on_disk, export_sample_bytes


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Ensure synthetic sample datasets exist on startup."""
    ensure_sample_files_on_disk()
    yield


app = FastAPI(
    title="SeismoPDF – Earthquake Magnitude Probability Density Analyzer API",
    version="1.0.0",
    description=(
        "Calculates Gutenberg-Richter earthquake magnitude PDFs, CDFs, and discrete "
        "interval probabilities following Jack W. Baker (2013), Chapter 2."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check() -> Dict[str, str]:
    """Return service status, reference metadata, and scientific disclaimer."""
    return {
        "status": "ok",
        "application": "SeismoPDF",
        "ncs_portal_url": "https://seismo.gov.in/data-portal/",
        "reference_url": "https://www.jackwbaker.com/Publications/Baker_(2013)_Intro_to_PSHA_v2.pdf",
        "disclaimer": CONDITIONAL_DISCLAIMER,
    }


@app.get("/api/samples/{fmt}")
def download_sample_dataset(fmt: str):
    """Download a synthetic sample earthquake catalogue (.xlsx, .csv, or .txt)."""
    try:
        content, filename, media_type = export_sample_bytes(fmt)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return Response(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@app.post("/api/upload/parse", response_model=ParseResponse)
async def upload_and_parse_file(
    file: UploadFile = File(...),
    column_mapping: Optional[str] = Form(default=None),
    confirm_mw: bool = Form(default=False),
) -> ParseResponse:
    """Parse an uploaded .xlsx, .csv, or .txt earthquake catalogue and validate rows."""
    raw_bytes = await file.read()
    filename = file.filename or "uploaded_dataset.csv"

    parsed_mapping: Optional[Dict[str, Optional[str]]] = None
    if column_mapping:
        try:
            loaded = json.loads(column_mapping)
            if not isinstance(loaded, dict):
                raise ValueError("column_mapping must be a JSON object.")
            parsed_mapping = loaded
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Invalid column_mapping JSON: {exc}") from exc

    try:
        return parse_earthquake_file(
            file_bytes=raw_bytes,
            filename=filename,
            custom_mapping=parsed_mapping,
            confirm_mw=confirm_mw,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/manual/validate")
def validate_manual_magnitudes(payload: ManualInputRequest):
    """Convert manually entered Mw values into validated EarthquakeRecord objects."""
    if not payload.magnitude_scale_confirmed_mw:
        raise HTTPException(
            status_code=400,
            detail="Please confirm that all manually entered magnitudes are Moment Magnitude (Mw).",
        )

    records: List[EarthquakeRecord] = [
        EarthquakeRecord(
            serial_number=idx,
            magnitude=round(float(m), 4),
            magnitude_scale="Mw",
        )
        for idx, m in enumerate(payload.magnitudes, start=1)
    ]
    mags = [r.magnitude for r in records]
    return {
        "count": len(records),
        "observed_min_mag": min(mags),
        "observed_max_mag": max(mags),
        "records": records,
    }


@app.post("/api/filter/location", response_model=FilterLocationResponse)
def filter_by_location(payload: FilterLocationRequest) -> FilterLocationResponse:
    """Filter uploaded earthquake records by Haversine distance from site coordinates."""
    if not payload.records:
        raise HTTPException(status_code=400, detail="Cannot filter an empty earthquake dataset.")
    try:
        return filter_records_by_location(
            records=payload.records,
            site_latitude=payload.site_latitude,
            site_longitude=payload.site_longitude,
            radius_km=payload.radius_km,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/analyze", response_model=AnalysisResponse)
def analyze_distribution(payload: AnalysisRequest) -> AnalysisResponse:
    """Run Gutenberg-Richter PDF, CDF, and discrete interval probability calculations."""
    try:
        return run_gutenberg_richter_analysis(payload)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/export/filtered/{fmt}")
def export_filtered_dataset(fmt: str, records: List[EarthquakeRecord]):
    """Download filtered earthquake records as CSV or Excel (.xlsx)."""
    if not records:
        raise HTTPException(status_code=400, detail="No filtered records to export.")
    fmt_clean = fmt.lower().strip()
    if fmt_clean == "csv":
        data = export_filtered_dataset_csv(records)
        return Response(
            content=data,
            media_type="text/csv",
            headers={"Content-Disposition": 'attachment; filename="seismopdf_filtered_dataset.csv"'},
        )
    if fmt_clean == "xlsx":
        data = export_filtered_dataset_xlsx(records)
        return Response(
            content=data,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": 'attachment; filename="seismopdf_filtered_dataset.xlsx"'},
        )
    raise HTTPException(status_code=400, detail="Unsupported format. Use 'csv' or 'xlsx'.")


@app.post("/api/export/results/{fmt}")
def export_calculated_results(fmt: str, payload: ExportRequest):
    """Download calculated Gutenberg-Richter analysis results as CSV, Excel, or PDF report."""
    fmt_clean = fmt.lower().strip()
    if fmt_clean == "csv":
        data = export_results_csv(payload.analysis)
        return Response(
            content=data,
            media_type="text/csv",
            headers={"Content-Disposition": 'attachment; filename="seismopdf_results.csv"'},
        )
    if fmt_clean == "xlsx":
        data = export_results_xlsx(payload.analysis)
        return Response(
            content=data,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": 'attachment; filename="seismopdf_results.xlsx"'},
        )
    if fmt_clean == "pdf":
        data = export_analysis_pdf(payload.analysis)
        return Response(
            content=data,
            media_type="application/pdf",
            headers={"Content-Disposition": 'attachment; filename="seismopdf_analysis_report.pdf"'},
        )
    raise HTTPException(status_code=400, detail="Unsupported format. Use 'csv', 'xlsx', or 'pdf'.")
