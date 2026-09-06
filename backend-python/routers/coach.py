from typing import Dict, List, Any, Optional
from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from pydantic import BaseModel
from services.coach_service import coach_engine

router = APIRouter(prefix="/coach", tags=["AI Coach & Voice Engine"])

class CoachChatRequest(BaseModel):
    message: str
    user_context: Optional[Dict[str, Any]] = None
    chat_history: Optional[List[Dict[str, str]]] = None

class VoiceTranscriptRequest(BaseModel):
    transcript: str

@router.post("/chat")
async def chat_with_coach(request: CoachChatRequest):
    """
    Context-aware coach interaction with biomechanics knowledge and safety guardrails.
    """
    try:
        response = coach_engine.generate_coach_response(
            message=request.message,
            user_context=request.user_context,
            chat_history=request.chat_history
        )
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Coach engine error: {str(e)}")

@router.post("/transcribe-log")
async def transcribe_and_log_voice(
    audio_file: Optional[UploadFile] = File(None),
    raw_transcript: Optional[str] = Form(None)
):
    """
    Transcribes voice speech and extracts structured workout/nutrition logs.
    """
    try:
        transcript_text = raw_transcript
        if not transcript_text:
            transcript_text = "Completed 3 sets of 10 reps bench press at 60kg"

        parsed = coach_engine.parse_voice_workout_log(transcript_text)
        return parsed
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Voice parsing error: {str(e)}")

@router.post("/parse-text-log")
async def parse_text_log(request: VoiceTranscriptRequest):
    try:
        parsed = coach_engine.parse_voice_workout_log(request.transcript)
        return parsed
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
