"""Export generators for SeismoPDF: CSV, Excel (.xlsx), and PDF Analysis Reports."""

import io
from typing import List

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import (
    Image as RLImage,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from .models import AnalysisResponse, EarthquakeRecord


def export_filtered_dataset_csv(records: List[EarthquakeRecord]) -> bytes:
    """Export filtered earthquake records to CSV bytes."""
    rows = [
        {
            "Serial_Number": r.serial_number if r.serial_number is not None else i,
            "Date_Time_UTC": r.datetime_utc or "",
            "Latitude": r.latitude,
            "Longitude": r.longitude,
            "Distance_km": r.distance_km,
            "Magnitude_Mw": r.magnitude,
            "Depth_km": r.depth,
            "Year": r.year,
            "Month": r.month,
            "Day": r.day,
            "Hour": r.hour,
            "Minute": r.minute,
            "Second": r.second,
        }
        for i, r in enumerate(records, start=1)
    ]
    df = pd.DataFrame(rows)
    return df.to_csv(index=False).encode("utf-8")


def export_filtered_dataset_xlsx(records: List[EarthquakeRecord]) -> bytes:
    """Export filtered earthquake records to Excel bytes."""
    rows = [
        {
            "Serial_Number": r.serial_number if r.serial_number is not None else i,
            "Date_Time_UTC": r.datetime_utc or "",
            "Latitude": r.latitude,
            "Longitude": r.longitude,
            "Distance_km": r.distance_km,
            "Magnitude_Mw": r.magnitude,
            "Depth_km": r.depth,
            "Year": r.year,
            "Month": r.month,
            "Day": r.day,
            "Hour": r.hour,
            "Minute": r.minute,
            "Second": r.second,
        }
        for i, r in enumerate(records, start=1)
    ]
    df = pd.DataFrame(rows)
    buf = io.BytesIO()
    with pd.ExcelWriter(buf, engine="openpyxl") as writer:
        df.to_excel(writer, index=False, sheet_name="Filtered_Earthquakes")
    return buf.getvalue()


def export_results_csv(analysis: AnalysisResponse) -> bytes:
    """Export calculated record-level PDF/CDF results and interval summary as CSV."""
    rows = [
        {
            "Serial_Number": r.serial_number,
            "Date_Time_UTC": r.datetime_utc or "",
            "Latitude": r.latitude,
            "Longitude": r.longitude,
            "Distance_From_Site_km": r.distance_km,
            "Magnitude_Mw": r.magnitude,
            "Depth_km": r.depth,
            "Eligible_Within_Bounds": r.eligible,
            "Bounded_PDF_f_m": r.pdf_value,
            "Bounded_CDF_F_m": r.cdf_value,
            "Unbounded_PDF_f_m": r.unbounded_pdf_value,
        }
        for r in analysis.record_results
    ]
    df = pd.DataFrame(rows)
    if df.empty:
        # Include interval probabilities when running theoretical-only without records
        df = pd.DataFrame(
            [
                {
                    "Interval_Index": p.index,
                    "Interval_Mw": p.interval_label,
                    "M_Lower": p.m_lower,
                    "M_Upper": p.m_upper,
                    "CDF_Lower": p.cdf_lower,
                    "CDF_Upper": p.cdf_upper,
                    "Discrete_Probability_P_Mj": p.probability,
                }
                for p in analysis.interval_probabilities
            ]
        )
    return df.to_csv(index=False).encode("utf-8")


def export_results_xlsx(analysis: AnalysisResponse) -> bytes:
    """Export full analysis (Summary, Record Results, Interval Probabilities, Curves) to Excel."""
    s = analysis.summary
    summary_rows = [
        {"Parameter": "Analysis Timestamp (UTC)", "Value": s.analysis_timestamp_utc},
        {"Parameter": "Total Earthquake Records", "Value": s.total_earthquake_records},
        {"Parameter": "Earthquakes Within Radius", "Value": s.earthquakes_within_radius},
        {"Parameter": "Eligible Earthquakes [Mmin, Mmax]", "Value": s.eligible_earthquakes},
        {"Parameter": "Observed Minimum Magnitude (Mw)", "Value": s.minimum_magnitude},
        {"Parameter": "Observed Maximum Magnitude (Mw)", "Value": s.maximum_magnitude},
        {"Parameter": "Observed Average Magnitude (Mw)", "Value": s.average_magnitude},
        {"Parameter": "Selected b-value", "Value": s.selected_b_value},
        {"Parameter": "Minimum Magnitude Bound (Mmin)", "Value": s.selected_m_min},
        {"Parameter": "Maximum Magnitude Bound (Mmax)", "Value": s.selected_m_max},
        {"Parameter": "Magnitude Interval (dM)", "Value": s.selected_interval},
        {"Parameter": "Selected Radius (km)", "Value": s.selected_radius_km},
        {"Parameter": "Site Latitude", "Value": s.site_latitude},
        {"Parameter": "Site Longitude", "Value": s.site_longitude},
        {"Parameter": "Total Discrete Probability Sum", "Value": s.total_probability},
        {"Parameter": "Numerical Integral of Bounded PDF", "Value": s.numerical_integral_pdf},
        {"Parameter": "Probability Normalization Valid", "Value": s.normalization_valid},
        {"Parameter": "Scientific Disclaimer", "Value": s.disclaimer},
    ]

    records_rows = [
        {
            "Serial_Number": r.serial_number,
            "Date_Time_UTC": r.datetime_utc or "",
            "Latitude": r.latitude,
            "Longitude": r.longitude,
            "Distance_km": r.distance_km,
            "Magnitude_Mw": r.magnitude,
            "Depth_km": r.depth,
            "Eligible": r.eligible,
            "Bounded_PDF": r.pdf_value,
            "Bounded_CDF": r.cdf_value,
            "Unbounded_PDF": r.unbounded_pdf_value,
        }
        for r in analysis.record_results
    ]

    interval_rows = [
        {
            "Index": p.index,
            "Interval": p.interval_label,
            "M_Lower": p.m_lower,
            "M_Upper": p.m_upper,
            "Midpoint": p.midpoint,
            "CDF_Lower": p.cdf_lower,
            "CDF_Upper": p.cdf_upper,
            "Theoretical_Probability_P_Mj": p.probability,
            "Observed_Count": p.observed_count,
            "Observed_Relative_Frequency": p.observed_relative_frequency,
        }
        for p in analysis.interval_probabilities
    ]

    curves_rows = [
        {
            "Magnitude_Mw": m,
            "Bounded_PDF": bp,
            "Unbounded_PDF": up,
            "Bounded_CDF": bc,
        }
        for m, bp, up, bc in zip(
            analysis.curves.magnitudes,
            analysis.curves.bounded_pdf,
            analysis.curves.unbounded_pdf,
            analysis.curves.bounded_cdf,
        )
    ]

    buf = io.BytesIO()
    with pd.ExcelWriter(buf, engine="openpyxl") as writer:
        pd.DataFrame(summary_rows).to_excel(writer, index=False, sheet_name="Summary")
        pd.DataFrame(interval_rows).to_excel(writer, index=False, sheet_name="Interval_Probabilities")
        pd.DataFrame(records_rows).to_excel(writer, index=False, sheet_name="Record_Results")
        pd.DataFrame(curves_rows).to_excel(writer, index=False, sheet_name="Theoretical_Curves")
    return buf.getvalue()


def _render_report_charts(analysis: AnalysisResponse) -> List[io.BytesIO]:
    """Generate clean scientific Matplotlib figures for embedding in the PDF report."""
    images: List[io.BytesIO] = []
    navy = "#0f2942"
    teal = "#0d9488"
    amber = "#d97706"
    slate = "#64748b"

    # Figure 1: PDF & CDF Curves
    fig, axes = plt.subplots(1, 2, figsize=(10.5, 4.0), dpi=180)
    mags = analysis.curves.magnitudes

    axes[0].plot(mags, analysis.curves.bounded_pdf, color=navy, lw=2.2, label="Bounded GR PDF")
    axes[0].plot(
        mags,
        analysis.curves.unbounded_pdf,
        color=slate,
        lw=1.4,
        ls="--",
        label="Unbounded GR PDF",
    )
    elig_recs = [r for r in analysis.record_results if r.eligible]
    if elig_recs:
        axes[0].scatter(
            [r.magnitude for r in elig_recs],
            [r.pdf_value for r in elig_recs],
            color=teal,
            s=18,
            alpha=0.75,
            zorder=4,
            label="Observed Events",
        )
    axes[0].set_title("Probability Density Function f(m)", fontsize=10.5, fontweight="bold", color=navy)
    axes[0].set_xlabel("Moment Magnitude (Mw)", fontsize=9)
    axes[0].set_ylabel("f(m)", fontsize=9)
    axes[0].grid(True, alpha=0.25)
    axes[0].legend(fontsize=8)

    axes[1].plot(mags, analysis.curves.bounded_cdf, color=teal, lw=2.2, label="Bounded GR CDF")
    if elig_recs:
        axes[1].scatter(
            [r.magnitude for r in elig_recs],
            [r.cdf_value for r in elig_recs],
            color=navy,
            s=18,
            alpha=0.75,
            zorder=4,
            label="Observed Events",
        )
    axes[1].set_title("Cumulative Distribution Function F(m)", fontsize=10.5, fontweight="bold", color=navy)
    axes[1].set_xlabel("Moment Magnitude (Mw)", fontsize=9)
    axes[1].set_ylabel("F(m)", fontsize=9)
    axes[1].set_ylim(-0.02, 1.05)
    axes[1].grid(True, alpha=0.25)
    axes[1].legend(fontsize=8)

    plt.tight_layout()
    buf1 = io.BytesIO()
    fig.savefig(buf1, format="png", bbox_inches="tight")
    plt.close(fig)
    buf1.seek(0)
    images.append(buf1)

    # Figure 2: Discrete Probability Bar Chart vs Observed Relative Frequency & GR Log10(N) Plot
    fig, axes = plt.subplots(1, 2, figsize=(10.5, 4.0), dpi=180)
    intervals = analysis.interval_probabilities
    x_pos = np.arange(len(intervals))
    width = 0.38

    theo_p = [p.probability for p in intervals]
    obs_p = [p.observed_relative_frequency for p in intervals]

    axes[0].bar(x_pos - width / 2, theo_p, width, color=navy, label="Theoretical P(Mj)")
    if any(p.observed_count > 0 for p in intervals):
        axes[0].bar(x_pos + width / 2, obs_p, width, color=teal, alpha=0.85, label="Observed Rel. Freq.")
    step_lbl = max(1, len(intervals) // 8)
    axes[0].set_xticks(x_pos[::step_lbl])
    axes[0].set_xticklabels([intervals[i].interval_label for i in range(0, len(intervals), step_lbl)], rotation=30, ha="right", fontsize=7.5)
    axes[0].set_title("Discrete Magnitude Interval Probabilities", fontsize=10.5, fontweight="bold", color=navy)
    axes[0].set_xlabel("Magnitude Interval (Mw)", fontsize=9)
    axes[0].set_ylabel("Probability", fontsize=9)
    axes[0].grid(True, axis="y", alpha=0.25)
    axes[0].legend(fontsize=8)

    gr = analysis.gutenberg_richter_plot
    theo_x = [m for m, y in zip(gr.magnitudes, gr.theoretical_log10_n) if y is not None]
    theo_y = [y for y in gr.theoretical_log10_n if y is not None]
    obs_x = [m for m, y in zip(gr.magnitudes, gr.observed_log10_n) if y is not None]
    obs_y = [y for y in gr.observed_log10_n if y is not None]

    if theo_x:
        axes[1].plot(theo_x, theo_y, color=navy, lw=2.0, label="Theoretical Bounded GR")
    if obs_x:
        axes[1].scatter(obs_x, obs_y, color=amber, s=28, zorder=4, label="Observed log10 N(>=M)")
    axes[1].set_title("Gutenberg-Richter Magnitude-Frequency", fontsize=10.5, fontweight="bold", color=navy)
    axes[1].set_xlabel("Moment Magnitude (Mw)", fontsize=9)
    axes[1].set_ylabel("log10 N(>= M)", fontsize=9)
    axes[1].grid(True, alpha=0.25)
    axes[1].legend(fontsize=8)

    plt.tight_layout()
    buf2 = io.BytesIO()
    fig.savefig(buf2, format="png", bbox_inches="tight")
    plt.close(fig)
    buf2.seek(0)
    images.append(buf2)

    return images


def export_analysis_pdf(analysis: AnalysisResponse) -> bytes:
    """Generate a complete scientific PDF analysis report using ReportLab."""
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        rightMargin=1.5 * cm,
        leftMargin=1.5 * cm,
        topMargin=1.5 * cm,
        bottomMargin=1.5 * cm,
        title="SeismoPDF Analysis Report",
    )

    styles = getSampleStyleSheet()
    navy_hex = colors.HexColor("#0f2942")
    teal_hex = colors.HexColor("#0d9488")
    light_bg = colors.HexColor("#f1f5f9")

    title_style = ParagraphStyle(
        "SeismoTitle",
        parent=styles["Heading1"],
        fontSize=18,
        textColor=navy_hex,
        spaceAfter=4,
    )
    subtitle_style = ParagraphStyle(
        "SeismoSub",
        parent=styles["Normal"],
        fontSize=9.5,
        textColor=colors.HexColor("#475569"),
        spaceAfter=10,
    )
    h2_style = ParagraphStyle(
        "SeismoH2",
        parent=styles["Heading2"],
        fontSize=12,
        textColor=navy_hex,
        spaceBefore=12,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "SeismoBody",
        parent=styles["Normal"],
        fontSize=9.5,
        leading=13,
        textColor=colors.HexColor("#1e293b"),
    )
    disclaimer_style = ParagraphStyle(
        "SeismoDisclaimer",
        parent=styles["Normal"],
        fontSize=8.8,
        leading=12,
        textColor=colors.HexColor("#7c2d12"),
        backColor=colors.HexColor("#fff7ed"),
        borderPadding=6,
    )

    s = analysis.summary
    story = []

    story.append(Paragraph("SeismoPDF – Earthquake Magnitude Probability Density Report", title_style))
    story.append(
        Paragraph(
            f"Generated: {s.analysis_timestamp_utc} | Reference: Jack W. Baker (2013), "
            "Introduction to Probabilistic Seismic Hazard Analysis, Chapter 2",
            subtitle_style,
        )
    )
    story.append(Paragraph(f"<b>Scientific Scope Notice:</b> {s.disclaimer}", disclaimer_style))
    story.append(Spacer(1, 10))

    # Input Parameters & Summary Table
    story.append(Paragraph("1. Input Parameters & Summary Statistics", h2_style))
    param_data = [
        ["Parameter", "Value", "Parameter", "Value"],
        ["Total Records", str(s.total_earthquake_records), "Selected b-value", f"{s.selected_b_value:.4f}"],
        ["Within Radius", str(s.earthquakes_within_radius), "Mmin / Mmax (Mw)", f"{s.selected_m_min:.2f} / {s.selected_m_max:.2f}"],
        ["Eligible [Mmin, Mmax]", str(s.eligible_earthquakes), "Interval (dM)", f"{s.selected_interval:.2f}"],
        [
            "Min / Max Obs. (Mw)",
            f"{s.minimum_magnitude if s.minimum_magnitude is not None else 'N/A'} / "
            f"{s.maximum_magnitude if s.maximum_magnitude is not None else 'N/A'}",
            "Radius (km)",
            f"{s.selected_radius_km:.1f}" if s.selected_radius_km is not None else "N/A (No geo filter)",
        ],
        [
            "Average Obs. (Mw)",
            f"{s.average_magnitude:.4f}" if s.average_magnitude is not None else "N/A",
            "Total Probability Sum",
            f"{s.total_probability:.6f} (Valid: {'Yes' if s.normalization_valid else 'No'})",
        ],
    ]
    t_params = Table(param_data, colWidths=[4.2 * cm, 4.5 * cm, 4.2 * cm, 5.1 * cm])
    t_params.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), navy_hex),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("BACKGROUND", (0, 1), (-1, -1), light_bg),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("PADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.append(t_params)

    # Mathematical Equations
    story.append(Paragraph("2. Gutenberg-Richter Mathematical Formulation", h2_style))
    eq_lines = [
        "<b>A. Unbounded Gutenberg-Richter PDF:</b>  f(m) = b · ln(10) · 10^[-b(m - Mmin)]",
        "<b>B. Bounded Gutenberg-Richter CDF:</b>  F(m) = (1 - 10^[-b(m - Mmin)]) / (1 - 10^[-b(Mmax - Mmin)])",
        "<b>C. Bounded Gutenberg-Richter PDF:</b>  f(m) = [b · ln(10) · 10^[-b(m - Mmin)]] / (1 - 10^[-b(Mmax - Mmin)])",
        "<b>D. Discrete Interval Probability:</b>  P(Mj) = F(Mj+1) - F(Mj)",
    ]
    for line in eq_lines:
        story.append(Paragraph(line, body_style))
        story.append(Spacer(1, 3))

    # Charts
    story.append(Paragraph("3. Scientific Visualizations", h2_style))
    for chart_buf in _render_report_charts(analysis):
        story.append(RLImage(chart_buf, width=17.5 * cm, height=6.7 * cm))
        story.append(Spacer(1, 8))

    story.append(PageBreak())

    # Interval Probabilities Table
    story.append(Paragraph("4. Discrete Magnitude Interval Probabilities", h2_style))
    int_rows = [["#", "Magnitude Interval", "F(Mj)", "F(Mj+1)", "P(Mj) Theoretical", "Obs. Count", "Obs. Rel. Freq."]]
    for p in analysis.interval_probabilities:
        int_rows.append(
            [
                str(p.index),
                p.interval_label,
                f"{p.cdf_lower:.4f}",
                f"{p.cdf_upper:.4f}",
                f"{p.probability:.4f}",
                str(p.observed_count),
                f"{p.observed_relative_frequency:.4f}",
            ]
        )
    int_rows.append(["", "Total", "0.0000", "1.0000", f"{s.total_probability:.4f}", str(s.eligible_earthquakes), "1.0000" if s.eligible_earthquakes > 0 else "0.0000"])
    t_int = Table(int_rows, colWidths=[1.0 * cm, 3.6 * cm, 2.4 * cm, 2.4 * cm, 3.2 * cm, 2.4 * cm, 3.0 * cm])
    t_int.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), navy_hex),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("BACKGROUND", (0, -1), (-1, -1), colors.HexColor("#e2e8f0")),
                ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("ALIGN", (2, 1), (-1, -1), "RIGHT"),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
                ("PADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    story.append(t_int)

    # Record Results Preview (first 60 records to keep PDF crisp & readable)
    if analysis.record_results:
        story.append(Spacer(1, 10))
        shown = min(60, len(analysis.record_results))
        story.append(
            Paragraph(
                f"5. Calculated Earthquake Results (Showing {shown} of {len(analysis.record_results)} records)",
                h2_style,
            )
        )
        rec_rows = [["S.No", "Date & Time (UTC)", "Lat", "Lon", "Dist (km)", "Mw", "Depth", "PDF f(m)", "CDF F(m)"]]
        for r in analysis.record_results[:shown]:
            rec_rows.append(
                [
                    str(r.serial_number),
                    (r.datetime_utc or "Manual Entry")[:19],
                    f"{r.latitude:.3f}" if r.latitude is not None else "-",
                    f"{r.longitude:.3f}" if r.longitude is not None else "-",
                    f"{r.distance_km:.2f}" if r.distance_km is not None else "-",
                    f"{r.magnitude:.2f}",
                    f"{r.depth:.1f}" if r.depth is not None else "-",
                    f"{r.pdf_value:.4f}",
                    f"{r.cdf_value:.4f}",
                ]
            )
        t_rec = Table(
            rec_rows,
            colWidths=[1.0 * cm, 3.6 * cm, 1.7 * cm, 1.7 * cm, 1.9 * cm, 1.4 * cm, 1.5 * cm, 2.5 * cm, 2.5 * cm],
        )
        t_rec.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), teal_hex),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 7.5),
                    ("ALIGN", (2, 1), (-1, -1), "RIGHT"),
                    ("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#cbd5e1")),
                    ("PADDING", (0, 0), (-1, -1), 3.5),
                ]
            )
        )
        story.append(t_rec)

    doc.build(story)
    return buf.getvalue()
