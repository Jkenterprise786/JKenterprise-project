from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Dict, Any, List, Optional
from services.ml_analytics import ml_analytics

router = APIRouter(prefix="/analytics", tags=["ML Analytics & Strength Engine"])

class RecoveryScoreRequest(BaseModel):
    hrv_ms: float = Field(..., description="Root Mean Square of Successive Differences (rMSSD) in ms")
    sleep_hours: float = Field(..., description="Total sleep duration in hours")
    soreness_rating: float = Field(..., ge=1, le=10, description="Subjective muscle soreness (1-10)")
    stress_rating: float = Field(..., ge=1, le=10, description="Psychological stress (1-10)")
    acute_chronic_ratio: Optional[float] = Field(1.05, description="Acute:Chronic Workload Ratio (ACWR)")

class WeightProjectionRequest(BaseModel):
    current_weight_kg: float
    target_weight_kg: float
    daily_calorie_delta: int  # e.g. -500 for fat loss, +300 for lean bulk
    adherence_rate: Optional[float] = 0.90
    weeks_forecast: Optional[int] = 16

class OneRepMaxRequest(BaseModel):
    weight_lifted: float
    reps: int
    bodyweight: Optional[float] = 75.0
    gender: Optional[str] = "male"

class PlateCalculatorRequest(BaseModel):
    target_weight: float
    bar_weight: Optional[float] = 20.0

@router.post("/recovery-score")
async def calculate_recovery(payload: RecoveryScoreRequest):
    """
    Computes Scikit-Learn physiological readiness & recovery score.
    """
    return ml_analytics.calculate_readiness_score(
        hrv_ms=payload.hrv_ms,
        sleep_hours=payload.sleep_hours,
        soreness_rating=payload.soreness_rating,
        stress_rating=payload.stress_rating,
        acwr=payload.acute_chronic_ratio or 1.05
    )

@router.post("/weight-projection")
async def project_weight(payload: WeightProjectionRequest):
    """
    Projects week-by-week weight change trajectory with thermodynamic energy balance and metabolic adaptation modeling.
    """
    return ml_analytics.project_bodyweight_trajectory(
        current_weight_kg=payload.current_weight_kg,
        target_weight_kg=payload.target_weight_kg,
        daily_calorie_delta=payload.daily_calorie_delta,
        adherence_rate=payload.adherence_rate or 0.90,
        weeks_forecast=payload.weeks_forecast or 16
    )

@router.post("/calculate-1rm")
async def calculate_1rm(payload: OneRepMaxRequest):
    """
    Calculates estimated 1RM across Epley, Brzycki, and Lombardi formulas + IPF DOTS coefficient.
    """
    return ml_analytics.calculate_1rm_and_dots(
        weight_lifted=payload.weight_lifted,
        reps=payload.reps,
        bodyweight=payload.bodyweight or 75.0,
        gender=payload.gender or "male"
    )

@router.post("/plate-calculator")
async def calculate_plates(payload: PlateCalculatorRequest):
    """
    Computes exact Olympic barbell plate loading configuration per side.
    """
    return ml_analytics.optimize_barbell_plates(
        target_weight=payload.target_weight,
        bar_weight=payload.bar_weight or 20.0
    )
