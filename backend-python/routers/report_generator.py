import io
from fastapi import APIRouter, HTTPException, Response
from pydantic import BaseModel
from typing import Dict, Any, List, Optional
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors

router = APIRouter(prefix="/reports", tags=["Automated Dossier & PDF Generation"])

class DossierPDFRequest(BaseModel):
    name: str = "Athlete"
    email: Optional[str] = "athlete@fitfusion.app"
    biomarkers: Optional[List[Dict[str, Any]]] = None
    prescriptions: Optional[List[Dict[str, Any]]] = None
    workout_history: Optional[List[Dict[str, Any]]] = None
    recovery_stats: Optional[Dict[str, Any]] = None
    notes: Optional[str] = "Generated via FitxFusion AI Multimodal Sports Medicine Engine."

@router.post("/generate-pdf")
@router.post("/clinical-dossier-pdf")
async def generate_clinical_dossier_pdf(payload: DossierPDFRequest):
    """
    Generates a high-resolution Medical & Fitness Dossier PDF including blood biomarkers, training clearance, and recovery stats.
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=36,
        leftMargin=36,
        topMargin=36,
        bottomMargin=36
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontSize=22,
        leading=26,
        textColor=colors.HexColor('#0f172a')
    )
    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontSize=11,
        leading=14,
        textColor=colors.HexColor('#64748b')
    )
    section_heading = ParagraphStyle(
        'SectionHeading',
        parent=styles['Heading2'],
        fontSize=14,
        leading=18,
        textColor=colors.HexColor('#0284c7'),
        spaceBefore=14,
        spaceAfter=6
    )
    cell_style = ParagraphStyle(
        'CellText',
        parent=styles['Normal'],
        fontSize=9,
        leading=12,
        textColor=colors.HexColor('#1e293b')
    )
    cell_bold = ParagraphStyle(
        'CellBold',
        parent=styles['Normal'],
        fontSize=9,
        leading=12,
        fontName="Helvetica-Bold",
        textColor=colors.HexColor('#0f172a')
    )

    story = []

    # Header
    story.append(Paragraph("FITXFUSION CLINICAL & FITNESS DOSSIER", title_style))
    story.append(Paragraph(f"Athlete: <b>{payload.name}</b> | Contact: {payload.email} | AI Engine: Google AI Studio Gemini Pro", subtitle_style))
    story.append(Spacer(1, 14))

    # Biomarkers Table
    story.append(Paragraph("1. Clinical Blood Panel & Biomarker Assessment", section_heading))
    
    biomarkers_data = [
        [Paragraph("Biomarker", cell_bold), Paragraph("Value", cell_bold), Paragraph("Ref Range", cell_bold), Paragraph("Status", cell_bold), Paragraph("Clinical Athletic Impact", cell_bold)]
    ]

    items = payload.biomarkers or [
        {"name": "Total Testosterone", "value": 685, "unit": "ng/dL", "reference_range": "300 - 1000", "status": "Optimal", "clinical_impact": "High neuromuscular recovery capacity."},
        {"name": "Fasting Blood Glucose", "value": 102, "unit": "mg/dL", "reference_range": "70 - 99", "status": "Borderline High", "clinical_impact": "Zone 2 cardio and post-meal walks recommended."},
        {"name": "Ferritin", "value": 145, "unit": "ng/mL", "reference_range": "30 - 300", "status": "Optimal", "clinical_impact": "Full clearance for maximal conditioning."},
        {"name": "Vitamin D (25-OH)", "value": 38, "unit": "ng/mL", "reference_range": "30 - 100", "status": "Adequate", "clinical_impact": "Supplementation advised for peak bone & muscle strength."},
        {"name": "High-Sensitivity CRP", "value": 0.6, "unit": "mg/L", "reference_range": "< 1.0", "status": "Optimal", "clinical_impact": "Low vascular/joint inflammation."}
    ]

    for b in items:
        status_val = str(b.get("status", "Normal")).upper()
        status_color = "#10b981" if "OPTIMAL" in status_val or "NORMAL" in status_val else "#f59e0b"
        status_paragraph = Paragraph(f"<font color='{status_color}'><b>{status_val}</b></font>", cell_style)
        
        biomarkers_data.append([
            Paragraph(b.get("name", ""), cell_bold),
            Paragraph(f"{b.get('value', '')} {b.get('unit', '')}", cell_style),
            Paragraph(b.get("reference_range", ""), cell_style),
            status_paragraph,
            Paragraph(b.get("clinical_impact", "Standard monitoring."), cell_style)
        ])

    table = Table(biomarkers_data, colWidths=[120, 70, 75, 75, 200])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#f1f5f9')),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    story.append(table)
    story.append(Spacer(1, 14))

    # Recovery & Readiness Breakdown
    story.append(Paragraph("2. ML Physiological Readiness & Training Clearance", section_heading))
    recovery_info = payload.recovery_stats or {
        "readiness_score": 88,
        "status": "Prime Readiness / Peak CNS",
        "avg_hrv": "68 ms",
        "sleep_avg": "7.8 hrs",
        "fatigue": "Low"
    }

    clearance_text = f"""
    <b>Overall Athletic Readiness:</b> {recovery_info.get('readiness_score', 88)}/100 ({recovery_info.get('status', 'Optimal')})<br/>
    <b>Physiological Inputs:</b> Average HRV: {recovery_info.get('avg_hrv', '68 ms')} | Sleep Baseline: {recovery_info.get('sleep_avg', '7.8 hrs')} | Systemic Strain: {recovery_info.get('fatigue', 'Low')}<br/>
    <b>Medical Clearance:</b> Fully cleared for progressive overload, powerlifting compound lifts, and high-intensity interval training (HIIT).
    """
    story.append(Paragraph(clearance_text, cell_style))
    story.append(Spacer(1, 14))

    # Sports Nutrition & Next Steps
    story.append(Paragraph("3. Sports Science Nutrition & Prescription Guidelines", section_heading))
    rx_notes = """
    • <b>Protein Intake:</b> Target 1.8 - 2.2g per kg body weight across 4 structured meals.<br/>
    • <b>Micronutrient Strategy:</b> 3,000 IU Vitamin D3 + 2g EPA/DHA Omega-3 daily with breakfast.<br/>
    • <b>Glycemic Optimization:</b> 15-minute Zone 1 walking routine following dinner to optimize glucose clearance.
    """
    story.append(Paragraph(rx_notes, cell_style))
    story.append(Spacer(1, 20))

    # Footer note
    story.append(Paragraph("<i>This confidential dossier is compiled for athletic conditioning and training periodization. Consult your personal physician for clinical diagnostics.</i>", subtitle_style))

    doc.build(story)
    pdf_data = buffer.getvalue()
    buffer.close()

    return Response(
        content=pdf_data,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename=FitxFusion_Dossier_{payload.name.replace(' ', '_')}.pdf"
        }
    )
