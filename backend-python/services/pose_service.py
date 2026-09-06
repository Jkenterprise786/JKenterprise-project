import math
from typing import Dict, List, Any, Tuple, Optional

class PoseBiomechanicsEngine:
    def __init__(self):
        # Rep counters state dictionary keyed by session/client_id
        self.sessions: Dict[str, Dict[str, Any]] = {}

    def get_or_create_session(self, session_id: str, exercise_type: str = "squat") -> Dict[str, Any]:
        if session_id not in self.sessions:
            self.sessions[session_id] = {
                "exercise_type": exercise_type.lower(),
                "rep_count": 0,
                "stage": "up",  # "up", "down", "inflection"
                "min_angle": 180.0,
                "max_angle": 0.0,
                "last_feedback": "Ready! Get in position.",
                "rep_history": [],
                "form_scores": []
            }
        return self.sessions[session_id]

    @staticmethod
    def calculate_angle(a: Tuple[float, float], b: Tuple[float, float], c: Tuple[float, float]) -> float:
        """
        Calculate angle ABC with vertex at point B.
        a, b, c are (x, y) tuples in normalized (0.0 to 1.0) coordinates.
        """
        radians = math.atan2(c[1] - b[1], c[0] - b[0]) - math.atan2(a[1] - b[1], a[0] - b[0])
        angle = abs(radians * 180.0 / math.pi)
        if angle > 180.0:
            angle = 360.0 - angle
        return round(angle, 1)

    def process_landmarks(
        self, 
        session_id: str, 
        landmarks: List[Dict[str, float]], 
        exercise_type: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Process a list of 33 MediaPipe landmarks:
        Landmarks dictionary indices:
        11: Left Shoulder, 12: Right Shoulder
        13: Left Elbow, 14: Right Elbow
        15: Left Wrist, 16: Right Wrist
        23: Left Hip, 24: Right Hip
        25: Left Knee, 26: Right Knee
        27: Left Ankle, 28: Right Ankle
        """
        session = self.get_or_create_session(session_id, exercise_type or "squat")
        if exercise_type:
            session["exercise_type"] = exercise_type.lower()
            
        ex = session["exercise_type"]
        
        if len(landmarks) < 29:
            return {
                "session_id": session_id,
                "rep_count": session["rep_count"],
                "feedback": "Position full body in camera frame",
                "form_score": 75,
                "angles": {},
                "stage": session["stage"]
            }

        feedback = session["last_feedback"]
        form_score = 90
        angles: Dict[str, float] = {}

        def get_pt(idx: int) -> Tuple[float, float]:
            return (landmarks[idx]["x"], landmarks[idx]["y"])

        # Biomechanics based on exercise
        if "squat" in ex:
            # Hip (23), Knee (25), Ankle (27)
            left_knee_angle = self.calculate_angle(get_pt(23), get_pt(25), get_pt(27))
            right_knee_angle = self.calculate_angle(get_pt(24), get_pt(26), get_pt(28))
            knee_angle = round((left_knee_angle + right_knee_angle) / 2.0, 1)
            
            # Shoulder (11), Hip (23), Knee (25)
            torso_angle = self.calculate_angle(get_pt(11), get_pt(23), get_pt(25))
            
            angles = {
                "knee_angle": knee_angle,
                "torso_angle": torso_angle,
                "left_knee": left_knee_angle,
                "right_knee": right_knee_angle
            }

            # Squat State Machine
            if knee_angle > 160:
                if session["stage"] == "down":
                    session["rep_count"] += 1
                    feedback = "Rep complete! Excellent depth."
                    session["rep_history"].append({"rep": session["rep_count"], "depth_angle": session["min_angle"]})
                    session["min_angle"] = 180.0
                session["stage"] = "up"
            elif knee_angle < 95:
                session["stage"] = "down"
                session["min_angle"] = min(session["min_angle"], knee_angle)
                if torso_angle < 45:
                    feedback = "Keep your chest high and back straight"
                    form_score = 70
                else:
                    feedback = "Great parallel depth! Drive through your heels."
                    form_score = 98
            elif 95 <= knee_angle <= 140:
                if session["stage"] == "up":
                    feedback = "Squat down lower — aim for parallel"

        elif "curl" in ex:
            # Shoulder (11), Elbow (13), Wrist (15)
            left_elbow = self.calculate_angle(get_pt(11), get_pt(13), get_pt(15))
            right_elbow = self.calculate_angle(get_pt(12), get_pt(14), get_pt(16))
            elbow_angle = min(left_elbow, right_elbow)
            
            angles = {
                "elbow_angle": elbow_angle,
                "left_elbow": left_elbow,
                "right_elbow": right_elbow
            }

            if elbow_angle > 150:
                if session["stage"] == "up":
                    session["rep_count"] += 1
                    feedback = "Rep counted! Full range of motion."
                    session["rep_history"].append({"rep": session["rep_count"]})
                session["stage"] = "down"
            elif elbow_angle < 45:
                session["stage"] = "up"
                feedback = "Peak contraction! Squeeze biceps at the top."
                form_score = 96
            else:
                feedback = "Keep elbows locked close to your torso"

        elif "pushup" in ex or "push_up" in ex or "push-up" in ex:
            # Shoulder (11), Elbow (13), Wrist (15)
            elbow_angle = self.calculate_angle(get_pt(11), get_pt(13), get_pt(15))
            # Shoulder (11), Hip (23), Ankle (27)
            body_line = self.calculate_angle(get_pt(11), get_pt(23), get_pt(27))
            
            angles = {
                "elbow_angle": elbow_angle,
                "body_line_angle": body_line
            }

            if body_line < 155:
                feedback = "Tighten your core — avoid sagging your hips"
                form_score = 65
            elif elbow_angle > 155:
                if session["stage"] == "down":
                    session["rep_count"] += 1
                    feedback = "Rep counted! Solid push-up."
                session["stage"] = "up"
            elif elbow_angle < 90:
                session["stage"] = "down"
                feedback = "Deep chest touch! Push back up."
                form_score = 95
            else:
                feedback = "Lower chest closer to the floor"

        else:
            # Generic Movement Tracking
            left_knee = self.calculate_angle(get_pt(23), get_pt(25), get_pt(27))
            angles = {"joint_angle": left_knee}
            feedback = "Tracking form smoothly"

        session["last_feedback"] = feedback
        session["form_scores"].append(form_score)
        avg_score = round(sum(session["form_scores"][-10:]) / len(session["form_scores"][-10:]), 1)

        return {
            "session_id": session_id,
            "exercise_type": session["exercise_type"],
            "rep_count": session["rep_count"],
            "stage": session["stage"],
            "feedback": feedback,
            "form_score": avg_score,
            "angles": angles
        }

pose_engine = PoseBiomechanicsEngine()
