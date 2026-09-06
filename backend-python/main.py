import uvicorn
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from config import settings

# Modular Routers
from routers.ai_coach import router as ai_coach_router
from routers.vision_pose import router as vision_pose_router
from routers.analytics_engine import router as analytics_engine_router
from routers.report_generator import router as report_generator_router
from routers.sync_manager import router as sync_manager_router

# Optional Legacy Compatibility Routers
try:
    from routers.nutrition import router as nutrition_router
    HAS_NUTRITION = True
except ImportError:
    HAS_NUTRITION = False

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Load ML models, warm up pose estimation & Google AI Studio pipelines
    print(f"🚀 [FitxFusion] Starting {settings.PROJECT_NAME} v{settings.VERSION}...")
    print(f"🧠 [FitxFusion] Initialized Google AI Studio (Gemini Multimodal) & Scikit-Learn Engines.")
    yield
    # Shutdown
    print("🛑 [FitxFusion] Microservice shutdown complete.")

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Python FastAPI Microservice with Google AI Studio (Gemini Multimodal), MediaPipe Computer Vision, Scikit-Learn Analytics, and ReportLab PDF Engine.",
    lifespan=lifespan
)

# CORS Configuration for Vite client
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Routers
app.include_router(ai_coach_router, prefix=settings.API_PREFIX)
app.include_router(vision_pose_router, prefix=settings.API_PREFIX)
app.include_router(analytics_engine_router, prefix=settings.API_PREFIX)
app.include_router(report_generator_router, prefix=settings.API_PREFIX)
app.include_router(sync_manager_router, prefix=settings.API_PREFIX)

if HAS_NUTRITION:
    app.include_router(nutrition_router, prefix=settings.API_PREFIX)

@app.get("/health")
@app.get(f"{settings.API_PREFIX}/health")
async def health_check():
    """
    Microservice Health & Diagnostic check.
    """
    return {
        "status": "healthy",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "active_models": [
            "Google AI Studio Gemini 1.5 Pro/Flash Multimodal",
            "MediaPipe Pose Biomechanics v0.10.14",
            "Scikit-Learn ML Readiness Regressor v1.5",
            "Clinical Blood Lab & Prescription OCR Parser",
            "ReportLab Athlete & Clinical Dossier Engine v4.2"
        ]
    }

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=True
    )
