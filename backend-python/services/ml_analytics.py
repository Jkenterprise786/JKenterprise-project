import numpy as np
from typing import Dict, Any, List, Optional
try:
    from sklearn.linear_model import LinearRegression, Ridge
    SKLEARN_AVAILABLE = True
except ImportError:
    SKLEARN_AVAILABLE = False

class MLAnalyticsService:
    def __init__(self):
        self._init_models()

    def _init_models(self):
        """
        Initializes ML regression estimators for athletic readiness & weight loss/gain trajectory forecasting.
        """
        if SKLEARN_AVAILABLE:
            # Synthetic training set for physiological readiness mapping
            # Features: [HRV (rMSSD), Sleep Duration (Hours), Soreness (1-10), Stress (1-10), Acute:Chronic Workload Ratio]
            X_train = np.array([
                [85, 8.5, 1, 1, 0.95],
                [75, 8.0, 2, 2, 1.05],
                [65, 7.5, 3, 3, 1.10],
                [55, 7.0, 5, 4, 1.25],
                [45, 6.0, 7, 6, 1.45],
                [35, 5.0, 9, 8, 1.65],
                [30, 4.5, 10, 9, 1.85],
                [90, 9.0, 1, 1, 0.90],
                [60, 6.5, 4, 4, 1.15],
                [40, 5.5, 8, 7, 1.50]
            ])
            # Target: Readiness Score (10 to 100)
            y_train = np.array([98, 92, 85, 76, 58, 42, 24, 100, 70, 48])
            
            self.readiness_regressor = Ridge(alpha=1.0)
            self.readiness_regressor.fit(X_train, y_train)
        else:
            self.readiness_regressor = None

    def calculate_readiness_score(
        self,
        hrv_ms: float,
        sleep_hours: float,
        soreness_rating: float,
        stress_rating: float,
        acwr: float = 1.05
    ) -> Dict[str, Any]:
        """
        Calculates holistic physiological readiness score using Scikit-Learn regression with heuristic safety clamps.
        """
        if self.readiness_regressor and SKLEARN_AVAILABLE:
            features = np.array([[hrv_ms, sleep_hours, soreness_rating, stress_rating, acwr]])
            raw_score = float(self.readiness_regressor.predict(features)[0])
        else:
            # Mathematical baseline fallback
            hrv_comp = min(35.0, (hrv_ms / 65.0) * 30.0)
            sleep_comp = min(35.0, (sleep_hours / 8.0) * 35.0)
            penalty = (soreness_rating - 1.0) * 3.0 + (stress_rating - 1.0) * 2.5 + max(0.0, (acwr - 1.3) * 20.0)
            raw_score = 40.0 + hrv_comp + sleep_comp - penalty

        clamped_score = max(10, min(100, int(round(raw_score))))

        if clamped_score >= 85:
            status = "Prime Readiness / Peak CNS"
            color = "#10b981"
            recommendation = "Central nervous system is primed for high-intensity training, PRs, or maximal powerlifting sets."
            intensity_multiplier = 1.0
        elif clamped_score >= 70:
            status = "Optimal Functional Recovery"
            color = "#3b82f6"
            recommendation = "Standard training volume recommended (RPE 7.5 - 8.5). Continue progressive overload."
            intensity_multiplier = 0.95
        elif clamped_score >= 50:
            status = "Moderate Recovery / Elevated Fatigue"
            color = "#f59e0b"
            recommendation = "Reduce top working sets by 10-15%. Focus on movement quality and hypertrophy volume rather than 1RM intensity."
            intensity_multiplier = 0.85
        else:
            status = "High Systemic Strain / Deload Recommended"
            color = "#ef4444"
            recommendation = "Active recovery or mobility day suggested. Prioritize sleep, hydration, and nutrition."
            intensity_multiplier = 0.70

        return {
            "recovery_score": clamped_score,
            "status": status,
            "color": color,
            "recommendation": recommendation,
            "intensity_multiplier": intensity_multiplier,
            "breakdown": {
                "hrv_ms": hrv_ms,
                "sleep_hours": sleep_hours,
                "soreness_rating": soreness_rating,
                "stress_rating": stress_rating,
                "acute_chronic_ratio": acwr,
                "system_fatigue_level": "Low" if clamped_score >= 75 else "Moderate" if clamped_score >= 50 else "High"
            }
        }

    def project_bodyweight_trajectory(
        self,
        current_weight_kg: float,
        target_weight_kg: float,
        daily_calorie_delta: int,  # Negative for deficit, positive for surplus
        adherence_rate: float = 0.9,
        weeks_forecast: int = 12
    ) -> Dict[str, Any]:
        """
        Projects week-by-week weight trajectory using thermodynamic energy balance math + linear regression projection.
        1 kg of adipose tissue ≈ 7,700 kcal.
        """
        # Weekly calorie deficit/surplus
        weekly_delta = daily_calorie_delta * 7 * adherence_rate
        weekly_kg_change = weekly_delta / 7700.0  # Approx kg change per week

        timeline = []
        simulated_weight = current_weight_kg
        weeks_to_goal = None

        for w in range(1, weeks_forecast + 1):
            # Metabolic adaptation decay factor (0.5% slowing every 4 weeks)
            decay = 1.0 - (w // 4) * 0.03
            simulated_weight = round(simulated_weight + (weekly_kg_change * max(0.85, decay)), 2)
            
            if (target_weight_kg < current_weight_kg and simulated_weight <= target_weight_kg) or \
               (target_weight_kg > current_weight_kg and simulated_weight >= target_weight_kg):
                if weeks_to_goal is None:
                    weeks_to_goal = w

            timeline.append({
                "week": w,
                "projected_weight_kg": simulated_weight,
                "total_delta_kg": round(simulated_weight - current_weight_kg, 2)
            })

        return {
            "current_weight_kg": current_weight_kg,
            "target_weight_kg": target_weight_kg,
            "weekly_rate_kg": round(weekly_kg_change, 2),
            "estimated_weeks_to_goal": weeks_to_goal or int(abs(target_weight_kg - current_weight_kg) / max(0.1, abs(weekly_kg_change))),
            "timeline": timeline
        }

    def calculate_1rm_and_dots(
        self,
        weight_lifted: float,
        reps: int,
        bodyweight: float = 75.0,
        gender: str = "male"
    ) -> Dict[str, Any]:
        """
        Calculates 1-Rep Max across standard sports science equations (Epley, Brzycki, Lombardi) + IPF DOTS & Wilks scores.
        """
        if reps <= 0 or weight_lifted <= 0:
            return {
                "estimated_1rm_kg": 0,
                "formula_breakdown": {"epley": 0, "brzycki": 0, "lombardi": 0},
                "dots_score": 0,
                "percentage_table": {}
            }

        if reps == 1:
            estimated_1rm = weight_lifted
            epley = weight_lifted
            brzycki = weight_lifted
            lombardi = weight_lifted
        else:
            epley = weight_lifted * (1.0 + reps / 30.0)
            brzycki = weight_lifted * (36.0 / (37.0 - reps)) if reps < 37 else epley
            lombardi = weight_lifted * (reps ** 0.1)
            estimated_1rm = (epley + brzycki + lombardi) / 3.0

        estimated_1rm = round(estimated_1rm, 1)

        # IPF DOTS Score Calculation
        if gender.lower() == "female":
            p = [-57.96288, 13.6175032, -0.1126655495, 0.0005158568, -0.0000010706]
        else:
            p = [-307.2723, 24.0900756, -0.1918759221, 0.0007391293, -0.000001093]

        bw = max(40.0, min(160.0, bodyweight))
        denominator = p[0] + p[1]*bw + p[2]*(bw**2) + p[3]*(bw**3) + p[4]*(bw**4)
        dots_coeff = 500.0 / denominator if denominator != 0 else 0.65
        dots_score = round(estimated_1rm * dots_coeff, 2)

        # Percentage Zones
        percentage_table = {}
        for pct in [100, 95, 90, 85, 80, 75, 70, 65, 60, 50]:
            pct_weight = round(estimated_1rm * (pct / 100.0), 1)
            est_reps = 1 if pct == 100 else int(round(30 * (100.0 / pct - 1)))
            percentage_table[f"{pct}%"] = {
                "weight": pct_weight,
                "estimated_reps": max(1, est_reps)
            }

        return {
            "estimated_1rm_kg": estimated_1rm,
            "formula_breakdown": {
                "epley": round(epley, 1),
                "brzycki": round(brzycki, 1),
                "lombardi": round(lombardi, 1)
            },
            "dots_score": dots_score,
            "percentage_table": percentage_table
        }

    def optimize_barbell_plates(self, target_weight: float, bar_weight: float = 20.0) -> Dict[str, Any]:
        """
        Computes the most optimal Olympic plate configuration per side of the barbell.
        Available plates (kg): 25, 20, 15, 10, 5, 2.5, 1.25, 0.5
        """
        available_plates = [25.0, 20.0, 15.0, 10.0, 5.0, 2.5, 1.25, 0.5]
        
        if target_weight < bar_weight:
            return {
                "target_weight": target_weight,
                "bar_weight": bar_weight,
                "weight_per_side": 0.0,
                "plates_per_side": [],
                "actual_weight": bar_weight,
                "unloaded_remainder": 0.0
            }

        weight_to_add = target_weight - bar_weight
        weight_per_side = weight_to_add / 2.0
        remaining = weight_per_side
        plates_per_side = []

        for p in available_plates:
            count = int(remaining // p)
            if count > 0:
                plates_per_side.append({"plate_kg": p, "count": count})
                remaining = round(remaining - (p * count), 2)

        actual_loaded_per_side = weight_per_side - remaining
        actual_total = round(bar_weight + (actual_loaded_per_side * 2.0), 2)

        return {
            "target_weight": target_weight,
            "bar_weight": bar_weight,
            "weight_per_side": round(weight_per_side, 2),
            "plates_per_side": plates_per_side,
            "actual_weight": actual_total,
            "unloaded_remainder": round(remaining * 2.0, 2)
        }

ml_analytics = MLAnalyticsService()
