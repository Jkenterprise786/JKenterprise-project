from typing import Dict, List, Any, Optional
from fastapi import APIRouter, HTTPException, Response
from pydantic import BaseModel
from services.report_service import report_service

router = APIRouter(prefix="/reports", tags=["PDF Reports & Analytics Exports"])

class GeneratePdfReportRequest(BaseModel):
    name: Optional[str] = "FitxFusion Athlete"
    completed_workouts: Optional[List[Dict[str, Any]]] = []
    health_metrics: Optional[Dict[str, Any]] = None

@router.post("/generate-pdf")
async def generate_pdf_report(request: GeneratePdfReportRequest):
    """
    Generates a high-quality PDF performance summary report.
    Returns downloadable application/pdf stream.
    """
    try:
        user_payload = request.dict()
        pdf_bytes = report_service.generate_pdf_report(user_payload)
        
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename=FitxFusion_Report_{request.name.replace(' ', '_')}.pdf"
            }
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"PDF generation failed: {str(e)}")
