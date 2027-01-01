"""Deterministic synthetic sample dataset generator for SeismoPDF.

NOTE: All sample datasets generated here are 100% SYNTHETIC for software testing
and educational demonstration only. They are NOT historical earthquake records.
For official Indian earthquake catalogues, users should download data directly from
the National Center for Seismology (NCS), India: https://seismo.gov.in/data-portal/
"""

import io
from pathlib import Path
from typing import Tuple

import numpy as np
import pandas as pd

SAMPLES_DIR = Path(__file__).resolve().parent.parent / "samples"

COLUMNS = [
    "Latitude",
    "Longitude",
    "Year",
    "Month",
    "Day",
    "Magnitude",
    "Depth",
    "Hour",
    "Minute",
    "Second",
]


def build_synthetic_dataframe(n_events: int = 180, seed: int = 2013) -> pd.DataFrame:
    """Create a deterministic synthetic catalogue with Mw magnitudes and UTC timestamps.

    Centered around New Delhi (28.6139 N, 77.2090 E) with radial dispersion
    between ~15 km and ~750 km so 100 km / 300 km / 500 km radius filters produce
    distinct subsets for testing and demonstration.
    """
    rng = np.random.default_rng(seed)

    center_lat = 28.6139
    center_lon = 77.2090

    # Generate radial distances (km) and bearings so all radius presets filter cleanly
    distances_km = np.concatenate([
        rng.uniform(15.0, 95.0, size=35),     # inside 100 km
        rng.uniform(105.0, 290.0, size=55),   # between 100 and 300 km
        rng.uniform(305.0, 490.0, size=50),   # between 300 and 500 km
        rng.uniform(510.0, 820.0, size=n_events - 140),  # outside 500 km
    ])
    rng.shuffle(distances_km)
    bearings = rng.uniform(0.0, 2.0 * np.pi, size=n_events)

    # Approximate degree offsets from center
    d_lat = (distances_km * np.cos(bearings)) / 111.19
    d_lon = (distances_km * np.sin(bearings)) / (111.19 * np.cos(np.radians(center_lat)))

    lats = np.round(center_lat + d_lat, 4)
    lons = np.round(center_lon + d_lon, 4)

    # Sample synthetic Mw magnitudes from a bounded Gutenberg-Richter distribution (b=1.0, [3.0, 7.2])
    b = 1.0
    m_min, m_max = 3.0, 7.2
    u = rng.uniform(0.0, 1.0, size=n_events)
    denom = 1.0 - 10.0 ** (-b * (m_max - m_min))
    mags = m_min - (1.0 / b) * np.log10(1.0 - u * denom)
    mags = np.round(mags, 2)

    depths = np.round(rng.lognormal(mean=2.6, sigma=0.6, size=n_events), 1)
    depths = np.clip(depths, 2.0, 160.0)

    years = rng.integers(2000, 2026, size=n_events)
    months = rng.integers(1, 13, size=n_events)
    days = rng.integers(1, 29, size=n_events)  # safe across all months
    hours = rng.integers(0, 24, size=n_events)
    minutes = rng.integers(0, 60, size=n_events)
    seconds = np.round(rng.uniform(0.0, 59.9, size=n_events), 1)

    df = pd.DataFrame(
        {
            "Latitude": lats,
            "Longitude": lons,
            "Year": years,
            "Month": months,
            "Day": days,
            "Magnitude": mags,
            "Depth": depths,
            "Hour": hours,
            "Minute": minutes,
            "Second": seconds,
        },
        columns=COLUMNS,
    )
    df = df.sort_values(["Year", "Month", "Day", "Hour", "Minute", "Second"]).reset_index(drop=True)
    return df


def export_sample_bytes(fmt: str) -> Tuple[bytes, str, str]:
    """Return (bytes, filename, media_type) for a synthetic sample dataset ('csv', 'xlsx', 'txt')."""
    df = build_synthetic_dataframe()
    fmt_clean = fmt.lower().strip().lstrip(".")

    if fmt_clean == "csv":
        buf = io.StringIO()
        df.to_csv(buf, index=False)
        return (
            buf.getvalue().encode("utf-8"),
            "synthetic_earthquake_catalog_Mw.csv",
            "text/csv",
        )
    if fmt_clean == "xlsx":
        buf = io.BytesIO()
        with pd.ExcelWriter(buf, engine="openpyxl") as writer:
            df.to_excel(writer, index=False, sheet_name="Synthetic_Mw_Catalog")
            notes = pd.DataFrame(
                {
                    "Notice": [
                        "SYNTHETIC DATASET FOR TESTING ONLY — NOT HISTORICAL EARTHQUAKE RECORDS.",
                        "Magnitude Scale: Mw (Moment Magnitude).",
                        "Timestamps: GMT/UTC (2000-2025).",
                        "Official Indian Earthquake Data Portal: https://seismo.gov.in/data-portal/",
                    ]
                }
            )
            notes.to_excel(writer, index=False, sheet_name="SYNTHETIC_NOTICE")
        return (
            buf.getvalue(),
            "synthetic_earthquake_catalog_Mw.xlsx",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )
    if fmt_clean == "txt":
        header_comment = (
            "# SYNTHETIC EARTHQUAKE CATALOGUE FOR TESTING ONLY (NOT HISTORICAL DATA)\n"
            "# Magnitude Scale: Mw | Timestamps: GMT/UTC\n"
        )
        tab_data = df.to_csv(sep="\t", index=False)
        return (
            (header_comment + tab_data).encode("utf-8"),
            "synthetic_earthquake_catalog_Mw.txt",
            "text/plain",
        )
    raise ValueError(f"Unsupported sample format: {fmt}. Use 'csv', 'xlsx', or 'txt'.")


def ensure_sample_files_on_disk() -> None:
    """Write synthetic sample XLSX, CSV, and TXT files into backend/samples/."""
    SAMPLES_DIR.mkdir(parents=True, exist_ok=True)
    for fmt, fname in [
        ("xlsx", "synthetic_earthquake_catalog.xlsx"),
        ("csv", "synthetic_earthquake_catalog.csv"),
        ("txt", "synthetic_earthquake_catalog.txt"),
    ]:
        data, _, _ = export_sample_bytes(fmt)
        (SAMPLES_DIR / fname).write_bytes(data)
