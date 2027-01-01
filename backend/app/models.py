"""Pydantic data models for SeismoPDF API requests and responses."""

from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, field_validator


CANONICAL_COLUMNS = [
    "latitude",
    "longitude",
    "year",
    "month",
    "day",
    "magnitude",
    "depth",
    "hour",
    "minute",
    "second",
]


class EarthquakeRecord(BaseModel):
    """Represents a single earthquake event in GMT/UTC time with Mw magnitude."""

    serial_number: Optional[int] = None
    latitude: Optional[float] = Field(default=None, ge=-90.0, le=90.0)
    longitude: Optional[float] = Field(default=None, ge=-180.0, le=180.0)
    year: Optional[int] = Field(default=None, ge=2000, le=2100)
    month: Optional[int] = Field(default=None, ge=1, le=12)
    day: Optional[int] = Field(default=None, ge=1, le=31)
    hour: Optional[int] = Field(default=0, ge=0, le=23)
    minute: Optional[int] = Field(default=0, ge=0, le=59)
    second: Optional[float] = Field(default=0.0, ge=0.0, lt=60.0)
    magnitude: float
    depth: Optional[float] = Field(default=None, ge=0.0)
    datetime_utc: Optional[str] = None
    distance_km: Optional[float] = Field(default=None, ge=0.0)
    magnitude_scale: str = "Mw"


class ValidationErrorDetail(BaseModel):
    """Describes a validation failure for an uploaded dataset row."""

    row_number: int
    reason: str
    raw_row: Dict[str, Any] = Field(default_factory=dict)


class ParseResponse(BaseModel):
    """Response returned after parsing and validating an uploaded catalogue file."""

    filename: str
    file_type: str
    raw_columns: List[str]
    preview_rows: List[Dict[str, Any]]
    suggested_mapping: Dict[str, Optional[str]]
    mapping_used: Dict[str, Optional[str]]
    magnitude_scale_confirmed: bool
    detected_scale_column: Optional[str] = None
    detected_scale_values: List[str] = Field(default_factory=list)
    total_rows: int
    valid_rows: int
    invalid_rows: int
    validation_errors: List[ValidationErrorDetail]
    records: List[EarthquakeRecord]
    has_geographical_data: bool
    observed_min_mag: Optional[float] = None
    observed_max_mag: Optional[float] = None


class ManualInputRequest(BaseModel):
    """Manual entry of Mw magnitudes for Gutenberg-Richter PDF analysis."""

    magnitudes: List[float]
    magnitude_scale_confirmed_mw: bool = False

    @field_validator("magnitudes")
    @classmethod
    def check_magnitudes_not_empty(cls, v: List[float]) -> List[float]:
        if not v:
            raise ValueError("At least one earthquake magnitude (Mw) is required.")
        for mag in v:
            if mag < -2.0 or mag > 10.5:
                raise ValueError(f"Invalid Mw magnitude value: {mag}. Must be between -2.0 and 10.5.")
        return v


class FilterLocationRequest(BaseModel):
    """Request to filter earthquake records by Haversine distance from site."""

    records: List[EarthquakeRecord]
    site_latitude: float = Field(..., ge=-90.0, le=90.0)
    site_longitude: float = Field(..., ge=-180.0, le=180.0)
    radius_km: float = Field(..., gt=0.0, le=20038.0)


class FilterLocationResponse(BaseModel):
    """Result of geographical Haversine filtering."""

    site_latitude: float
    site_longitude: float
    radius_km: float
    total_records: int
    records_with_coordinates: int
    within_radius_count: int
    all_records_with_distance: List[EarthquakeRecord]
    filtered_records: List[EarthquakeRecord]
    observed_min_mag: Optional[float] = None
    observed_max_mag: Optional[float] = None


class AnalysisRequest(BaseModel):
    """Parameters for Gutenberg-Richter PDF/CDF and interval probability calculation."""

    records: List[EarthquakeRecord] = Field(default_factory=list)
    b_value: float
    m_min: float
    m_max: float
    magnitude_interval: float = 0.25
    magnitude_scale_confirmed_mw: bool = True
    total_earthquake_records: Optional[int] = None
    selected_radius_km: Optional[float] = None
    site_latitude: Optional[float] = None
    site_longitude: Optional[float] = None
    theoretical_only: bool = False

    @field_validator("b_value")
    @classmethod
    def validate_b_value(cls, v: float) -> float:
        if v <= 0:
            raise ValueError("Gutenberg-Richter b-value must be strictly greater than 0 (b > 0).")
        return v

    @field_validator("magnitude_interval")
    @classmethod
    def validate_interval(cls, v: float) -> float:
        if v <= 0:
            raise ValueError("Magnitude interval must be strictly greater than 0.")
        return v


class RecordResult(BaseModel):
    """Calculated PDF and CDF values for an individual earthquake record."""

    serial_number: int
    datetime_utc: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    distance_km: Optional[float] = None
    magnitude: float
    depth: Optional[float] = None
    eligible: bool
    unbounded_pdf_value: Optional[float] = None
    pdf_value: float
    cdf_value: float


class IntervalProbability(BaseModel):
    """Discrete magnitude interval probability P(Mj) = F(Mj+1) - F(Mj)."""

    index: int
    m_lower: float
    m_upper: float
    interval_label: str
    midpoint: float
    cdf_lower: float
    cdf_upper: float
    probability: float
    observed_count: int
    observed_relative_frequency: float


class AnalysisSummary(BaseModel):
    """High-level summary metrics for the Results Dashboard."""

    total_earthquake_records: int
    earthquakes_within_radius: int
    eligible_earthquakes: int
    minimum_magnitude: Optional[float] = None
    maximum_magnitude: Optional[float] = None
    average_magnitude: Optional[float] = None
    selected_b_value: float
    selected_m_min: float
    selected_m_max: float
    selected_interval: float
    selected_radius_km: Optional[float] = None
    site_latitude: Optional[float] = None
    site_longitude: Optional[float] = None
    total_probability: float
    numerical_integral_pdf: float
    normalization_valid: bool
    analysis_timestamp_utc: str
    disclaimer: str


class CurvesData(BaseModel):
    """Continuous theoretical Gutenberg-Richter curves over [Mmin, Mmax]."""

    magnitudes: List[float]
    unbounded_pdf: List[float]
    bounded_pdf: List[float]
    bounded_cdf: List[float]


class GutenbergRichterPlotData(BaseModel):
    """Observed vs theoretical Gutenberg-Richter frequency-magnitude data."""

    magnitudes: List[float]
    observed_cumulative_counts: List[int]
    observed_log10_n: List[Optional[float]]
    theoretical_cumulative_counts: List[float]
    theoretical_log10_n: List[Optional[float]]


class AnalysisResponse(BaseModel):
    """Complete mathematical output returned by the Python backend."""

    summary: AnalysisSummary
    record_results: List[RecordResult]
    interval_probabilities: List[IntervalProbability]
    curves: CurvesData
    gutenberg_richter_plot: GutenbergRichterPlotData


class ExportRequest(BaseModel):
    """Payload for exporting CSV, Excel, or PDF reports."""

    analysis: AnalysisResponse
    filtered_records: List[EarthquakeRecord] = Field(default_factory=list)
    chart_images: Optional[Dict[str, str]] = None  # optional base64 PNG data URLs from frontend or backend-rendered
