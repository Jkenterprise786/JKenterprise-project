# FitxFusion Python FastAPI AI Microservice

This is the high-performance Python microservice for **FitxFusion**, handling:
- **Real-Time Computer Vision & Biomechanics (`/ws/pose-estimation`, `/api/pose/*`)**: MediaPipe landmark detection, squat depth, bicep curl inflection, pushup elbow flare, rep counting, and audio/text form cues.
- **Food & Macro Vision Scanner (`/api/nutrition/analyze-meal`)**: Object detection/segmentation pipeline estimating portions, calories, and macronutrient breakdowns (Protein, Carbs, Fats, Fiber).
- **Context-Aware AI Coach & Voice Engine (`/api/coach/*`)**: Agentic chat with recovery awareness, medical safety guardrails, and Whisper-powered voice workout log parsing.
- **Predictive Analytics & Health Scoring (`/api/analytics/*`)**: Scikit-Learn recovery score regression, 1RM calculator (DOTS, Wilks, Epley), and Olympic barbell plate distribution optimizer.
- **Automated Health & Progress PDF Reports (`/api/reports/generate-pdf`)**: ReportLab-powered clean downloadable PDF reports.

---

## 🚀 Quickstart

### 1. Create and activate a virtual environment
```bash
cd backend-python
python3 -m venv venv
source venv/bin/activate   # On Windows: venv\Scripts\activate
```

### 2. Install dependencies
```bash
pip install -r requirements.txt
```

### 3. Run FastAPI Server
```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Interactive Swagger Docs available at: `http://localhost:8000/docs`

---

## 🐳 Docker Deployment
```bash
docker build -t fitfusion-ai-backend .
docker run -p 8000:8000 fitfusion-ai-backend
```
