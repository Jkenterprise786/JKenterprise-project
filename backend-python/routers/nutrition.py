from typing import Optional
from fastapi import APIRouter, File, UploadFile, Form, HTTPException
from pydantic import BaseModel
from services.nutrition_service import nutrition_engine, FOOD_DATABASE

router = APIRouter(prefix="/nutrition", tags=["Food & Macro Vision Scanner"])

class NutritionAnalyzeJsonRequest(BaseModel):
    image_base64: Optional[str] = None
    meal_hint: Optional[str] = None

@router.post("/analyze-meal")
async def analyze_meal(
    file: Optional[UploadFile] = File(None),
    meal_hint: Optional[str] = Form(None)
):
    """
    Accepts meal photo upload via multipart/form-data.
    Runs YOLOv8 & Vision detection pipeline for portion & macronutrient analysis.
    """
    try:
        contents = None
        filename = None
        if file:
            contents = await file.read()
            filename = file.filename

        result = nutrition_engine.analyze_image(
            image_bytes=contents,
            filename=filename,
            prompt_hint=meal_hint
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Meal vision processing error: {str(e)}")

@router.post("/analyze-meal-json")
async def analyze_meal_json(payload: NutritionAnalyzeJsonRequest):
    """
    JSON payload endpoint for Base64 image submissions from client.
    """
    try:
        result = nutrition_engine.analyze_image(
            image_bytes=None,
            filename=None,
            prompt_hint=payload.meal_hint
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/food-database")
async def get_food_database():
    """
    Returns the microservice food database and nutritional reference table.
    """
    return {
        "count": len(FOOD_DATABASE),
        "items": FOOD_DATABASE
    }
