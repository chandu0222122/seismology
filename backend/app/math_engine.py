"""Mathematical engine for Gutenberg-Richter magnitude distribution and Haversine filtering.

Implements Chapter 2 of Jack W. Baker (2013),
"Introduction to Probabilistic Seismic Hazard Analysis", Version 2.
All calculations represent conditional earthquake magnitude distributions
given occurrence and do not predict when an earthquake will occur.
"""

from datetime import datetime, timezone
import math
from typing import List, Optional, Tuple

import numpy as np
from scipy import integrate

from .models import (
    AnalysisRequest,
    AnalysisResponse,
    AnalysisSummary,
    CurvesData,
    EarthquakeRecord,
    FilterLocationResponse,
    GutenbergRichterPlotData,
    IntervalProbability,
    RecordResult,
)

EARTH_RADIUS_KM = 6371.0088
LN_10 = math.log(10.0)
TOLERANCE = 1e-6
CONDITIONAL_DISCLAIMER = (
    "This application calculates conditional earthquake magnitude probability distributions "
    "based on the Gutenberg-Richter recurrence model (Baker, 2013, Chapter 2) and does NOT "
    "predict when an earthquake will occur."
)


def haversine_distance_km(
    lat1_deg: float, lon1_deg: float, lat2_deg: float, lon2_deg: float
) -> float:
    """Calculate great-circle distance (km) between two WGS84 points using Haversine formula."""
    lat1 = math.radians(lat1_deg)
    lon1 = math.radians(lon1_deg)
    lat2 = math.radians(lat2_deg)
    lon2 = math.radians(lon2_deg)

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = (
        math.sin(dlat / 2.0) ** 2
        + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2.0) ** 2
    )
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(max(0.0, 1.0 - a)))
    return EARTH_RADIUS_KM * c


def filter_records_by_location(
    records: List[EarthquakeRecord],
    site_latitude: float,
    site_longitude: float,
    radius_km: float,
) -> FilterLocationResponse:
    """Filter earthquake records within radius_km of (site_latitude, site_longitude)."""
    if radius_km <= 0:
        raise ValueError("Search radius must be strictly positive.")

    all_with_dist: List[EarthquakeRecord] = []
    filtered: List[EarthquakeRecord] = []
    coords_count = 0

    for idx, rec in enumerate(records, start=1):
        rec_copy = rec.model_copy()
        if rec_copy.serial_number is None:
            rec_copy.serial_number = idx

        if rec_copy.latitude is not None and rec_copy.longitude is not None:
            coords_count += 1
            dist = haversine_distance_km(
                site_latitude, site_longitude, rec_copy.latitude, rec_copy.longitude
            )
            rec_copy.distance_km = round(dist, 4)
            all_with_dist.append(rec_copy)
            if dist <= radius_km + 1e-9:
                filtered.append(rec_copy)
        else:
            all_with_dist.append(rec_copy)

    mags = [r.magnitude for r in filtered]
    return FilterLocationResponse(
        site_latitude=site_latitude,
        site_longitude=site_longitude,
        radius_km=radius_km,
        total_records=len(records),
        records_with_coordinates=coords_count,
        within_radius_count=len(filtered),
        all_records_with_distance=all_with_dist,
        filtered_records=filtered,
        observed_min_mag=min(mags) if mags else None,
        observed_max_mag=max(mags) if mags else None,
    )


def unbounded_gr_pdf(m: float, b: float, m_min: float) -> float:
    """Equation A: Unbounded Gutenberg-Richter PDF for m >= Mmin.

    f(m) = b * ln(10) * 10^[-b * (m - Mmin)]
    """
    if m < m_min:
        return 0.0
    return b * LN_10 * (10.0 ** (-b * (m - m_min)))


def bounded_gr_cdf(m: float, b: float, m_min: float, m_max: float) -> float:
    """Equation B: Bounded Gutenberg-Richter CDF over [Mmin, Mmax].

    F(m) = (1 - 10^[-b * (m - Mmin)]) / (1 - 10^[-b * (Mmax - Mmin)])
    """
    if m <= m_min:
        return 0.0
    if m >= m_max:
        return 1.0
    denom = 1.0 - (10.0 ** (-b * (m_max - m_min)))
    numer = 1.0 - (10.0 ** (-b * (m - m_min)))
    return numer / denom


def bounded_gr_pdf(m: float, b: float, m_min: float, m_max: float) -> float:
    """Equation C: Bounded Gutenberg-Richter PDF over [Mmin, Mmax].

    f(m) = (b * ln(10) * 10^[-b * (m - Mmin)]) / (1 - 10^[-b * (Mmax - Mmin)])
    """
    if m < m_min or m > m_max:
        return 0.0
    denom = 1.0 - (10.0 ** (-b * (m_max - m_min)))
    numer = b * LN_10 * (10.0 ** (-b * (m - m_min)))
    return numer / denom


def build_magnitude_edges(m_min: float, m_max: float, interval: float) -> List[float]:
    """Build ordered bin edges partitioning [m_min, m_max] by magnitude interval."""
    if m_max <= m_min:
        raise ValueError("Maximum magnitude (Mmax) must be strictly greater than Mmin.")
    if interval <= 0:
        raise ValueError("Magnitude interval must be strictly greater than 0.")

    edges = [float(m_min)]
    step = 1
    while True:
        next_edge = round(m_min + step * interval, 10)
        if next_edge >= m_max - 1e-9:
            edges.append(float(m_max))
            break
        edges.append(next_edge)
        step += 1
    return edges


def discrete_interval_probabilities(
    b: float,
    m_min: float,
    m_max: float,
    interval: float,
    observed_magnitudes: Optional[List[float]] = None,
) -> Tuple[List[IntervalProbability], float]:
    """Equation D: Compute discrete interval probabilities P(Mj) = F(Mj+1) - F(Mj)."""
    edges = build_magnitude_edges(m_min, m_max, interval)
    obs = [m for m in (observed_magnitudes or []) if m_min - 1e-12 <= m <= m_max + 1e-12]
    n_obs = len(obs)

    results: List[IntervalProbability] = []
    total_prob = 0.0
    num_intervals = len(edges) - 1

    for idx in range(num_intervals):
        m_low = edges[idx]
        m_high = edges[idx + 1]
        cdf_low = bounded_gr_cdf(m_low, b, m_min, m_max)
        cdf_high = bounded_gr_cdf(m_high, b, m_min, m_max)
        prob = cdf_high - cdf_low
        total_prob += prob

        if idx == num_intervals - 1:
            count = sum(1 for m in obs if m_low - 1e-12 <= m <= m_high + 1e-12)
        else:
            count = sum(1 for m in obs if m_low - 1e-12 <= m < m_high - 1e-12)

        rel_freq = (count / n_obs) if n_obs > 0 else 0.0
        results.append(
            IntervalProbability(
                index=idx + 1,
                m_lower=round(m_low, 6),
                m_upper=round(m_high, 6),
                interval_label=f"{m_low:.2f} to {m_high:.2f}",
                midpoint=round(0.5 * (m_low + m_high), 6),
                cdf_lower=cdf_low,
                cdf_upper=cdf_high,
                probability=prob,
                observed_count=count,
                observed_relative_frequency=rel_freq,
            )
        )

    return results, total_prob


def run_gutenberg_richter_analysis(request: AnalysisRequest) -> AnalysisResponse:
    """Validate inputs and compute full Gutenberg-Richter PDF/CDF analysis."""
    b = request.b_value
    m_min = request.m_min
    m_max = request.m_max
    interval = request.magnitude_interval

    if b <= 0:
        raise ValueError("Gutenberg-Richter b-value must be strictly greater than 0 (b > 0).")
    if m_max <= m_min:
        raise ValueError("Maximum magnitude (Mmax) must be strictly greater than Mmin (Mmax > Mmin).")
    if interval <= 0:
        raise ValueError("Magnitude interval must be strictly greater than 0.")
    if not request.magnitude_scale_confirmed_mw:
        raise ValueError(
            "Magnitude values must be confirmed as Moment Magnitude (Mw) before calculation."
        )

    if not request.theoretical_only and len(request.records) == 0:
        raise ValueError(
            "No earthquake records provided for analysis. Upload a dataset, enter magnitudes manually, "
            "or adjust your geographical search radius."
        )

    # Check numerical integral of bounded PDF via SciPy quad
    integral_val, _ = integrate.quad(
        lambda x: bounded_gr_pdf(x, b, m_min, m_max),
        m_min,
        m_max,
        epsabs=1e-10,
        epsrel=1e-10,
    )

    record_results: List[RecordResult] = []
    eligible_mags: List[float] = []
    all_mags: List[float] = []

    for idx, rec in enumerate(request.records, start=1):
        m = float(rec.magnitude)
        all_mags.append(m)
        eligible = (m_min - 1e-12) <= m <= (m_max + 1e-12)
        if eligible:
            eligible_mags.append(m)

        u_pdf = unbounded_gr_pdf(m, b, m_min) if m >= m_min else None
        b_pdf = bounded_gr_pdf(m, b, m_min, m_max) if eligible else 0.0
        b_cdf = bounded_gr_cdf(m, b, m_min, m_max)

        record_results.append(
            RecordResult(
                serial_number=rec.serial_number if rec.serial_number is not None else idx,
                datetime_utc=rec.datetime_utc,
                latitude=rec.latitude,
                longitude=rec.longitude,
                distance_km=rec.distance_km,
                magnitude=m,
                depth=rec.depth,
                eligible=eligible,
                unbounded_pdf_value=u_pdf,
                pdf_value=b_pdf,
                cdf_value=b_cdf,
            )
        )

    interval_probs, total_prob = discrete_interval_probabilities(
        b=b,
        m_min=m_min,
        m_max=m_max,
        interval=interval,
        observed_magnitudes=eligible_mags,
    )

    normalization_valid = (
        abs(total_prob - 1.0) <= TOLERANCE and abs(integral_val - 1.0) <= TOLERANCE
    )
    if not normalization_valid:
        raise ValueError(
            f"Probability normalization check failed: discrete sum={total_prob:.8f}, "
            f"integral={integral_val:.8f}"
        )

    # Dense theoretical curves over [m_min, m_max]
    grid_mags = np.linspace(m_min, m_max, 250)
    curves = CurvesData(
        magnitudes=[round(float(m), 6) for m in grid_mags],
        unbounded_pdf=[float(unbounded_gr_pdf(float(m), b, m_min)) for m in grid_mags],
        bounded_pdf=[float(bounded_gr_pdf(float(m), b, m_min, m_max)) for m in grid_mags],
        bounded_cdf=[float(bounded_gr_cdf(float(m), b, m_min, m_max)) for m in grid_mags],
    )

    # Gutenberg-Richter magnitude-frequency plot: N(>= m) vs m
    gr_mags = build_magnitude_edges(m_min, m_max, min(interval, max(0.1, (m_max - m_min) / 20.0)))
    # Keep clean step points matching interval edges + midpoints or 25 points for smooth GR curve
    n_elig = len(eligible_mags)
    obs_counts: List[int] = []
    obs_log10: List[Optional[float]] = []
    theo_counts: List[float] = []
    theo_log10: List[Optional[float]] = []

    for m_val in gr_mags:
        c_obs = sum(1 for m in eligible_mags if m >= m_val - 1e-12)
        obs_counts.append(c_obs)
        obs_log10.append(round(math.log10(c_obs), 6) if c_obs > 0 else None)

        if n_elig > 0:
            survival = max(0.0, 1.0 - bounded_gr_cdf(m_val, b, m_min, m_max))
            c_theo = n_elig * survival
            theo_counts.append(round(c_theo, 6))
            theo_log10.append(round(math.log10(c_theo), 6) if c_theo > 1e-9 else None)
        else:
            # In theoretical-only mode show normalized exceedance probability scaled to 1
            survival = max(0.0, 1.0 - bounded_gr_cdf(m_val, b, m_min, m_max))
            theo_counts.append(round(survival, 6))
            theo_log10.append(round(math.log10(survival), 6) if survival > 1e-9 else None)

    gr_plot = GutenbergRichterPlotData(
        magnitudes=[round(m, 6) for m in gr_mags],
        observed_cumulative_counts=obs_counts,
        observed_log10_n=obs_log10,
        theoretical_cumulative_counts=theo_counts,
        theoretical_log10_n=theo_log10,
    )

    within_count = len(request.records)
    total_count = (
        request.total_earthquake_records
        if request.total_earthquake_records is not None
        else within_count
    )

    summary_mags = eligible_mags if eligible_mags else all_mags
    summary = AnalysisSummary(
        total_earthquake_records=total_count,
        earthquakes_within_radius=within_count,
        eligible_earthquakes=len(eligible_mags),
        minimum_magnitude=round(min(summary_mags), 4) if summary_mags else None,
        maximum_magnitude=round(max(summary_mags), 4) if summary_mags else None,
        average_magnitude=round(float(np.mean(summary_mags)), 4) if summary_mags else None,
        selected_b_value=b,
        selected_m_min=m_min,
        selected_m_max=m_max,
        selected_interval=interval,
        selected_radius_km=request.selected_radius_km,
        site_latitude=request.site_latitude,
        site_longitude=request.site_longitude,
        total_probability=round(total_prob, 10),
        numerical_integral_pdf=round(float(integral_val), 10),
        normalization_valid=normalization_valid,
        analysis_timestamp_utc=datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
        disclaimer=CONDITIONAL_DISCLAIMER,
    )

    return AnalysisResponse(
        summary=summary,
        record_results=record_results,
        interval_probabilities=interval_probs,
        curves=curves,
        gutenberg_richter_plot=gr_plot,
    )
