import os
from typing import List

class Settings:
    PROJECT_NAME: str = "FitxFusion AI Microservice"
    VERSION: str = "2.0.0"
    API_PREFIX: str = "/api"
    
    # CORS Origins (allow development and production frontends)
    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://localhost:8080",
        "https://fitfusion.app",
        "*"
    ]
    
    HOST: str = os.getenv("HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PORT", "8081"))
    
    # Gemini Multimodal API Key (Google AI Studio)
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    GEMINI_MODEL_TEXT: str = os.getenv("GEMINI_MODEL_TEXT", "gemini-1.5-flash")
    GEMINI_MODEL_PRO: str = os.getenv("GEMINI_MODEL_PRO", "gemini-1.5-pro")
    
    # ML & CV settings
    POSE_MIN_DETECTION_CONFIDENCE: float = 0.5
    POSE_MIN_TRACKING_CONFIDENCE: float = 0.5
    YOLO_MODEL_NAME: str = "yolov8n.pt"

settings = Settings()
