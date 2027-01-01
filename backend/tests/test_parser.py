"""Tests for file parsing (.xlsx, .csv, .txt), column detection, validation, and Mw checks."""

import pytest

from app.parser import parse_earthquake_file
from app.sample_data import export_sample_bytes


@pytest.mark.parametrize("fmt,ext", [("csv", "csv"), ("xlsx", "xlsx"), ("txt", "txt")])
def test_parse_synthetic_sample_formats(fmt, ext):
    """Verify CSV, XLSX, and TXT synthetic sample datasets parse cleanly."""
    content, filename, _ = export_sample_bytes(fmt)
    assert filename.endswith(f".{ext}")

    parsed = parse_earthquake_file(content, filename, confirm_mw=True)
    assert parsed.total_rows == 180
    assert parsed.valid_rows == 180
    assert parsed.invalid_rows == 0
    assert parsed.has_geographical_data is True
    assert parsed.magnitude_scale_confirmed is True
    assert parsed.mapping_used["latitude"] == "Latitude"
    assert parsed.mapping_used["magnitude"] == "Magnitude"


def test_parse_rejects_empty_file():
    """Verify empty files raise a clear ValueError."""
    with pytest.raises(ValueError, match="empty"):
        parse_earthquake_file(b"", "empty.csv")

    with pytest.raises(ValueError, match="no earthquake rows"):
        parse_earthquake_file(
            b"Latitude,Longitude,Year,Month,Day,Magnitude,Depth,Hour,Minute,Second\n",
            "header_only.csv",
        )


def test_parse_flags_non_mw_and_invalid_rows():
    """Ensure non-Mw magnitude scales are NOT silently treated as Mw, and bad dates/coords fail."""
    csv_data = (
        "Latitude,Longitude,Year,Month,Day,Magnitude,Magnitude_Type,Depth,Hour,Minute,Second\n"
        "28.6,77.2,2020,5,14,5.2,Mw,10.0,8,15,30\n"
        "28.7,77.3,2021,6,10,4.8,ML,12.0,9,20,0\n"
        "95.0,77.3,2021,6,10,4.8,Mw,12.0,9,20,0\n"
        "28.7,77.3,1998,6,10,5.0,Mw,12.0,9,20,0\n"
    ).encode("utf-8")

    parsed = parse_earthquake_file(csv_data, "mixed_scales.csv", confirm_mw=False)
    assert parsed.total_rows == 4
    assert parsed.valid_rows == 1
    assert parsed.invalid_rows == 3
    assert parsed.magnitude_scale_confirmed is False
    assert "ML" in parsed.detected_scale_values
    reasons = [e.reason for e in parsed.validation_errors]
    assert any("not Mw" in r for r in reasons)
    assert any("Latitude" in r for r in reasons)
    assert any("outside supported range" in r for r in reasons)
