import base64
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from pydantic import BaseModel
from typing import Dict, Any, List, Optional
from services.gemini_service import gemini_service
from services.medical_parser import medical_parser

router = APIRouter(prefix="/coach", tags=["AI Coach & Medical Multimodal"])

class ChatRequest(BaseModel):
    message: str
    user_context: Optional[Dict[str, Any]] = None

class TextLogRequest(BaseModel):
    transcript: str

class MedicalAnalysisRequest(BaseModel):
    text_content: Optional[str] = None
    image_base64: Optional[str] = None
    document_type: Optional[str] = "Blood Lab Test"

@router.post("/chat")
async def coach_chat(payload: ChatRequest):
    """
    Context-aware Sports Science & Conditioning AI Coach chat powered by Gemini Multimodal.
    """
    return gemini_service.generate_coach_chat(payload.message, payload.user_context)

@router.post("/medical-analysis")
async def analyze_medical_document(payload: MedicalAnalysisRequest):
    """
    Multimodal clinical breakdown of Blood Lab Tests, Metabolic Panels, and Prescriptions (JSON base64 or raw text).
    """
    image_bytes = None
    if payload.image_base64:
        try:
            b64_clean = payload.image_base64.split(",")[-1]
            image_bytes = base64.b64decode(b64_clean)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid base64 image data: {str(e)}")

    return medical_parser.parse_document(image_bytes=image_bytes, text_content=payload.text_content)

@router.post("/medical-ocr-upload")
async def analyze_medical_upload(
    file: UploadFile = File(...),
    document_type: str = Form("Blood Lab Test")
):
    """
    Direct File Upload for Medical Lab Reports & Prescriptions.
    """
    contents = await file.read()
    return medical_parser.parse_document(image_bytes=contents, text_content=None)

@router.post("/parse-text-log")
async def parse_workout_voice_log(payload: TextLogRequest):
    """
    Parses conversational workout voice transcripts into structured sets, reps, load, and volume.
    """
    transcript = payload.transcript.lower()
    
    # Heuristic & regex extraction
    import re
    sets_match = re.search(r"(\d+)\s*(?:sets|set)", transcript)
    reps_match = re.search(r"(\d+)\s*(?:reps|rep)", transcript)
    weight_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:kg|kilos|lbs|pounds)", transcript)
    
    sets = int(sets_match.group(1)) if sets_match else 3
    reps = int(reps_match.group(1)) if reps_match else 10
    weight = float(weight_match.group(1)) if weight_match else 60.0
    
    # Identify exercise name
    exercise_name = "Compound Lift"
    if "squat" in transcript:
        exercise_name = "Barbell Back Squat"
    elif "bench" in transcript:
        exercise_name = "Barbell Bench Press"
    elif "deadlift" in transcript:
        exercise_name = "Conventional Deadlift"
    elif "press" in transcript:
        exercise_name = "Overhead Shoulder Press"
    elif "curl" in transcript:
        exercise_name = "Dumbbell Bicep Curls"
    elif "row" in transcript:
        exercise_name = "Bent-Over Barbell Row"

    volume = round(sets * reps * weight, 1)
    calories = int(round(volume * 0.028))

    return {
        "status": "success",
        "parsed_workout": {
            "exercise_name": exercise_name,
            "sets": sets,
            "reps": reps,
            "weight_kg": weight,
            "total_volume_kg": volume,
            "estimated_calories": calories
        },
        "confirmation_message": f"Successfully parsed {sets} sets × {reps} reps of {exercise_name} @ {weight}kg (Total Workload: {volume:,.0f} kg)."
    }
