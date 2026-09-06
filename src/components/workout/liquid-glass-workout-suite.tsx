import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Zap,
  Activity,
  Flame,
  Clock,
  Dumbbell,
  Target,
  Play,
  RotateCcw,
  Volume2,
  CheckCircle2,
  Layers,
  ChevronRight,
  Plus,
  Trash2,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/components/ui/use-toast";
import { useAiIntelligence, GeneratedRoutine } from "@/contexts/ai-intelligence-context";

interface MuscleTarget {
  id: string;
  name: string;
  category: "push" | "pull" | "legs" | "core";
  intensity: number; // 0-100%
}

const MUSCLE_TARGETS: MuscleTarget[] = [
  { id: "chest", name: "Pectorals (Chest)", category: "push", intensity: 90 },
  { id: "back", name: "Lats & Upper Back", category: "pull", intensity: 85 },
  { id: "shoulders", name: "Deltoids", category: "push", intensity: 80 },
  { id: "quads", name: "Quadriceps", category: "legs", intensity: 95 },
  { id: "hamstrings", name: "Hamstrings & Glutes", category: "legs", intensity: 85 },
  { id: "arms", name: "Biceps & Triceps", category: "pull", intensity: 75 },
  { id: "core", name: "Core & Abdominals", category: "core", intensity: 70 },
];

export const LiquidGlassWorkoutSuite: React.FC<{
  onSelectMuscleFilter?: (target: string) => void;
  onLaunchWorkout?: (routine: GeneratedRoutine) => void;
}> = ({ onSelectMuscleFilter, onLaunchWorkout }) => {
  const { toast } = useToast();
  const {
    activePersona,
    readinessScore,
    generateAdaptiveWorkout,
    addToWorkoutQueue,
    workoutQueue,
    removeFromWorkoutQueue,
    clearWorkoutQueue,
    speakAiCue,
  } = useAiIntelligence();

  // Selected Muscle Target
  const [selectedMuscle, setSelectedMuscle] = useState<string>("all");

  // Generator State
  const [targetFocus, setTargetFocus] = useState<string>("Upper Body Push & Core");
  const [durationMin, setDurationMin] = useState<number>(30);
  const [intensityMode, setIntensityMode] = useState<string>("High");
  const [equipmentList, setEquipmentList] = useState<string[]>(["dumbbells", "bodyweight"]);
  const [currentGeneratedRoutine, setCurrentGeneratedRoutine] = useState<GeneratedRoutine | null>(null);

  // Tempo Metronome State
  const [metronomeActive, setMetronomeActive] = useState<boolean>(false);
  const [metronomePhase, setMetronomePhase] = useState<"Eccentric (Down)" | "Pause" | "Concentric (Drive)" | "Top Hold">("Eccentric (Down)");
  const [phaseCount, setPhaseCount] = useState<number>(3);

  // Metronome timer effect
  useEffect(() => {
    if (!metronomeActive) return;

    const phases = [
      { name: "Eccentric (Down)" as const, durationSec: 3 },
      { name: "Pause" as const, durationSec: 1 },
      { name: "Concentric (Drive)" as const, durationSec: 1 },
      { name: "Top Hold" as const, durationSec: 0 },
    ];

    let currentPhaseIndex = 0;
    let secRemaining = phases[0].durationSec;
    setMetronomePhase(phases[0].name);
    setPhaseCount(secRemaining);

    const interval = window.setInterval(() => {
      secRemaining -= 1;
      if (secRemaining <= 0) {
        currentPhaseIndex = (currentPhaseIndex + 1) % phases.length;
        secRemaining = phases[currentPhaseIndex].durationSec || 1;
        setMetronomePhase(phases[currentPhaseIndex].name);
      }
      setPhaseCount(secRemaining);
    }, 1000);

    return () => window.clearInterval(interval);
  }, [metronomeActive]);

  const handleToggleEquipment = (eq: string) => {
    setEquipmentList((prev) =>
      prev.includes(eq) ? prev.filter((item) => item !== eq) : [...prev, eq]
    );
  };

  const handleSynthesizeWorkout = () => {
    const routine = generateAdaptiveWorkout({
      focus: targetFocus,
      durationMin,
      equipment: equipmentList,
      intensity: intensityMode,
    });
    setCurrentGeneratedRoutine(routine);
    speakAiCue(`Adaptive ${routine.focus} synthesized. ${routine.exercises.length} compound exercises queued.`);
    toast({
      title: "✨ AI Routine Synthesized",
      description: `${routine.title} with estimated ${routine.totalCaloriesEst} kcal burn.`,
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. Muscle Target Matrix (Liquid Glass) */}
      <Card className="rounded-3xl border border-white/40 dark:border-white/10 bg-white/70 dark:bg-slate-900/70 backdrop-blur-2xl shadow-[0_12px_36px_rgba(0,0,0,0.08)] overflow-hidden">
        <div className="p-5 pb-3 flex items-center justify-between border-b border-white/20 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-violet-500/20">
              <Target className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Biomechanical Muscle Target Matrix
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Filter workouts by targeted muscle group or isolate kinetic chains
              </p>
            </div>
          </div>
          <Badge className="bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300 font-semibold text-[10px] border-none">
            CNS Ready: {readinessScore}%
          </Badge>
        </div>

        <CardContent className="p-4 pt-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                setSelectedMuscle("all");
                if (onSelectMuscleFilter) onSelectMuscleFilter("all");
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                selectedMuscle === "all"
                  ? "bg-violet-600 text-white border-violet-600 shadow-md shadow-violet-600/30"
                  : "bg-white/60 dark:bg-slate-800/60 border-white/20 text-slate-700 dark:text-slate-300"
              }`}
            >
              All Muscle Groups
            </motion.button>
            {MUSCLE_TARGETS.map((m) => {
              const isSelected = selectedMuscle === m.id;
              return (
                <motion.button
                  key={m.id}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    setSelectedMuscle(m.id);
                    if (onSelectMuscleFilter) onSelectMuscleFilter(m.name);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                    isSelected
                      ? "bg-gradient-to-r from-violet-600 to-pink-600 text-white border-transparent shadow-md shadow-violet-600/30"
                      : "bg-white/60 dark:bg-slate-800/60 border-white/20 text-slate-700 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-slate-800"
                  }`}
                >
                  <span>{m.name}</span>
                  <span className="text-[10px] opacity-75">({m.intensity}%)</span>
                </motion.button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* 2. AI Real-time Intensity Scaler & Instant Generator */}
      <Card className="rounded-3xl border border-white/40 dark:border-white/10 bg-white/70 dark:bg-slate-900/70 backdrop-blur-2xl shadow-[0_12px_36px_rgba(0,0,0,0.08)] overflow-hidden">
        <div className="p-5 pb-3 flex items-center justify-between border-b border-white/20 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-pink-500 to-rose-600 flex items-center justify-center text-white shadow-md shadow-pink-500/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                AI Workout Intensity Scaler & Synthesizer
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                On-the-fly program tailored to your available time and equipment
              </p>
            </div>
          </div>
          <Badge className="bg-pink-100 text-pink-800 dark:bg-pink-950 dark:text-pink-300 font-semibold text-[10px] border-none">
            Liquid Glass Engine
          </Badge>
        </div>

        <CardContent className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Focus selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Target Split
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  "Chest & Triceps",
                  "Back & Biceps",
                  "Legs & Posterior",
                  "Core & Metabolic HIIT",
                ].map((f) => (
                  <button
                    key={f}
                    onClick={() => setTargetFocus(f)}
                    className={`p-2 rounded-xl text-xs font-medium border text-left transition-all ${
                      targetFocus === f
                        ? "bg-violet-600 text-white border-violet-600 shadow-sm"
                        : "bg-white/60 dark:bg-slate-800/60 border-white/20 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Duration Slider */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs font-bold text-slate-800 dark:text-slate-200">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-pink-500" />
                  Target Duration
                </span>
                <span className="text-pink-600">{durationMin} mins</span>
              </div>
              <Slider
                value={[durationMin]}
                min={15}
                max={60}
                step={5}
                onValueChange={(val) => setDurationMin(val[0])}
                className="py-1"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                <span>15m (Micro)</span>
                <span>30m (Standard)</span>
                <span>60m (Heavy Overload)</span>
              </div>
            </div>
          </div>

          {/* Equipment Toggles */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Available Gear
            </label>
            <div className="flex flex-wrap gap-2">
              {[
                { id: "bodyweight", label: "Bodyweight Only" },
                { id: "dumbbells", label: "Dumbbells" },
                { id: "barbell", label: "Barbell & Rack" },
                { id: "bands", label: "Resistance Bands" },
              ].map((eq) => {
                const active = equipmentList.includes(eq.id);
                return (
                  <button
                    key={eq.id}
                    onClick={() => handleToggleEquipment(eq.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                      active
                        ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent shadow-sm"
                        : "bg-white/60 dark:bg-slate-800/60 border-white/20 text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {active ? "✓ " : "+ "}
                    {eq.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            <Button
              onClick={handleSynthesizeWorkout}
              className="flex-1 bg-gradient-to-r from-violet-600 via-pink-600 to-rose-600 hover:from-violet-700 hover:to-rose-700 text-white font-semibold rounded-2xl text-xs py-2.5 shadow-lg shadow-violet-500/20"
            >
              <Sparkles className="w-3.5 h-3.5 mr-1.5" />
              Synthesize Adaptive Routine
            </Button>

            {/* Interactive Tempo Beat Metronome Button */}
            <Button
              variant="outline"
              onClick={() => setMetronomeActive(!metronomeActive)}
              className="rounded-2xl border-white/30 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm text-xs font-semibold"
            >
              <Activity className="w-3.5 h-3.5 mr-1.5 text-violet-600" />
              {metronomeActive ? "Stop Tempo Pulse" : "Test Tempo Metronome"}
            </Button>
          </div>

          {/* Active Metronome Visualizer */}
          <AnimatePresence>
            {metronomeActive && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="p-4 rounded-2xl bg-gradient-to-r from-violet-500/10 via-pink-500/10 to-transparent border border-violet-500/20 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <motion.div
                      animate={{ scale: [1, 1.25, 1] }}
                      transition={{ repeat: Infinity, duration: 1 }}
                      className="w-8 h-8 rounded-full bg-violet-600 flex items-center justify-center text-white font-bold text-xs shadow-md shadow-violet-600/30"
                    >
                      {phaseCount}s
                    </motion.div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        Phase: {metronomePhase}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Tempo standard: 3s down, 1s pause, 1s drive up
                      </div>
                    </div>
                  </div>
                  <Badge className="bg-violet-600 text-white text-[10px]">Active Metronome</Badge>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Generated Routine Preview */}
          {currentGeneratedRoutine && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-2xl bg-violet-50/80 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800/50 space-y-3"
            >
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                    {currentGeneratedRoutine.title}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Est. {currentGeneratedRoutine.totalCaloriesEst} kcal · {currentGeneratedRoutine.duration} mins
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => addToWorkoutQueue(currentGeneratedRoutine)}
                  className="bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs"
                >
                  <Plus className="w-3 h-3 mr-1" />
                  Add to Queue
                </Button>
              </div>

              <div className="space-y-2 pt-1">
                {currentGeneratedRoutine.exercises.map((ex, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-violet-100 dark:border-violet-900/40 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {ex.name}
                      </span>
                      <span className="text-[10px] text-slate-500 ml-2">
                        ({ex.targetMuscle})
                      </span>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {ex.coachingTip}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-violet-600">
                        {ex.sets} × {ex.reps}
                      </div>
                      <div className="text-[10px] text-slate-400">Tempo: {ex.tempo}</div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </CardContent>
      </Card>

      {/* 3. Live Workout Queue Floating Deck */}
      {workoutQueue.length > 0 && (
        <Card className="rounded-3xl border border-white/40 dark:border-white/10 bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-transparent backdrop-blur-2xl p-4 shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-xl bg-emerald-600 flex items-center justify-center text-white">
                <Flame className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  Active Routine Queue ({workoutQueue.length})
                </span>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Total est: {workoutQueue.reduce((acc, curr) => acc + curr.totalCaloriesEst, 0)} kcal
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={clearWorkoutQueue}
                className="h-7 text-xs text-slate-400 hover:text-rose-500"
              >
                <Trash2 className="w-3 h-3 mr-1" />
                Clear
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  speakAiCue("Starting your queued routine. First exercise up now!");
                  if (onLaunchWorkout && workoutQueue[0]) onLaunchWorkout(workoutQueue[0]);
                }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs h-8"
              >
                <Play className="w-3 h-3 mr-1" />
                Start Queue
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};
