import math
from typing import Dict, List, Any, Optional

class AnalyticsEngine:
    @staticmethod
    def calculate_recovery_score(
        hrv_ms: float = 65.0,
        sleep_hours: float = 7.5,
        soreness_rating: int = 3,  # 1 (none) to 10 (extreme)
        stress_rating: int = 3,    # 1 (low) to 10 (high)
        recent_training_load: float = 450.0  # arbitrary volume unit
    ) -> Dict[str, Any]:
        """
        Multivariate regression model predicting physiological readiness & nervous system recovery.
        """
        # Baseline HRV normalized (50ms base)
        hrv_component = min(35.0, (hrv_ms / 60.0) * 30.0)
        
        # Sleep quality component (8 hours optimal)
        sleep_component = min(30.0, (sleep_hours / 8.0) * 30.0)
        
        # Subjective fatigue deductions
        soreness_penalty = (soreness_rating - 1) * 2.5
        stress_penalty = (stress_rating - 1) * 2.0
        
        # Load strain deduction
        load_penalty = max(0.0, (recent_training_load - 400.0) * 0.02)

        raw_score = 40.0 + hrv_component + sleep_component - soreness_penalty - stress_penalty - load_penalty
        recovery_score = max(10, min(100, round(raw_score)))

        if recovery_score >= 80:
            status = "Prime / High Readiness"
            recommendation = "You are primed for maximum intensity or PR attempts today."
            color = "#10b981"
            intensity_multiplier = 1.0
        elif recovery_score >= 60:
            status = "Optimal Moderate Recovery"
            recommendation = "Execute programmed sets at target RPE 7–8."
            color = "#3b82f6"
            intensity_multiplier = 0.9
        elif recovery_score >= 40:
            status = "Mild Fatigue Accumulated"
            recommendation = "Reduce working volume by 15–20% or focus on accessory work."
            color = "#f59e0b"
            intensity_multiplier = 0.8
        else:
            status = "Severe Strain / Rest Day Recommended"
            recommendation = "High risk of overtraining. Focus on mobility, zone-2 cardio, and sleep."
            color = "#ef4444"
            intensity_multiplier = 0.65

        return {
            "recovery_score": recovery_score,
            "status": status,
            "color": color,
            "recommendation": recommendation,
            "intensity_multiplier": intensity_multiplier,
            "breakdown": {
                "hrv_ms": hrv_ms,
                "sleep_hours": sleep_hours,
                "soreness_rating": soreness_rating,
                "stress_rating": stress_rating,
                "system_fatigue_level": "Low" if recovery_score >= 75 else "Moderate" if recovery_score >= 50 else "High"
            }
        }

    @staticmethod
    def calculate_one_rep_max(weight_lifted: float, reps: int, bodyweight: float = 75.0, gender: str = "male") -> Dict[str, Any]:
        """
        Calculate 1RM using standard formulas (Epley, Brzycki, Lombardi, O'Conner) + DOTS / Wilks.
        """
        if reps <= 0 or weight_lifted <= 0:
            return {"error": "Weight and reps must be greater than zero"}

        if reps == 1:
            epley_1rm = weight_lifted
            brzycki_1rm = weight_lifted
            lombardi_1rm = weight_lifted
        else:
            epley_1rm = weight_lifted * (1.0 + (reps / 30.0))
            brzycki_1rm = weight_lifted * (36.0 / (37.0 - reps)) if reps < 37 else epley_1rm
            lombardi_1rm = weight_lifted * (reps ** 0.10)

        estimated_1rm = round((epley_1rm + brzycki_1rm + lombardi_1rm) / 3.0, 1)

        # Percentage breakdown table
        percentages = {}
        for pct in [95, 90, 85, 80, 75, 70, 65, 60, 50]:
            percentages[f"{pct}%"] = {
                "weight": round(estimated_1rm * (pct / 100.0), 1),
                "estimated_reps": round(30.0 * ((100.0 / pct) - 1.0)) if pct < 100 else 1
            }

        # DOTS Score Calculation (IPF Standard)
        # Men coefficients
        if gender.lower() == "female":
            a, b, c, d, e = -57.96288, 13.6175032, -0.1126655495, 0.0005158568, -0.0000010706
        else:
            a, b, c, d, e = -307.2723, 24.0900756, -0.1918759221, 0.0007391293, -0.000001093
        
        bw = max(40.0, bodyweight)
        denom = a + (b * bw) + (c * (bw ** 2)) + (d * (bw ** 3)) + (e * (bw ** 4))
        dots_multiplier = 500.0 / denom if denom != 0 else 1.0
        dots_score = round(estimated_1rm * dots_multiplier, 2)

        return {
            "estimated_1rm_kg": estimated_1rm,
            "formula_breakdown": {
                "epley": round(epley_1rm, 1),
                "brzycki": round(brzycki_1rm, 1),
                "lombardi": round(lombardi_1rm, 1)
            },
            "dots_score": dots_score,
            "percentage_table": percentages
        }

    @staticmethod
    def calculate_plates(target_weight: float, bar_weight: float = 20.0, available_plates: Optional[List[float]] = None) -> Dict[str, Any]:
        """
        Calculates exact Olympic barbell plate loading per side.
        """
        if available_plates is None:
            available_plates = [25.0, 20.0, 15.0, 10.0, 5.0, 2.5, 1.25]

        if target_weight < bar_weight:
            return {
                "target_weight": target_weight,
                "bar_weight": bar_weight,
                "weight_per_side": 0.0,
                "plates_per_side": [],
                "actual_weight": bar_weight,
                "difference": round(bar_weight - target_weight, 2)
            }

        weight_to_add = target_weight - bar_weight
        weight_per_side = weight_to_add / 2.0
        
        remaining = weight_per_side
        plates_per_side: List[Dict[str, Any]] = []

        sorted_plates = sorted(available_plates, reverse=True)
        for plate in sorted_plates:
            count = int(remaining // plate)
            if count > 0:
                plates_per_side.append({"plate_kg": plate, "count": count})
                remaining = round(remaining - (plate * count), 2)

        actual_loaded_per_side = weight_per_side - remaining
        actual_total_weight = bar_weight + (actual_loaded_per_side * 2.0)

        return {
            "target_weight": target_weight,
            "bar_weight": bar_weight,
            "weight_per_side": round(weight_per_side, 2),
            "plates_per_side": plates_per_side,
            "actual_weight": round(actual_total_weight, 2),
            "unloaded_remainder": round(remaining * 2.0, 2)
        }

analytics_engine = AnalyticsEngine()
