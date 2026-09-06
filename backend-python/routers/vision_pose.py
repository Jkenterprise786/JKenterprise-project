import json
import asyncio
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, HTTPException
from pydantic import BaseModel
from typing import Dict, Any, List, Optional
from services.pose_evaluator import pose_evaluator

router = APIRouter(prefix="/pose", tags=["Vision Pose & Biomechanics"])

class FrameEvaluationRequest(BaseModel):
    session_id: str
    exercise_type: str
    landmarks: List[Dict[str, float]]

class SessionResetRequest(BaseModel):
    session_id: str

@router.post("/evaluate-frame")
async def evaluate_frame(payload: FrameEvaluationRequest):
    """
    Evaluates a single frame with 33 normalized MediaPipe landmarks for real-time rep counting and form scores.
    """
    return pose_evaluator.evaluate_pose(
        session_id=payload.session_id,
        exercise_type=payload.exercise_type,
        landmarks=payload.landmarks
    )

@router.post("/reset-session")
async def reset_session(payload: SessionResetRequest):
    """
    Resets rep counter and accumulator states for a workout session.
    """
    pose_evaluator.reset_session(payload.session_id)
    return {"status": "reset", "session_id": payload.session_id}

@router.websocket("/ws/pose-stream")
async def websocket_pose_stream(websocket: WebSocket):
    """
    High-frequency real-time WebSocket connection for streaming client MediaPipe landmarks to the Python biomechanics engine.
    """
    await websocket.accept()
    session_id = f"ws_session_{id(websocket)}"
    
    try:
        while True:
            data_text = await websocket.receive_text()
            data = json.loads(data_text)
            
            action = data.get("action", "evaluate")
            if action == "reset":
                pose_evaluator.reset_session(session_id)
                await websocket.send_json({"type": "reset_ack", "session_id": session_id})
                continue

            exercise_type = data.get("exercise_type", "squat")
            landmarks = data.get("landmarks", [])

            result = pose_evaluator.evaluate_pose(
                session_id=session_id,
                exercise_type=exercise_type,
                landmarks=landmarks
            )

            await websocket.send_json({
                "type": "pose_feedback",
                "data": result
            })
            
    except WebSocketDisconnect:
        pose_evaluator.reset_session(session_id)
    except Exception as e:
        pose_evaluator.reset_session(session_id)
        try:
            await websocket.close()
        except:
            pass
