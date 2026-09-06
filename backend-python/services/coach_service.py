import re
from typing import Dict, List, Any, Optional

DANGEROUS_PATTERNS = [
    r"starve", r"tapeworm", r"anorexia", r"vomit", r"laxative overdose",
    r"insulin injection.*without prescription", r"steroid cycle without lab",
    r"cut water completely for 3 days"
]

class CoachEngine:
    def __init__(self):
        self.default_persona = (
            "You are FitxFusion's elite biomechanics and fitness coach. "
            "You provide evidence-based, encouraging advice tailored to user recovery and goals."
        )

    def check_safety_guardrails(self, message: str) -> Optional[str]:
        """
        Safety filter to prevent dangerous medical advice or extreme unsafe practices.
        """
        for pattern in DANGEROUS_PATTERNS:
            if re.search(pattern, message, re.IGNORECASE):
                return (
                    "Safety Alert: FitxFusion AI adheres to strict sports-science safety standards. "
                    "We cannot recommend extreme caloric restriction, unauthorized pharmaceuticals, or hazardous practices. "
                    "Please consult a certified healthcare professional for medical inquiries."
                )
        return None

    def generate_coach_response(
        self,
        message: str,
        user_context: Optional[Dict[str, Any]] = None,
        chat_history: Optional[List[Dict[str, str]]] = None
    ) -> Dict[str, Any]:
        safety_violation = self.check_safety_guardrails(message)
        if safety_violation:
            return {
                "reply": safety_violation,
                "is_safety_flagged": True,
                "suggested_actions": ["Review Nutrition Guidelines", "Contact Coach"],
                "recommended_drills": []
            }

        ctx = user_context or {}
        fitness_level = ctx.get("fitness_level", "intermediate")
        recent_rpe = ctx.get("recent_rpe", 7)
        recovery_score = ctx.get("recovery_score", 82)
        primary_goal = ctx.get("primary_goal", "hypertrophy & strength")

        # Context-aware intelligent response synthesis
        msg_lower = message.lower()
        
        if "sore" in msg_lower or "fatigue" in msg_lower or "tired" in msg_lower:
            reply = (
                f"I noticed your current recovery index is at {recovery_score}%. "
                f"Given your target of {primary_goal}, let's modulate training volume today. "
                "Switch heavy compound loading to active recovery (RPE 5–6), incorporate 10 minutes of hip/hamstring mobility drills, and aim for 8+ hours of sleep tonight."
            )
            suggested_actions = ["Log Recovery Score", "Start 10-Min Mobility Drill", "Hydration Check"]
            recommended_drills = ["Couch Stretch (2x60s)", "World's Greatest Stretch (5 reps/side)", "Foam Roll Thoracic Spine"]
        
        elif "squat" in msg_lower or "form" in msg_lower or "knee" in msg_lower:
            reply = (
                "For optimal squat mechanics: Ensure foot tripod pressure (heel, big toe, pinky toe). "
                "Initiate the descent by breaking simultaneously at the hips and knees while driving knees outward in line with your 2nd toe. "
                "Keep your thoracic spine extended to prevent forward trunk collapse."
            )
            suggested_actions = ["Launch Live AI Pose Camera", "Review Squat Form Video", "Log Squat 1RM"]
            recommended_drills = ["Goblet Squat Pauses (3x5)", "Ankle Dorsiflexion Wall Drill", "Box Squat Depth Check"]

        elif "protein" in msg_lower or "diet" in msg_lower or "eat" in msg_lower:
            reply = (
                f"For your {primary_goal} focus, aim for 1.6 to 2.2 grams of protein per kilogram of bodyweight daily. "
                "Distribute protein intake evenly across 3–4 meals with at least 30g per bolus to maximize muscle protein synthesis (MPS) via the leucine threshold."
            )
            suggested_actions = ["Open Food Scanner", "Calculate Daily Macros", "View High-Protein Recipes"]
            recommended_drills = ["Log Breakfast in Food Diary", "Track Water Intake"]

        else:
            reply = (
                f"Got it! Based on your {fitness_level} profile and {primary_goal} focus, "
                "consistency in progressive overload and recovery periodization will drive your biggest breakthroughs. "
                "How can I help you refine your workout or nutrition plan right now?"
            )
            suggested_actions = ["Start Live Workout", "AI Pose Check", "View Analytics"]
            recommended_drills = []

        return {
            "reply": reply,
            "is_safety_flagged": False,
            "suggested_actions": suggested_actions,
            "recommended_drills": recommended_drills,
            "coach_model": "FitxFusion-Biomechanics-v2"
        }

    def parse_voice_workout_log(self, text_transcript: str) -> Dict[str, Any]:
        """
        Extract structured workout log data from voice transcriptions.
        e.g. "I did 3 sets of 10 reps bench press at 80 kilograms"
        """
        # Patterns for exercise name, sets, reps, weight
        sets_match = re.search(r"(\d+)\s*(?:sets|set)", text_transcript, re.IGNORECASE)
        reps_match = re.search(r"(\d+)\s*(?:reps|rep)", text_transcript, re.IGNORECASE)
        weight_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:kg|kgs|kilo|kilograms|lbs|pounds)", text_transcript, re.IGNORECASE)

        # Detect exercise
        exercise = "Custom Workout"
        for ex in ["bench press", "squat", "deadlift", "overhead press", "bicep curl", "lat pulldown", "pull up", "push up", "lunges", "leg press"]:
            if ex in text_transcript.lower():
                exercise = ex.title()
                break

        sets = int(sets_match.group(1)) if sets_match else 3
        reps = int(reps_match.group(1)) if reps_match else 10
        weight = float(weight_match.group(1)) if weight_match else 60.0

        estimated_volume = sets * reps * weight
        estimated_calories = int((sets * reps * 1.5) + (weight * 0.1))

        return {
            "status": "success",
            "raw_transcript": text_transcript,
            "parsed_workout": {
                "exercise_name": exercise,
                "sets": sets,
                "reps": reps,
                "weight_kg": weight,
                "total_volume_kg": estimated_volume,
                "estimated_calories": estimated_calories
            },
            "confirmation_message": f"Successfully parsed: {sets} sets × {reps} reps of {exercise} @ {weight}kg (Total Volume: {estimated_volume:,.0f} kg)."
        }

coach_engine = CoachEngine()
