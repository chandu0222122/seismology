"""Automated mathematical validation tests against Jack W. Baker (2013), Chapter 2, Table 2.1."""

import math
import pytest

from app.math_engine import (
    bounded_gr_cdf,
    bounded_gr_pdf,
    discrete_interval_probabilities,
    filter_records_by_location,
    haversine_distance_km,
    run_gutenberg_richter_analysis,
    unbounded_gr_pdf,
)
from app.models import AnalysisRequest, EarthquakeRecord


def test_baker_2013_table_2_1_interval_probabilities():
    """Validate discrete probabilities against Baker (2013) Chapter 2 Table 2.1.

    Mmin = 5, Mmax = 8, b = 1, interval = 0.25
    Expected:
      5.00 to 5.25 = 0.4381
      5.25 to 5.50 = 0.2464
      5.50 to 5.75 = 0.1385
      5.75 to 6.00 = 0.0779
    """
    intervals, total_prob = discrete_interval_probabilities(
        b=1.0,
        m_min=5.0,
        m_max=8.0,
        interval=0.25,
    )

    assert len(intervals) == 12
    assert intervals[0].interval_label == "5.00 to 5.25"
    assert round(intervals[0].probability, 4) == 0.4381

    assert intervals[1].interval_label == "5.25 to 5.50"
    assert round(intervals[1].probability, 4) == 0.2464

    assert intervals[2].interval_label == "5.50 to 5.75"
    assert round(intervals[2].probability, 4) == 0.1385

    assert intervals[3].interval_label == "5.75 to 6.00"
    assert round(intervals[3].probability, 4) == 0.0779

    # Probability normalization check
    assert math.isclose(total_prob, 1.0, abs_tol=1e-9)


def test_pdf_and_cdf_boundary_conditions():
    """Verify bounded PDF/CDF boundaries and unbounded PDF formula."""
    b, m_min, m_max = 1.0, 5.0, 8.0

    # Below Mmin
    assert unbounded_gr_pdf(4.5, b, m_min) == 0.0
    assert bounded_gr_pdf(4.5, b, m_min, m_max) == 0.0
    assert bounded_gr_cdf(4.5, b, m_min, m_max) == 0.0

    # At Mmin
    assert math.isclose(bounded_gr_cdf(5.0, b, m_min, m_max), 0.0, abs_tol=1e-12)
    expected_pdf_at_min = (1.0 * math.log(10.0)) / (1.0 - 10.0 ** (-3.0))
    assert math.isclose(bounded_gr_pdf(5.0, b, m_min, m_max), expected_pdf_at_min, rel_tol=1e-9)

    # At Mmax
    assert math.isclose(bounded_gr_cdf(8.0, b, m_min, m_max), 1.0, abs_tol=1e-12)

    # Above Mmax
    assert bounded_gr_pdf(8.5, b, m_min, m_max) == 0.0
    assert bounded_gr_cdf(8.5, b, m_min, m_max) == 1.0


def test_haversine_geographical_filtering():
    """Verify Haversine distance calculation and radius filtering."""
    # Delhi (28.6139, 77.2090) to Agra (~180 km), Jaipur (~240 km), Mumbai (~1150 km)
    records = [
        EarthquakeRecord(serial_number=1, latitude=28.6139, longitude=77.2090, magnitude=4.2),  # 0 km
        EarthquakeRecord(serial_number=2, latitude=27.1767, longitude=78.0081, magnitude=4.8),  # Agra ~178 km
        EarthquakeRecord(serial_number=3, latitude=26.9124, longitude=75.7873, magnitude=5.3),  # Jaipur ~235 km
        EarthquakeRecord(serial_number=4, latitude=19.0760, longitude=72.8777, magnitude=5.9),  # Mumbai ~1150 km
    ]

    d_agra = haversine_distance_km(28.6139, 77.2090, 27.1767, 78.0081)
    assert 170.0 < d_agra < 190.0

    res_100 = filter_records_by_location(records, 28.6139, 77.2090, 100.0)
    assert res_100.within_radius_count == 1

    res_300 = filter_records_by_location(records, 28.6139, 77.2090, 300.0)
    assert res_300.within_radius_count == 3


def test_invalid_inputs_and_empty_dataset_rejected():
    """Ensure b <= 0, Mmax <= Mmin, unconfirmed Mw, and empty datasets raise ValueError."""
    sample_records = [EarthquakeRecord(serial_number=1, magnitude=5.5)]

    with pytest.raises(ValueError, match="b-value"):
        AnalysisRequest(records=sample_records, b_value=0.0, m_min=5.0, m_max=8.0)

    with pytest.raises(ValueError, match="Mmax"):
        run_gutenberg_richter_analysis(
            AnalysisRequest(records=sample_records, b_value=1.0, m_min=6.0, m_max=6.0)
        )

    with pytest.raises(ValueError, match="Moment Magnitude"):
        run_gutenberg_richter_analysis(
            AnalysisRequest(
                records=sample_records,
                b_value=1.0,
                m_min=5.0,
                m_max=8.0,
                magnitude_scale_confirmed_mw=False,
            )
        )

    with pytest.raises(ValueError, match="No earthquake records"):
        run_gutenberg_richter_analysis(
            AnalysisRequest(records=[], b_value=1.0, m_min=5.0, m_max=8.0, theoretical_only=False)
        )


def test_full_analysis_normalization_and_non_divisible_interval():
    """Verify total probability sums to 1.0 even when (Mmax - Mmin) is not divisible by interval."""
    records = [
        EarthquakeRecord(serial_number=1, magnitude=5.1),
        EarthquakeRecord(serial_number=2, magnitude=5.6),
        EarthquakeRecord(serial_number=3, magnitude=6.2),
        EarthquakeRecord(serial_number=4, magnitude=4.5),  # outside [5.0, 7.3]
    ]
    res = run_gutenberg_richter_analysis(
        AnalysisRequest(
            records=records,
            b_value=0.95,
            m_min=5.0,
            m_max=7.3,
            magnitude_interval=0.5,
            magnitude_scale_confirmed_mw=True,
        )
    )
    assert res.summary.eligible_earthquakes == 3
    assert res.summary.normalization_valid is True
    assert math.isclose(res.summary.total_probability, 1.0, abs_tol=1e-6)
    assert math.isclose(res.summary.numerical_integral_pdf, 1.0, abs_tol=1e-6)
    assert res.record_results[3].eligible is False
    assert res.record_results[3].pdf_value == 0.0
    assert res.record_results[3].cdf_value == 0.0
