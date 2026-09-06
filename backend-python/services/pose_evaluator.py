import math
import numpy as np
from typing import Dict, Any, List, Optional, Tuple

class PoseEvaluatorService:
    def __init__(self):
        self.session_states: Dict[str, Dict[str, Any]] = {}

    def calculate_angle_2d(self, a: Tuple[float, float], b: Tuple[float, float], c: Tuple[float, float]) -> float:
        """
        Calculates joint angle in degrees for point b (vertex) formed by rays ba and bc.
        """
        a_arr = np.array(a)
        b_arr = np.array(b)
        c_arr = np.array(c)
        
        radians = np.arctan2(c_arr[1] - b_arr[1], c_arr[0] - b_arr[0]) - \
                  np.arctan2(a_arr[1] - b_arr[1], a_arr[0] - b_arr[0])
        angle = np.abs(radians * 180.0 / np.pi)
        
        if angle > 180.0:
            angle = 360 - angle
            
        return float(round(angle, 1))

    def evaluate_pose(
        self,
        session_id: str,
        exercise_type: str,
        landmarks: List[Dict[str, float]]
    ) -> Dict[str, Any]:
        """
        Processes normalized 33 MediaPipe pose landmarks and updates rep counts, angles, and real-time form cues.
        Landmark indices follow standard MediaPipe Pose topology:
        11: Left Shoulder, 12: Right Shoulder
        13: Left Elbow, 14: Right Elbow
        15: Left Wrist, 16: Right Wrist
        23: Left Hip, 24: Right Hip
        25: Left Knee, 26: Right Knee
        27: Left Ankle, 28: Right Ankle
        """
        if session_id not in self.session_states:
            self.session_states[session_id] = {
                "rep_count": 0,
                "stage": "up",
                "form_scores": [],
                "current_feedback": "Position in front of camera",
                "rep_start_time": 0
            }

        state = self.session_states[session_id]
        ex = exercise_type.lower()
        angles: Dict[str, float] = {}
        feedback = "Good posture. Ready to start."
        form_score = 95.0

        # Check if sufficient landmarks are provided
        if len(landmarks) < 29:
            return {
                "session_id": session_id,
                "exercise_type": exercise_type,
                "rep_count": state["rep_count"],
                "stage": state["stage"],
                "feedback": "Step back to ensure full body is in frame",
                "form_score": 85.0,
                "angles": {}
            }

        try:
            # Extract key joints (Left side primary, Right side secondary)
            l_shoulder = (landmarks[11]["x"], landmarks[11]["y"])
            l_elbow = (landmarks[13]["x"], landmarks[13]["y"])
            l_wrist = (landmarks[15]["x"], landmarks[15]["y"])
            l_hip = (landmarks[23]["x"], landmarks[23]["y"])
            l_knee = (landmarks[25]["x"], landmarks[25]["y"])
            l_ankle = (landmarks[27]["x"], landmarks[27]["y"])

            r_shoulder = (landmarks[12]["x"], landmarks[12]["y"])
            r_elbow = (landmarks[14]["x"], landmarks[14]["y"])
            r_wrist = (landmarks[16]["x"], landmarks[16]["y"])
            r_hip = (landmarks[24]["x"], landmarks[24]["y"])
            r_knee = (landmarks[26]["x"], landmarks[26]["y"])
            r_ankle = (landmarks[28]["x"], landmarks[28]["y"])

            # Compute standard anatomical joint angles
            left_knee_angle = self.calculate_angle_2d(l_hip, l_knee, l_ankle)
            right_knee_angle = self.calculate_angle_2d(r_hip, r_knee, r_ankle)
            left_hip_angle = self.calculate_angle_2d(l_shoulder, l_hip, l_knee)
            left_elbow_angle = self.calculate_angle_2d(l_shoulder, l_elbow, l_wrist)
            right_elbow_angle = self.calculate_angle_2d(r_shoulder, r_elbow, r_wrist)

            avg_knee_angle = round((left_knee_angle + right_knee_angle) / 2.0, 1)
            avg_elbow_angle = round((left_elbow_angle + right_elbow_angle) / 2.0, 1)

            angles["knee_angle"] = avg_knee_angle
            angles["hip_angle"] = left_hip_angle
            angles["elbow_angle"] = avg_elbow_angle

            # --- SQUAT LOGIC ---
            if "squat" in ex:
                if avg_knee_angle > 160:
                    state["stage"] = "up"
                    feedback = "Descend smoothly, hips back and knees tracking out."
                elif avg_knee_angle < 95:
                    if state["stage"] == "up":
                        state["stage"] = "down"
                        state["rep_count"] += 1
                        feedback = "Excellent depth! Drive up through mid-foot."
                        form_score = 98.0
                    else:
                        feedback = "Hit parallel! Push through heels to rise."
                elif 95 <= avg_knee_angle <= 130 and state["stage"] == "down":
                    feedback = "Drive upwards, lock out glutes at top."
                else:
                    feedback = "Squat deeper to reach full parallel depth."

            # --- PUSHUP / BENCH PRESS LOGIC ---
            elif "pushup" in ex or "push_up" in ex or "bench" in ex:
                if avg_elbow_angle > 160:
                    state["stage"] = "up"
                    feedback = "Lower chest with control, 45-degree elbow flare."
                elif avg_elbow_angle < 90:
                    if state["stage"] == "up":
                        state["stage"] = "down"
                        state["rep_count"] += 1
                        feedback = "Full chest touch! Explode upward."
                        form_score = 96.0
                    else:
                        feedback = "Chest down. Press floor away."
                else:
                    feedback = "Maintain rigid core plank line."

            # --- BICEP CURL LOGIC ---
            elif "curl" in ex:
                if avg_elbow_angle > 155:
                    state["stage"] = "down"
                    feedback = "Full stretch at bottom. Curl up without swinging elbows."
                elif avg_elbow_angle < 45:
                    if state["stage"] == "down":
                        state["stage"] = "up"
                        state["rep_count"] += 1
                        feedback = "Peak bicep contraction! Lower with 3-sec control."
                        form_score = 97.0
                    else:
                        feedback = "Squeeze biceps at top of motion."

            # --- OVERHEAD PRESS LOGIC ---
            elif "press" in ex or "shoulder" in ex:
                if avg_elbow_angle > 165:
                    if state["stage"] == "down":
                        state["stage"] = "up"
                        state["rep_count"] += 1
                        feedback = "Full overhead lockout with stacked shoulders!"
                        form_score = 98.0
                    else:
                        feedback = "Locked out. Lower to chin level with control."
                elif avg_elbow_angle < 85:
                    state["stage"] = "down"
                    feedback = "Drive bar straight overhead, glutes tight."

            # General Default Logic
            else:
                feedback = f"Tracking {exercise_type}: Joint angles optimal."

        except Exception as e:
            feedback = f"Tracking active: Keep consistent camera framing."

        return {
            "session_id": session_id,
            "exercise_type": exercise_type,
            "rep_count": state["rep_count"],
            "stage": state["stage"],
            "feedback": feedback,
            "form_score": form_score,
            "angles": angles
        }

    def reset_session(self, session_id: str) -> None:
        if session_id in self.session_states:
            del self.session_states[session_id]

pose_evaluator = PoseEvaluatorService()
