from fastapi import APIRouter
from pydantic import BaseModel, Field
from typing import Dict, Any, Optional, List
from datetime import datetime, timezone
from config import settings

router = APIRouter(prefix="/sync", tags=["Sync & Diagnostics"])

# In-memory session telemetry store for sliding-window analytics
telemetry_history: List[Dict[str, Any]] = []

class SmartwatchTelemetry(BaseModel):
    bpm: Optional[int] = Field(default=72, description="Heart rate in beats per minute")
    steps: Optional[int] = Field(default=0, description="Cumulative daily step count")
    spo2: Optional[int] = Field(default=98, description="Blood oxygen saturation percentage")
    battery_pct: Optional[int] = Field(default=80, description="Device battery percentage")
    active_calories: Optional[float] = Field(default=0.0, description="Active workout kilocalories")
    distance_km: Optional[float] = Field(default=0.0, description="Estimated distance in kilometers")
    stress: Optional[int] = Field(default=25, description="Physiological stress index (0-100)")
    cadence_rpm: Optional[int] = Field(default=0, description="Running/walking cadence in RPM")
    hrv_rmssd: Optional[float] = Field(default=52.0, description="Heart rate variability RMSSD in ms")
    device_name: Optional[str] = Field(default="FitFusion Watch Pro", description="Paired hardware or simulator device name")
    source_mode: Optional[str] = Field(default="simulator", description="'real-ble' or 'simulator'")
    timestamp: Optional[str] = None
    is_workout_active: Optional[bool] = False
    workout_type: Optional[str] = None

class ClientSyncPayload(BaseModel):
    user_id: Optional[str] = "athlete_demo"
    last_sync_timestamp: Optional[str] = None
    offline_actions_queue: Optional[list] = None
    telemetry_data: Optional[Dict[str, Any]] = None

def compute_biometric_analytics(telemetry: Dict[str, Any]) -> Dict[str, Any]:
    """
    Computes real-time sports science analytics from incoming smartwatch biometrics:
    Readiness score, neuromuscular fatigue index, 1RM readiness factor, and recovery guidance.
    """
    bpm = float(telemetry.get("bpm") or 72)
    hrv = float(telemetry.get("hrv_rmssd") or 50)
    spo2 = float(telemetry.get("spo2") or 98)
    steps = float(telemetry.get("steps") or 0)
    active_kcal = float(telemetry.get("active_calories") or 0)

    # 1. Readiness Score (0 - 100)
    # Higher HRV & normal RHR (55-65 bpm) yields peak readiness
    base_readiness = 80.0
    rhr_penalty = max(0.0, (bpm - 65.0) * 0.7)
    hrv_bonus = (hrv - 45.0) * 0.5
    spo2_penalty = max(0.0, (98.0 - spo2) * 3.0)

    readiness = base_readiness - rhr_penalty + hrv_bonus - spo2_penalty
    readiness_score = int(max(40, min(99, round(readiness))))

    # 2. Fatigue Index (0 - 100)
    # Scaled by volume of active calories and steps
    fatigue = (steps / 15000.0) * 35.0 + (active_kcal / 800.0) * 45.0
    fatigue_index = int(max(5, min(95, round(fatigue))))

    # 3. Estimated 1RM Readiness Multiplier (e.g. 0.94x on heavy fatigue, 1.03x when primed)
    if readiness_score >= 88 and fatigue_index < 35:
        estimated_1rm_factor = 1.03
        recommendation = "Prime neural readiness: Optimal day for heavy compound 1RM attempts and explosive power."
    elif readiness_score >= 70:
        estimated_1rm_factor = 1.00
        recommendation = "Sufficient physiological recovery: Proceed with scheduled hypertrophy / strength volume."
    elif readiness_score >= 55:
        estimated_1rm_factor = 0.96
        recommendation = "Moderate systemic fatigue detected: Reduce working sets by 15% or cap intensity at RPE 8."
    else:
        estimated_1rm_factor = 0.92
        recommendation = "Elevated autonomic strain: Prioritize active recovery, mobility drills, and Zone 1 flush."

    return {
        "readiness_score": readiness_score,
        "fatigue_index": fatigue_index,
        "estimated_1rm_factor": round(estimated_1rm_factor, 2),
        "recovery_recommendation": recommendation,
        "estimated_vo2max_delta": +0.2 if bpm < 68 and hrv > 55 else 0.0,
        "hydration_burn_rate_ml_hr": round(max(300.0, active_kcal * 1.2), 1),
    }

@router.post("/client-state")
async def sync_client_state(payload: ClientSyncPayload):
    """
    Bi-directional synchronization of workout logs, recovery metrics, and live smartwatch telemetry.
    Returns dynamic UTC server timestamps and biometric sports science calculations.
    """
    now_utc = datetime.now(timezone.utc).isoformat()
    queue_len = len(payload.offline_actions_queue or [])
    telemetry = payload.telemetry_data or {}

    analytics = compute_biometric_analytics(telemetry)

    # Store entry in telemetry history (keep last 50 entries)
    entry = {
        "user_id": payload.user_id,
        "timestamp": now_utc,
        "telemetry": telemetry,
        "analytics": analytics,
    }
    telemetry_history.append(entry)
    if len(telemetry_history) > 50:
        telemetry_history.pop(0)

    return {
        "sync_status": "synchronized",
        "processed_actions_count": queue_len,
        "server_timestamp": now_utc,
        "device_mode": telemetry.get("source_mode", "simulator"),
        "biometrics_analytics": analytics,
        "message": f"Successfully synchronized {queue_len} offline events and live smartwatch telemetry."
    }

@router.get("/telemetry-history")
async def get_telemetry_history(limit: int = 20):
    """
    Retrieves recent synchronized smartwatch telemetry entries.
    """
    return {
        "count": len(telemetry_history),
        "history": telemetry_history[-limit:],
        "server_timestamp": datetime.now(timezone.utc).isoformat(),
    }

@router.get("/health-check")
async def sync_health_check():
    """
    Health check for the synchronization pipeline.
    """
    return {
        "status": "operational",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "sync_protocol": "v2.2-ble-telemetry",
        "active_devices_synced": len(telemetry_history),
        "server_timestamp": datetime.now(timezone.utc).isoformat(),
    }
