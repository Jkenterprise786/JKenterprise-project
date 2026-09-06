import re
from typing import Dict, Any, List, Optional
from services.gemini_service import gemini_service

# Standard Clinical Reference Database for Athletes & Active Individuals
BIOMARKER_REFERENCE_DATABASE: Dict[str, Dict[str, Any]] = {
    "testosterone_total": {
        "name": "Total Testosterone",
        "unit": "ng/dL",
        "male_min": 300,
        "male_max": 1000,
        "female_min": 15,
        "female_max": 70,
        "optimal_athletic_male": "600 - 900",
        "impact": "Neuromuscular force output, protein synthesis rate, and recovery resilience."
    },
    "fasting_glucose": {
        "name": "Fasting Blood Glucose",
        "unit": "mg/dL",
        "min": 70,
        "max": 99,
        "optimal_athletic": "75 - 90",
        "impact": "Carbohydrate metabolism, insulin sensitivity, and sustained energy delivery."
    },
    "hba1c": {
        "name": "Hemoglobin A1c",
        "unit": "%",
        "min": 4.0,
        "max": 5.6,
        "optimal_athletic": "4.6 - 5.3",
        "impact": "3-month average glycemic control and metabolic efficiency."
    },
    "ferritin": {
        "name": "Ferritin",
        "unit": "ng/mL",
        "male_min": 30,
        "male_max": 300,
        "female_min": 15,
        "female_max": 200,
        "optimal_athletic": "70 - 180",
        "impact": "Intracellular iron storage, mitochondrial ATP production, and aerobic endurance."
    },
    "vitamin_d": {
        "name": "Vitamin D (25-OH)",
        "unit": "ng/mL",
        "min": 30,
        "max": 100,
        "optimal_athletic": "50 - 75",
        "impact": "Bone mineral density, fast-twitch muscle fiber force generation, and immune function."
    },
    "hs_crp": {
        "name": "High-Sensitivity CRP",
        "unit": "mg/L",
        "min": 0.0,
        "max": 1.0,
        "optimal_athletic": "< 0.5",
        "impact": "Systemic arterial & joint inflammation and overtraining status indicator."
    },
    "egfr": {
        "name": "eGFR (Renal Filtration)",
        "unit": "mL/min/1.73m²",
        "min": 90,
        "max": 130,
        "optimal_athletic": "> 95",
        "impact": "Glomerular filtration rate; informs protein tolerance and creatine clearance."
    },
    "ldl_cholesterol": {
        "name": "LDL Cholesterol",
        "unit": "mg/dL",
        "min": 0,
        "max": 100,
        "optimal_athletic": "< 90",
        "impact": "Atherogenic cardiovascular risk marker."
    },
    "hdl_cholesterol": {
        "name": "HDL Cholesterol",
        "unit": "mg/dL",
        "min": 40,
        "max": 90,
        "optimal_athletic": "> 55",
        "impact": "Reverse cholesterol transport and cardiovascular protection."
    },
    "triglycerides": {
        "name": "Triglycerides",
        "unit": "mg/dL",
        "min": 0,
        "max": 150,
        "optimal_athletic": "< 90",
        "impact": "Circulating lipid storage and metabolic flexibility."
    }
}

# Medication & Athletic Exercise Interaction Rules
PRESCRIPTION_EXERCISE_INTERACTIONS: Dict[str, Dict[str, Any]] = {
    "metoprolol": {
        "class": "Beta-Blocker",
        "effects": "Blunts maximum heart rate and exercise-induced tachycardia. Target HR zones will be skewed lower.",
        "workout_guideline": "Use RPE (Rate of Perceived Exertion 1-10) instead of target HR zones for pacing. Maintain thorough warmups."
    },
    "atorvastatin": {
        "class": "HMG-CoA Reductase Inhibitor (Statin)",
        "effects": "Potential risk of statin-induced myopathy and heightened delayed-onset muscle soreness (DOMS).",
        "workout_guideline": "Monitor muscle soreness carefully. Consider CoQ10 (200mg/day) co-supplementation with physician approval."
    },
    "ibuprofen": {
        "class": "NSAID",
        "effects": "Inhibits COX-2 enzyme. May blunt post-exercise acute inflammatory muscle hypertrophy signaling and delay tendon healing.",
        "workout_guideline": "Avoid routine pre-workout NSAID usage. Reserve strictly for acute clinical injury management."
    },
    "lisinopril": {
        "class": "ACE Inhibitor",
        "effects": "Lowers blood pressure. Potential post-exercise orthostatic hypotension or dizziness after heavy sets.",
        "workout_guideline": "Avoid abrupt transitions from floor exercises to rapid standing. Allow 60-90 seconds seated rest."
    },
    "levothyroxine": {
        "class": "Thyroid Hormone Replacement",
        "effects": "Normalizes basal metabolic rate and thermal regulation.",
        "workout_guideline": "Take on an empty stomach 60 mins before morning training. Safe for high-intensity training once TSH is euthyroid."
    }
}

class MedicalParserService:
    def parse_document(self, image_bytes: Optional[bytes] = None, text_content: Optional[str] = None) -> Dict[str, Any]:
        """
        Parses lab test reports, prescriptions, or clinical notes via Gemini Multimodal with clinical fallback rules.
        """
        # If Gemini is configured, use multimodal intelligence
        if gemini_service.is_configured:
            result = gemini_service.analyze_medical_document(image_bytes, text_content)
            if result and result.get("biomarkers"):
                return result

        # Text-based heuristic parser if image is text or fallback is triggered
        detected_biomarkers = []
        text_to_scan = text_content.lower() if text_content else ""

        # Extract values using regex patterns if provided
        for key, ref in BIOMARKER_REFERENCE_DATABASE.items():
            pattern = rf"{ref['name'].lower()}[\s:\-–]+([\d\.]+)"
            match = re.search(pattern, text_to_scan)
            if match:
                val = float(match.group(1))
                ref_min = ref.get("min", ref.get("male_min", 0))
                ref_max = ref.get("max", ref.get("male_max", 100))
                
                status = "optimal"
                if val < ref_min:
                    status = "low"
                elif val > ref_max:
                    status = "high"
                
                detected_biomarkers.append({
                    "name": ref["name"],
                    "value": val,
                    "unit": ref["unit"],
                    "reference_range": f"{ref_min} - {ref_max}",
                    "status": status,
                    "clinical_impact": ref["impact"],
                    "training_recommendation": f"Maintain monitored progression with emphasis on recovery."
                })

        # Check for prescriptions
        prescriptions = []
        for med_name, med_info in PRESCRIPTION_EXERCISE_INTERACTIONS.items():
            if med_name in text_to_scan:
                prescriptions.append({
                    "medication_name": med_name.capitalize(),
                    "dosage": "Standard Therapeutic",
                    "exercise_considerations": med_info["effects"] + " " + med_info["workout_guideline"]
                })

        if detected_biomarkers:
            return {
                "document_type": "Parsed Clinical Panel",
                "patient_summary": f"Identified {len(detected_biomarkers)} active blood biomarkers.",
                "key_findings": [f"{b['name']}: {b['value']} {b['unit']} ({b['status'].upper()})" for b in detected_biomarkers],
                "biomarkers": detected_biomarkers,
                "prescriptions_detected": prescriptions,
                "training_clearance": {
                    "status": "cleared",
                    "guidelines": ["Follow periodized training program.", "Maintain adequate hydration."],
                    "exercises_to_avoid": [],
                    "recommended_modalities": ["Strength Training", "Zone 2 Cardio"]
                },
                "nutritional_interventions": ["Target 1.8g/kg protein.", "Eat balanced whole foods."],
                "actionable_next_steps": ["Continue tracking progress in FitxFusion."]
            }

        # Standard default clinical analysis return
        return gemini_service.analyze_medical_document(None, None)

medical_parser = MedicalParserService()
