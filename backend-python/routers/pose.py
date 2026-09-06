import json
from typing import Dict, List, Any, Optional
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, HTTPException
from pydantic import BaseModel
from services.pose_service import pose_engine

router = APIRouter(prefix="/pose", tags=["Computer Vision & Pose"])

class LandmarkPoint(BaseModel):
    x: float
    y: float
    z: Optional[float] = 0.0
    visibility: Optional[float] = 1.0

class AnalyzeFrameRequest(BaseModel):
    session_id: str
    exercise_type: str = "squat"
    landmarks: List[LandmarkPoint]

@router.post("/analyze-frame")
async def analyze_single_frame(request: AnalyzeFrameRequest):
    """
    REST endpoint to analyze a single frame's pose landmarks.
    """
    try:
        landmarks_dict = [lm.dict() for lm in request.landmarks]
        result = pose_engine.process_landmarks(
            session_id=request.session_id,
            landmarks=landmarks_dict,
            exercise_type=request.exercise_type
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/reset-session/{session_id}")
async def reset_pose_session(session_id: str):
    if session_id in pose_engine.sessions:
        del pose_engine.sessions[session_id]
    return {"status": "reset", "session_id": session_id}

@router.websocket("/ws/pose-estimation")
async def websocket_pose_estimation(websocket: WebSocket):
    """
    High-speed real-time WebSocket for live camera video frame landmark streams.
    Accepts JSON:
    {
      "session_id": "user-123",
      "exercise_type": "squat",
      "landmarks": [{"x": 0.5, "y": 0.4}, ...]
    }
    """
    await websocket.accept()
    client_session_id = "default"
    try:
        while True:
            data_text = await websocket.receive_text()
            try:
                payload = json.loads(data_text)
                client_session_id = payload.get("session_id", client_session_id)
                exercise = payload.get("exercise_type", "squat")
                landmarks = payload.get("landmarks", [])
                
                result = pose_engine.process_landmarks(
                    session_id=client_session_id,
                    landmarks=landmarks,
                    exercise_type=exercise
                )
                await websocket.send_json(result)
            except json.JSONDecodeError:
                await websocket.send_json({"error": "Invalid JSON frame packet"})
            except Exception as ex:
                await websocket.send_json({"error": str(ex)})
    except WebSocketDisconnect:
        if client_session_id in pose_engine.sessions:
            del pose_engine.sessions[client_session_id]
