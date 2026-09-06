from typing import List, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from services.analytics_service import analytics_engine

router = APIRouter(prefix="/analytics", tags=["Predictive Analytics & Health Scoring"])

class RecoveryScoreRequest(BaseModel):
    hrv_ms: float = Field(65.0, description="Heart Rate Variability (rMSSD in milliseconds)")
    sleep_hours: float = Field(7.5, description="Sleep duration in hours")
    soreness_rating: int = Field(3, ge=1, le=10, description="Subjective soreness (1-10)")
    stress_rating: int = Field(3, ge=1, le=10, description="Subjective stress (1-10)")
    recent_training_load: float = Field(450.0, description="Acute training load volume")

class Calculate1RMRequest(BaseModel):
    weight_lifted: float = Field(..., gt=0, description="Weight lifted in kilograms")
    reps: int = Field(..., gt=0, le=30, description="Repetitions completed")
    bodyweight: float = Field(75.0, description="Athlete bodyweight in kg")
    gender: str = Field("male", description="male or female for DOTS score")

class PlateCalculatorRequest(BaseModel):
    target_weight: float = Field(..., gt=0, description="Target total barbell weight in kg")
    bar_weight: float = Field(20.0, description="Barbell empty weight (20kg standard, 15kg women's)")
    available_plates: Optional[List[float]] = None

@router.post("/recovery-score")
async def calculate_recovery_score(req: RecoveryScoreRequest):
    """
    ML regression predictor for recovery, nervous system readiness, and intensity adjustment.
    """
    try:
        result = analytics_engine.calculate_recovery_score(
            hrv_ms=req.hrv_ms,
            sleep_hours=req.sleep_hours,
            soreness_rating=req.soreness_rating,
            stress_rating=req.stress_rating,
            recent_training_load=req.recent_training_load
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/calculate-1rm")
async def calculate_one_rep_max(req: Calculate1RMRequest):
    """
    Calculates estimated 1RM, percentage training zones, and IPF DOTS score.
    """
    try:
        result = analytics_engine.calculate_one_rep_max(
            weight_lifted=req.weight_lifted,
            reps=req.reps,
            bodyweight=req.bodyweight,
            gender=req.gender
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/plate-calculator")
async def calculate_plates(req: PlateCalculatorRequest):
    """
    Optimizes Olympic barbell plate loading per side.
    """
    try:
        result = analytics_engine.calculate_plates(
            target_weight=req.target_weight,
            bar_weight=req.bar_weight,
            available_plates=req.available_plates
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
