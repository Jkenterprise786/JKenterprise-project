import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useToast } from "@/components/ui/use-toast";

export type AiPersona = "olympic" | "scientist" | "zen" | "hype";
export type ReasoningDepth = "reflex" | "balanced" | "deep";

export interface GeneratedRoutine {
  id: string;
  title: string;
  focus: string;
  duration: number;
  intensity: string;
  equipment: string[];
  exercises: {
    name: string;
    sets: number;
    reps: string;
    tempo: string;
    restSec: number;
    targetMuscle: string;
    coachingTip: string;
  }[];
  totalCaloriesEst: number;
  warmupDrill: string;
  cooldownDrill: string;
}

export interface PredictiveProgressData {
  labels: string[];
  benchPress: number[];
  squat: number[];
  deadlift: number[];
  projectedBench: number[];
  projectedSquat: number[];
  projectedDeadlift: number[];
  plateauRisk: number;
  optimalDeloadWeek: number;
}

export interface BodyMetricLog {
  date: string;
  chestCm: number;
  waistCm: number;
  bicepsCm: number;
  thighsCm: number;
  bodyFatPercent: number;
}

export interface AiIntelligenceContextType {
  aiEnabled: boolean;
  setAiEnabled: (enabled: boolean) => void;
  activePersona: AiPersona;
  setActivePersona: (p: AiPersona) => void;
  reasoningDepth: ReasoningDepth;
  setReasoningDepth: (depth: ReasoningDepth) => void;
  readinessScore: number;
  sleepHours: number;
  setSleepHours: (h: number) => void;
  sorenessLevel: number;
  setSorenessLevel: (s: number) => void;
  stressLevel: number;
  setStressLevel: (s: number) => void;
  voiceCoachingEnabled: boolean;
  setVoiceCoachingEnabled: (enabled: boolean) => void;
  voicePitch: number;
  setVoicePitch: (p: number) => void;
  voiceRate: number;
  setVoiceRate: (r: number) => void;
  speakAiCue: (text: string) => void;
  isAiModalOpen: boolean;
  setIsAiModalOpen: (open: boolean) => void;
  dailyBriefing: string;
  suggestedAction: {
    title: string;
    description: string;
    route: string;
    badge: string;
  };
  generateAdaptiveWorkout: (params: {
    focus: string;
    durationMin: number;
    equipment: string[];
    intensity: string;
  }) => GeneratedRoutine;
  getPredictiveForecast: () => PredictiveProgressData;
  bodyMetrics: BodyMetricLog[];
  addBodyMetricLog: (log: Omit<BodyMetricLog, "date">) => void;
  workoutQueue: GeneratedRoutine[];
  addToWorkoutQueue: (routine: GeneratedRoutine) => void;
  clearWorkoutQueue: () => void;
  removeFromWorkoutQueue: (id: string) => void;
  runBiomechanicsAudit: (exerciseName: string) => {
    score: number;
    feedback: string;
    angles: { knee?: number; hip?: number; torso?: number; elbow?: number };
    cues: string[];
    riskLevel: "low" | "moderate" | "high";
  };
}

const AiIntelligenceContext = createContext<AiIntelligenceContextType | undefined>(undefined);

const STORAGE_KEY = "fitfusion_ai_intelligence_settings";
const METRICS_STORAGE_KEY = "fitfusion_ai_body_metrics";
const QUEUE_STORAGE_KEY = "fitfusion_ai_workout_queue";

export const AiIntelligenceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toast } = useToast();

  const [aiEnabled, setAiEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved).aiEnabled ?? true;
    } catch {}
    return true;
  });

  const [activePersona, setActivePersona] = useState<AiPersona>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved).activePersona ?? "olympic";
    } catch {}
    return "olympic";
  });

  const [reasoningDepth, setReasoningDepth] = useState<ReasoningDepth>("balanced");
  const [sleepHours, setSleepHours] = useState<number>(7.5);
  const [sorenessLevel, setSorenessLevel] = useState<number>(3); // 1-10
  const [stressLevel, setStressLevel] = useState<number>(3); // 1-10
  const [voiceCoachingEnabled, setVoiceCoachingEnabled] = useState<boolean>(true);
  const [voicePitch, setVoicePitch] = useState<number>(1.0);
  const [voiceRate, setVoiceRate] = useState<number>(1.05);
  const [isAiModalOpen, setIsAiModalOpen] = useState<boolean>(false);

  // Body metrics history
  const [bodyMetrics, setBodyMetrics] = useState<BodyMetricLog[]>(() => {
    try {
      const saved = localStorage.getItem(METRICS_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { date: "4 weeks ago", chestCm: 102, waistCm: 84, bicepsCm: 37.5, thighsCm: 59, bodyFatPercent: 16.8 },
      { date: "2 weeks ago", chestCm: 103, waistCm: 83, bicepsCm: 38.0, thighsCm: 59.5, bodyFatPercent: 16.2 },
      { date: "Today", chestCm: 104, waistCm: 82, bicepsCm: 38.5, thighsCm: 60.2, bodyFatPercent: 15.5 },
    ];
  });

  // Workout queue
  const [workoutQueue, setWorkoutQueue] = useState<GeneratedRoutine[]>(() => {
    try {
      const saved = localStorage.getItem(QUEUE_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  // Save settings
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          aiEnabled,
          activePersona,
          reasoningDepth,
          voiceCoachingEnabled,
          voicePitch,
          voiceRate,
        })
      );
    } catch {}
  }, [aiEnabled, activePersona, reasoningDepth, voiceCoachingEnabled, voicePitch, voiceRate]);

  // Save metrics
  useEffect(() => {
    try {
      localStorage.setItem(METRICS_STORAGE_KEY, JSON.stringify(bodyMetrics));
    } catch {}
  }, [bodyMetrics]);

  // Save queue
  useEffect(() => {
    try {
      localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(workoutQueue));
    } catch {}
  }, [workoutQueue]);

  // Calculate dynamic readiness score (0-100)
  const readinessScore = Math.max(
    30,
    Math.min(
      99,
      Math.round(
        (sleepHours / 9) * 45 +
          ((11 - sorenessLevel) / 10) * 30 +
          ((11 - stressLevel) / 10) * 25
      )
    )
  );

  // Dynamic daily briefing based on readiness score
  const dailyBriefing =
    readinessScore >= 80
      ? `Peak Neuro-Muscular Priming (${readinessScore}%): Your recovery is optimal. High-threshold motor unit recruitment is primed for progressive overload.`
      : readinessScore >= 60
      ? `Steady Adaptive Phase (${readinessScore}%): Moderate CNS readiness. Focus on strict tempo and sub-maximal compound volume.`
      : `Restoration Phase (${readinessScore}%): Systemic fatigue detected. AI recommends active mobility, hydration, and light aerobic flush.`;

  const suggestedAction =
    readinessScore >= 80
      ? {
          title: "Heavy Strength & Hypertrophy",
          description: "Target a new 5RM compound PR with 90-second rest intervals",
          route: "/workouts",
          badge: "PR Prime",
        }
      : readinessScore >= 60
      ? {
          title: "Hypertrophy & Core Stability",
          description: "Focus on mind-muscle contraction and time under tension",
          route: "/workouts",
          badge: "Hypertrophy",
        }
      : {
          title: "Active Mobility & Joint Decompression",
          description: "20-minute foam rolling, thoracic spine openers and myofascial flow",
          route: "/workouts",
          badge: "Recovery",
        };

  // Speech synthesis helper
  const speakAiCue = useCallback(
    (text: string) => {
      if (!voiceCoachingEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = voiceRate;
        utterance.pitch = voicePitch;
        
        // Find suitable voice if available
        const voices = window.speechSynthesis.getVoices();
        const englishVoice = voices.find((v) => v.lang.startsWith("en") && !v.name.includes("whisper"));
        if (englishVoice) utterance.voice = englishVoice;
        
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.warn("Speech synthesis error:", err);
      }
    },
    [voiceCoachingEnabled, voicePitch, voiceRate]
  );

  // Generate adaptive workout
  const generateAdaptiveWorkout = useCallback(
    (params: {
      focus: string;
      durationMin: number;
      equipment: string[];
      intensity: string;
    }): GeneratedRoutine => {
      const { focus, durationMin, equipment, intensity } = params;
      const id = `routine-${Date.now()}`;
      const hasDumbbells = equipment.includes("dumbbells") || equipment.includes("any");
      const hasBarbell = equipment.includes("barbell") || equipment.includes("any");

      let exercises: GeneratedRoutine["exercises"] = [];

      if (focus.toLowerCase().includes("chest") || focus.toLowerCase().includes("push")) {
        exercises = [
          {
            name: hasBarbell ? "Barbell Bench Press" : hasDumbbells ? "Incline Dumbbell Press" : "Deficit Push-ups",
            sets: intensity === "Beast" ? 5 : 4,
            reps: intensity === "Beast" ? "6-8 reps" : "10-12 reps",
            tempo: "3-1-1-0",
            restSec: 75,
            targetMuscle: "Pectoralis Major",
            coachingTip: "Retract scapulae and drive heels into the floor for kinetic chain power.",
          },
          {
            name: hasDumbbells ? "Dumbbell Flye into Hex Press" : "Diamond Push-ups",
            sets: 3,
            reps: "12-15 reps",
            tempo: "2-0-2-0",
            restSec: 60,
            targetMuscle: "Upper Chest & Triceps",
            coachingTip: "Maintain continuous isometric squeeze at the contraction peak.",
          },
          {
            name: "Overhead Tricep Extension",
            sets: 3,
            reps: "12-14 reps",
            tempo: "3-0-1-0",
            restSec: 45,
            targetMuscle: "Triceps Long Head",
            coachingTip: "Keep elbows locked close to your temples to isolate long head fibers.",
          },
          {
            name: "Hanging Knee Tuck / Plank Saw",
            sets: 3,
            reps: "15 reps / 45s",
            tempo: "Controlled",
            restSec: 45,
            targetMuscle: "Rectus Abdominis",
            coachingTip: "Tilt pelvis posteriorly to prevent lumbar hyperextension.",
          },
        ];
      } else if (focus.toLowerCase().includes("leg") || focus.toLowerCase().includes("lower")) {
        exercises = [
          {
            name: hasBarbell ? "Barbell Back Squat" : hasDumbbells ? "Goblet Squats" : "Tempo Air Squats",
            sets: 4,
            reps: "8-10 reps",
            tempo: "3-1-1-0",
            restSec: 90,
            targetMuscle: "Quadriceps & Glutes",
            coachingTip: "Keep knees tracking over second toe; hit parallel with neutral spine.",
          },
          {
            name: hasDumbbells ? "Romanian Dumbbell Deadlifts" : "Single-Leg Glute Bridges",
            sets: 3,
            reps: "10-12 reps",
            tempo: "3-0-1-0",
            restSec: 60,
            targetMuscle: "Hamstrings & Gluteal complex",
            coachingTip: "Hinge at hips like closing a car door with your glutes.",
          },
          {
            name: "Walking Lunges",
            sets: 3,
            reps: "12 each leg",
            tempo: "Continuous",
            restSec: 60,
            targetMuscle: "Quads, Adductors",
            coachingTip: "Drive out of the front heel, keep torso upright.",
          },
        ];
      } else {
        // Full body / default
        exercises = [
          {
            name: hasBarbell ? "Conventional Deadlift" : hasDumbbells ? "Renegade Row into Pushup" : "Explosive Burpees",
            sets: 4,
            reps: "8-10 reps",
            tempo: "2-1-1-0",
            restSec: 75,
            targetMuscle: "Posterior Chain",
            coachingTip: "Brace core at 100% intra-abdominal pressure before initiating pull.",
          },
          {
            name: hasDumbbells ? "Dumbbell Thruster (Squat to Press)" : "Bodyweight Pike Push-ups",
            sets: 3,
            reps: "12 reps",
            tempo: "Dynamic",
            restSec: 60,
            targetMuscle: "Deltoids & Quads",
            coachingTip: "Transfer leg drive smoothly through the thoracic spine into the overhead lockout.",
          },
          {
            name: "Bodyweight Pull-ups / Doorframe Rows",
            sets: 3,
            reps: "To technical failure",
            tempo: "2-0-1-1",
            restSec: 60,
            targetMuscle: "Latissimus Dorsi",
            coachingTip: "Pull elbows toward your back pockets.",
          },
        ];
      }

      return {
        id,
        title: `AI Adaptive ${focus} Synthesis`,
        focus,
        duration: durationMin,
        intensity,
        equipment,
        exercises,
        totalCaloriesEst: Math.round(durationMin * (intensity === "Beast" ? 11.5 : 8.5)),
        warmupDrill: "3 mins dynamic joint arm circles, cat-cow stretches, and hip world's greatest stretch.",
        cooldownDrill: "3 mins diaphragmatic box breathing (4-4-4-4) with child's pose decompression.",
      };
    },
    []
  );

  // Predictive Progress Simulation
  const getPredictiveForecast = useCallback((): PredictiveProgressData => {
    return {
      labels: ["Week -4", "Week -2", "Current", "Week +2", "Week +4", "Week +6", "Week +8"],
      benchPress: [82.5, 87.5, 90, 92.5, 95, 97.5, 100],
      squat: [115, 120, 125, 130, 135, 140, 145],
      deadlift: [140, 145, 150, 155, 162.5, 167.5, 175],
      projectedBench: [82.5, 87.5, 90, 93.8, 97.2, 101.0, 104.5],
      projectedSquat: [115, 120, 125, 132.0, 138.5, 145.0, 152.0],
      projectedDeadlift: [140, 145, 150, 158.0, 166.5, 174.0, 182.5],
      plateauRisk: 14, // 14% low plateau risk
      optimalDeloadWeek: 6,
    };
  }, []);

  const addBodyMetricLog = useCallback((log: Omit<BodyMetricLog, "date">) => {
    const todayStr = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" });
    setBodyMetrics((prev) => [...prev, { ...log, date: todayStr }]);
    toast({
      title: "📏 Body Metric Synced",
      description: `Saved: Chest ${log.chestCm}cm, Waist ${log.waistCm}cm, Bodyfat ${log.bodyFatPercent}%`,
    });
  }, [toast]);

  const addToWorkoutQueue = useCallback(
    (routine: GeneratedRoutine) => {
      setWorkoutQueue((prev) => [...prev, routine]);
      toast({
        title: "⚡ Added to Live Workout Queue",
        description: `"${routine.title}" (${routine.duration} mins) is ready.`,
      });
    },
    [toast]
  );

  const clearWorkoutQueue = useCallback(() => {
    setWorkoutQueue([]);
    toast({ title: "Queue Cleared", description: "Workout queue has been reset." });
  }, [toast]);

  const removeFromWorkoutQueue = useCallback((id: string) => {
    setWorkoutQueue((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Computer Vision & Pose Diagnostic Simulator
  const runBiomechanicsAudit = useCallback((exerciseName: string) => {
    const isSquat = exerciseName.toLowerCase().includes("squat");
    const isDeadlift = exerciseName.toLowerCase().includes("deadlift");
    const isBench = exerciseName.toLowerCase().includes("bench");

    if (isSquat) {
      return {
        score: 94,
        feedback: "Femur broke parallel cleanly at 92°. Spine held neutral lumbar curve. Zero knee valgus collapse detected.",
        angles: { knee: 92, hip: 84, torso: 32 },
        cues: [
          "Maintain tripod foot pressure (heel, big toe, pinky toe).",
          "Chest high during ascent to prevent hip shoot-back.",
          "Brace abdominal wall outwards before each descent.",
        ],
        riskLevel: "low" as const,
      };
    } else if (isDeadlift) {
      return {
        score: 89,
        feedback: "Bar path was vertical within 1.8cm variance. Lat engagement verified through scapular depression.",
        angles: { hip: 78, knee: 110, torso: 40 },
        cues: [
          "Take slack out of the barbell before leg drive initiation.",
          "Squeeze lats as if protecting armpits from tickling.",
          "Lock out by pushing glutes forward rather than hyperextending back.",
        ],
        riskLevel: "low" as const,
      };
    } else if (isBench) {
      return {
        score: 92,
        feedback: "Elbow flare kept at optimal 45° angle to reduce anterior shoulder shear stress. Stable arch maintained.",
        angles: { elbow: 88, torso: 15 },
        cues: [
          "Squeeze shoulder blades back and down into bench upholstery.",
          "Touch bar at sternum nipple line with controlled pause.",
          "Drive heels through floor for leg drive stabilization.",
        ],
        riskLevel: "low" as const,
      };
    } else {
      return {
        score: 91,
        feedback: "Symmetrical kinetic chain motion detected with steady eccentric tempo.",
        angles: { elbow: 90, knee: 90 },
        cues: [
          "Keep neck in neutral alignment with thoracic spine.",
          "Exhale on concentric effort; inhale on eccentric return.",
        ],
        riskLevel: "low" as const,
      };
    }
  }, []);

  return (
    <AiIntelligenceContext.Provider
      value={{
        aiEnabled,
        setAiEnabled,
        activePersona,
        setActivePersona,
        reasoningDepth,
        setReasoningDepth,
        readinessScore,
        sleepHours,
        setSleepHours,
        sorenessLevel,
        setSorenessLevel,
        stressLevel,
        setStressLevel,
        voiceCoachingEnabled,
        setVoiceCoachingEnabled,
        voicePitch,
        setVoicePitch,
        voiceRate,
        setVoiceRate,
        speakAiCue,
        isAiModalOpen,
        setIsAiModalOpen,
        dailyBriefing,
        suggestedAction,
        generateAdaptiveWorkout,
        getPredictiveForecast,
        bodyMetrics,
        addBodyMetricLog,
        workoutQueue,
        addToWorkoutQueue,
        clearWorkoutQueue,
        removeFromWorkoutQueue,
        runBiomechanicsAudit,
      }}
    >
      {children}
    </AiIntelligenceContext.Provider>
  );
};

export const useAiIntelligence = () => {
  const context = useContext(AiIntelligenceContext);
  if (!context) {
    throw new Error("useAiIntelligence must be used within an AiIntelligenceProvider");
  }
  return context;
};
