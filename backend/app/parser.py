"""Dataset parsing, column auto-detection, and validation for SeismoPDF.

Supports .xlsx, .csv, and .txt files matching the canonical structure:
Latitude | Longitude | Year | Month | Day | Magnitude | Depth | Hour | Minute | Second
"""

from datetime import datetime, timezone
import io
import re
from typing import Any, Dict, List, Optional, Tuple

import pandas as pd

from .models import (
    CANONICAL_COLUMNS,
    EarthquakeRecord,
    ParseResponse,
    ValidationErrorDetail,
)

COLUMN_ALIASES: Dict[str, List[str]] = {
    "latitude": ["latitude", "lat", "epicenterlat", "epicentrelat", "y"],
    "longitude": ["longitude", "lon", "long", "lng", "epicenterlon", "epicentrelon", "x"],
    "year": ["year", "yr", "yyyy"],
    "month": ["month", "mon", "mo", "mm"],
    "day": ["day", "dy", "dd"],
    "magnitude": ["magnitude", "mag", "mw", "momentmagnitude", "m"],
    "depth": ["depth", "dep", "depthkm", "focaldepth", "depth_km"],
    "hour": ["hour", "hr", "hh"],
    "minute": ["minute", "min", "mi"],
    "second": ["second", "sec", "ss"],
}

SCALE_COLUMN_ALIASES = [
    "magnitudetype",
    "magtype",
    "scale",
    "magscale",
    "mtype",
    "type",
]


def _normalize_col_name(col: str) -> str:
    """Normalize a column header for alias matching."""
    cleaned = re.sub(r"\(.*?\)", "", str(col))
    cleaned = re.sub(r"[^a-zA-Z0-9]", "", cleaned).lower()
    return cleaned


def detect_column_mapping(columns: List[str]) -> Dict[str, Optional[str]]:
    """Automatically map raw dataset headers to canonical earthquake fields."""
    mapping: Dict[str, Optional[str]] = {field: None for field in CANONICAL_COLUMNS}
    used_cols = set()

    # Pass 1: exact normalized match
    for field in CANONICAL_COLUMNS:
        for col in columns:
            if col in used_cols:
                continue
            if _normalize_col_name(col) == field:
                mapping[field] = col
                used_cols.add(col)
                break

    # Pass 2: alias list match
    for field in CANONICAL_COLUMNS:
        if mapping[field] is not None:
            continue
        aliases = COLUMN_ALIASES[field]
        for alias in aliases:
            for col in columns:
                if col in used_cols:
                    continue
                if _normalize_col_name(col) == alias:
                    mapping[field] = col
                    used_cols.add(col)
                    break
            if mapping[field] is not None:
                break

    return mapping


def detect_scale_column(columns: List[str]) -> Optional[str]:
    """Detect if the file includes an explicit magnitude scale column."""
    for col in columns:
        if _normalize_col_name(col) in SCALE_COLUMN_ALIASES:
            return col
    return None


def _read_dataframe(file_bytes: bytes, filename: str) -> Tuple[pd.DataFrame, str]:
    """Load bytes into a Pandas DataFrame based on file extension."""
    if not file_bytes or len(file_bytes.strip()) == 0:
        raise ValueError("Uploaded file is empty.")

    lower_name = filename.lower()
    if lower_name.endswith(".xlsx") or lower_name.endswith(".xls"):
        try:
            df = pd.read_excel(io.BytesIO(file_bytes), engine="openpyxl")
        except Exception as exc:
            raise ValueError(f"Failed to read Excel file: {exc}") from exc
        file_type = "xlsx"
    elif lower_name.endswith(".csv"):
        try:
            df = pd.read_csv(io.BytesIO(file_bytes))
        except Exception as exc:
            raise ValueError(f"Failed to read CSV file: {exc}") from exc
        file_type = "csv"
    elif lower_name.endswith(".txt"):
        text = file_bytes.decode("utf-8", errors="replace")
        # Ignore comment lines starting with '#'
        lines = [ln for ln in text.splitlines() if ln.strip() and not ln.strip().startswith("#")]
        if not lines:
            raise ValueError("Uploaded TXT file contains no data rows.")
        cleaned_text = "\n".join(lines)
        header = lines[0]
        if "\t" in header:
            sep = "\t"
        elif "|" in header:
            sep = "|"
        elif "," in header:
            sep = ","
        elif ";" in header:
            sep = ";"
        else:
            sep = r"\s+"
        try:
            df = pd.read_csv(io.StringIO(cleaned_text), sep=sep, engine="python")
        except Exception as exc:
            raise ValueError(f"Failed to parse TXT file: {exc}") from exc
        file_type = "txt"
    else:
        raise ValueError("Unsupported file format. Please upload .xlsx, .csv, or .txt.")

    if df.empty:
        raise ValueError("Uploaded file contains headers but no earthquake rows.")

    df.columns = [str(c).strip() for c in df.columns]
    return df, file_type


def _clean_cell(val: Any) -> Any:
    """Convert pandas/numpy scalars and NaNs into JSON-safe Python primitives."""
    if pd.isna(val):
        return None
    if hasattr(val, "item"):
        return val.item()
    return val


def _to_float(val: Any) -> Optional[float]:
    if val is None or (isinstance(val, float) and pd.isna(val)):
        return None
    if isinstance(val, str) and not val.strip():
        return None
    return float(val)


def _to_int(val: Any) -> Optional[int]:
    if val is None or (isinstance(val, float) and pd.isna(val)):
        return None
    if isinstance(val, str) and not val.strip():
        return None
    f_val = float(val)
    if not f_val.is_integer():
        raise ValueError(f"Expected integer, got {val}")
    return int(f_val)


def parse_earthquake_file(
    file_bytes: bytes,
    filename: str,
    custom_mapping: Optional[Dict[str, Optional[str]]] = None,
    confirm_mw: bool = False,
) -> ParseResponse:
    """Parse, map, and validate an uploaded earthquake catalogue file."""
    df, file_type = _read_dataframe(file_bytes, filename)
    raw_columns = list(df.columns)
    suggested_mapping = detect_column_mapping(raw_columns)

    mapping_used = dict(suggested_mapping)
    if custom_mapping:
        for field in CANONICAL_COLUMNS:
            if field in custom_mapping:
                mapped_col = custom_mapping[field]
                mapping_used[field] = mapped_col if mapped_col in raw_columns else None

    scale_col = detect_scale_column(raw_columns)
    detected_scales: List[str] = []
    if scale_col:
        detected_scales = sorted(
            {str(v).strip() for v in df[scale_col].dropna().tolist() if str(v).strip()}
        )

    preview_rows: List[Dict[str, Any]] = []
    for _, row in df.head(50).iterrows():
        preview_rows.append({col: _clean_cell(row[col]) for col in raw_columns})

    valid_records: List[EarthquakeRecord] = []
    validation_errors: List[ValidationErrorDetail] = []

    current_max_year = max(datetime.now(timezone.utc).year + 1, 2030)

    for idx, row in df.iterrows():
        row_num = int(idx) + 1
        raw_dict = {col: _clean_cell(row[col]) for col in raw_columns}
        reasons: List[str] = []

        # Magnitude is strictly required
        mag_col = mapping_used.get("magnitude")
        mag_val: Optional[float] = None
        if not mag_col:
            reasons.append("Magnitude column is not mapped.")
        else:
            try:
                mag_val = _to_float(row[mag_col])
                if mag_val is None:
                    reasons.append("Missing magnitude value.")
                elif mag_val < -2.0 or mag_val > 10.5:
                    reasons.append(f"Magnitude {mag_val} out of valid range [-2.0, 10.5].")
            except (ValueError, TypeError):
                reasons.append(f"Invalid numeric magnitude '{raw_dict.get(mag_col)}'.")

        # Check explicit scale column if present — never silently treat non-Mw as Mw
        mag_scale = "Mw"
        if scale_col:
            raw_scale = _clean_cell(row[scale_col])
            if raw_scale is not None:
                scale_str = str(raw_scale).strip()
                mag_scale = scale_str
                if scale_str.lower() != "mw":
                    reasons.append(
                        f"Magnitude scale '{scale_str}' is not Mw. Non-Mw scales are not silently treated as Mw."
                    )

        # Coordinates (both required if either is mapped, or optional if dataset is magnitude-only)
        lat_col = mapping_used.get("latitude")
        lon_col = mapping_used.get("longitude")
        lat_val: Optional[float] = None
        lon_val: Optional[float] = None

        if lat_col:
            try:
                lat_val = _to_float(row[lat_col])
                if lat_val is None:
                    reasons.append("Missing latitude.")
                elif lat_val < -90.0 or lat_val > 90.0:
                    reasons.append(f"Latitude {lat_val} out of range [-90, 90].")
            except (ValueError, TypeError):
                reasons.append(f"Invalid latitude '{raw_dict.get(lat_col)}'.")

        if lon_col:
            try:
                lon_val = _to_float(row[lon_col])
                if lon_val is None:
                    reasons.append("Missing longitude.")
                elif lon_val < -180.0 or lon_val > 180.0:
                    reasons.append(f"Longitude {lon_val} out of range [-180, 180].")
            except (ValueError, TypeError):
                reasons.append(f"Invalid longitude '{raw_dict.get(lon_col)}'.")

        # Depth
        depth_col = mapping_used.get("depth")
        depth_val: Optional[float] = None
        if depth_col:
            try:
                depth_val = _to_float(row[depth_col])
                if depth_val is not None and depth_val < 0.0:
                    reasons.append(f"Depth {depth_val} cannot be negative.")
            except (ValueError, TypeError):
                reasons.append(f"Invalid depth '{raw_dict.get(depth_col)}'.")

        # Date & GMT/UTC timestamp
        year_col = mapping_used.get("year")
        month_col = mapping_used.get("month")
        day_col = mapping_used.get("day")
        hour_col = mapping_used.get("hour")
        min_col = mapping_used.get("minute")
        sec_col = mapping_used.get("second")

        year_val: Optional[int] = None
        month_val: Optional[int] = None
        day_val: Optional[int] = None
        hour_val: int = 0
        min_val: int = 0
        sec_val: float = 0.0
        datetime_utc: Optional[str] = None

        has_date_cols = any([year_col, month_col, day_col])
        if has_date_cols:
            try:
                year_val = _to_int(row[year_col]) if year_col else None
                month_val = _to_int(row[month_col]) if month_col else None
                day_val = _to_int(row[day_col]) if day_col else None
                hour_val = (_to_int(row[hour_col]) or 0) if hour_col else 0
                min_val = (_to_int(row[min_col]) or 0) if min_col else 0
                sec_val = (_to_float(row[sec_col]) or 0.0) if sec_col else 0.0

                if year_val is None or month_val is None or day_val is None:
                    reasons.append("Missing Year, Month, or Day value.")
                elif year_val < 2000 or year_val > current_max_year:
                    reasons.append(
                        f"Year {year_val} is outside supported range (2000 to latest available)."
                    )
                else:
                    sec_int = int(sec_val)
                    if not (0.0 <= sec_val < 60.0):
                        raise ValueError(f"Second {sec_val} out of [0, 60)")
                    dt = datetime(
                        year_val,
                        month_val,
                        day_val,
                        hour_val,
                        min_val,
                        sec_int,
                        tzinfo=timezone.utc,
                    )
                    frac = sec_val - sec_int
                    if frac > 0:
                        datetime_utc = dt.strftime("%Y-%m-%d %H:%M:") + f"{sec_val:05.2f} UTC"
                    else:
                        datetime_utc = dt.strftime("%Y-%m-%d %H:%M:%S UTC")
            except (ValueError, TypeError) as exc:
                reasons.append(f"Invalid GMT/UTC date/time: {exc}")

        if reasons:
            validation_errors.append(
                ValidationErrorDetail(
                    row_number=row_num,
                    reason="; ".join(reasons),
                    raw_row=raw_dict,
                )
            )
            continue

        assert mag_val is not None
        valid_records.append(
            EarthquakeRecord(
                serial_number=len(valid_records) + 1,
                latitude=lat_val,
                longitude=lon_val,
                year=year_val,
                month=month_val,
                day=day_val,
                hour=hour_val,
                minute=min_val,
                second=sec_val,
                magnitude=round(mag_val, 4),
                depth=round(depth_val, 3) if depth_val is not None else None,
                datetime_utc=datetime_utc,
                magnitude_scale=mag_scale,
            )
        )

    all_scale_mw = (
        bool(detected_scales) and all(s.lower() == "mw" for s in detected_scales)
    )
    magnitude_scale_confirmed = bool(confirm_mw or all_scale_mw)

    mags = [r.magnitude for r in valid_records]
    has_geo = any(r.latitude is not None and r.longitude is not None for r in valid_records)

    return ParseResponse(
        filename=filename,
        file_type=file_type,
        raw_columns=raw_columns,
        preview_rows=preview_rows,
        suggested_mapping=suggested_mapping,
        mapping_used=mapping_used,
        magnitude_scale_confirmed=magnitude_scale_confirmed,
        detected_scale_column=scale_col,
        detected_scale_values=detected_scales,
        total_rows=len(df),
        valid_rows=len(valid_records),
        invalid_rows=len(validation_errors),
        validation_errors=validation_errors[:100],
        records=valid_records,
        has_geographical_data=has_geo,
        observed_min_mag=min(mags) if mags else None,
        observed_max_mag=max(mags) if mags else None,
    )
