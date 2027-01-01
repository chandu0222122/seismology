"""Integration tests for FastAPI endpoints."""

from fastapi.testclient import TestClient

from app.main import app
from app.sample_data import export_sample_bytes

client = TestClient(app)


def test_health_and_sample_download():
    r = client.get("/api/health")
    assert r.status_code == 200
    data = r.json()
    assert data["status"] == "ok"
    assert data["ncs_portal_url"] == "https://seismo.gov.in/data-portal/"

    for fmt in ["csv", "xlsx", "txt"]:
        sr = client.get(f"/api/samples/{fmt}")
        assert sr.status_code == 200
        assert len(sr.content) > 100


def test_end_to_end_upload_filter_analyze_export():
    csv_bytes, fname, _ = export_sample_bytes("csv")

    # 1. Upload & parse
    upload_resp = client.post(
        "/api/upload/parse",
        files={"file": (fname, csv_bytes, "text/csv")},
        data={"confirm_mw": "true"},
    )
    assert upload_resp.status_code == 200
    parsed = upload_resp.json()
    assert parsed["valid_rows"] == 180

    # 2. Geographical filter (New Delhi, 300 km)
    filter_resp = client.post(
        "/api/filter/location",
        json={
            "records": parsed["records"],
            "site_latitude": 28.6139,
            "site_longitude": 77.2090,
            "radius_km": 300,
        },
    )
    assert filter_resp.status_code == 200
    filtered = filter_resp.json()
    assert 0 < filtered["within_radius_count"] < 180

    # 3. Analyze Gutenberg-Richter distribution
    analyze_resp = client.post(
        "/api/analyze",
        json={
            "records": filtered["filtered_records"],
            "b_value": 1.0,
            "m_min": 5.0,
            "m_max": 8.0,
            "magnitude_interval": 0.25,
            "magnitude_scale_confirmed_mw": True,
            "total_earthquake_records": parsed["valid_rows"],
            "selected_radius_km": 300,
            "site_latitude": 28.6139,
            "site_longitude": 77.2090,
        },
    )
    assert analyze_resp.status_code == 200
    analysis = analyze_resp.json()
    assert analysis["summary"]["normalization_valid"] is True
    assert round(analysis["interval_probabilities"][0]["probability"], 4) == 0.4381

    # 4. Export CSV, XLSX, and PDF
    for fmt in ["csv", "xlsx", "pdf"]:
        exp = client.post(f"/api/export/results/{fmt}", json={"analysis": analysis})
        assert exp.status_code == 200
        assert len(exp.content) > 200

    filt_exp = client.post("/api/export/filtered/csv", json=filtered["filtered_records"])
    assert filt_exp.status_code == 200
