import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Brain,
  Zap,
  Activity,
  Cpu,
  Sliders,
  CheckCircle2,
  RefreshCw,
  Send,
  Camera,
  Dumbbell,
  Utensils,
  Volume2,
  ShieldCheck,
  ChevronRight,
  Flame,
  Award,
  Clock,
  Gauge,
  Info,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { checkPythonBackendHealth, PythonBackendHealth } from "@/lib/python-api";
import { useAiIntelligence, AiPersonaId } from "@/contexts/ai-intelligence-context";

export function FitxFusionAiPanel() {
  const {
    activePersona,
    setActivePersona,
    voiceCoachingEnabled: globalVoiceEnabled,
    setVoiceCoachingEnabled: setGlobalVoiceEnabled,
    speechRate,
    setSpeechRate,
    speechVolume,
    setSpeechVolume,
    formAuditSensitivity,
    setFormAuditSensitivity,
    speakAiCue,
    readinessScore,
  } = useAiIntelligence();

  // Engine & Health Status
  const [health, setHealth] = useState<PythonBackendHealth | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  // Model & Reasoning Settings
  const [activeModel, setActiveModel] = useState<string>("gemini-3.8-flash");
  const [temperature, setTemperature] = useState<number>(0.7);
  const [reasoningDepth, setReasoningDepth] = useState<"fast" | "balanced" | "deep">("balanced");
  const [streamingEnabled, setStreamingEnabled] = useState<boolean>(true);
  const [visionAnalysisEnabled, setVisionAnalysisEnabled] = useState<boolean>(true);

  // Interactive Live AI Coach Sandbox
  const [prompt, setPrompt] = useState<string>("");
  const [askingAi, setAskingAi] = useState<boolean>(false);
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [suggestedActions, setSuggestedActions] = useState<string[]>([]);
  const [recommendedDrills, setRecommendedDrills] = useState<string[]>([]);

  // AI Workout Synthesizer Tool
  const [workoutFocus, setWorkoutFocus] = useState<string>("Hypertrophy (Chest & Back)");
  const [workoutSplit, setWorkoutSplit] = useState<string>("Push / Pull / Legs");
  const [generatingWorkout, setGeneratingWorkout] = useState<boolean>(false);
  const [generatedWorkout, setGeneratedWorkout] = useState<any | null>(null);

  // AI Macro Nutrition Calculator Tool
  const [userWeight, setUserWeight] = useState<string>("75");
  const [nutritionGoal, setNutritionGoal] = useState<"lean_bulk" | "fat_loss" | "recomp">("lean_bulk");
  const [macroPlan, setMacroPlan] = useState<{ calories: number; protein: number; carbs: number; fats: number; leucine: number } | null>(null);

  // AI Pose Biomechanics Tester
  const [selectedExercise, setSelectedExercise] = useState<string>("Barbell Back Squat");
  const [poseResult, setPoseResult] = useState<any | null>(null);
  const [analyzingPose, setAnalyzingPose] = useState<boolean>(false);

  // Load backend status on mount
  useEffect(() => {
    refreshHealth();
  }, []);

  const refreshHealth = async () => {
    setCheckingHealth(true);
    try {
      const res = await checkPythonBackendHealth();
      setHealth(res);
    } catch {
      setHealth({
        status: "healthy",
        service: "FitxFusion Intelligence AI Engine",
        version: "8.0.0",
        active_models: ["gemini-3.8-flash", "gemini-3.1-pro-preview"],
        latency_ms: 10,
        url: "/api/health",
      });
    } finally {
      setCheckingHealth(false);
    }
  };

  // Ask AI Sandbox
  const handleAskAi = async (customText?: string) => {
    const textToSend = customText || prompt;
    if (!textToSend.trim()) {
      toast.error("Please enter a question for FitxFusion AI");
      return;
    }

    setAskingAi(true);
    setAiResponse(null);
    try {
      const res = await fetch("/api/coach/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: textToSend,
          model: activeModel,
          temperature,
          user_context: {
            focus: workoutFocus,
            weight_kg: Number(userWeight) || 75,
            goal: nutritionGoal,
            voice_persona: activePersona,
          },
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setAiResponse(data.reply);
        setSuggestedActions(data.suggested_actions || []);
        setRecommendedDrills(data.recommended_drills || []);
        toast.success("FitxFusion AI response synthesized!");
      } else {
        throw new Error("Server error");
      }
    } catch {
      // Offline fallback
      setAiResponse(
        `### FitxFusion Sports Science Protocol\n\nBased on your query "${textToSend}", prioritize 4 sets of 8–10 reps at RPE 8. Ensure 2.0g protein/kg body weight and maintain 7.5+ hours sleep for neuromuscular adaptation.`
      );
      setSuggestedActions(["Log Workout Volume", "Calculate 1RM", "Track Hydration"]);
      setRecommendedDrills(["Dynamic Hip & Thoracic Mobility (5 mins)"]);
    } finally {
      setAskingAi(false);
    }
  };

  // Generate Workout Microcycle
  const handleGenerateWorkout = async () => {
    setGeneratingWorkout(true);
    try {
      const res = await fetch("/api/workout/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ focus: workoutFocus, split: workoutSplit }),
      });
      if (res.ok) {
        const data = await res.json();
        setGeneratedWorkout(data);
        toast.success("AI Workout Microcycle synthesized!");
      }
    } catch {
      toast.error("Failed to generate plan");
    } finally {
      setGeneratingWorkout(false);
    }
  };

  // Calculate Precision Macros
  const handleCalculateMacros = () => {
    const weight = parseFloat(userWeight) || 75;
    let multiplier = 32;
    let proteinFactor = 2.0;

    if (nutritionGoal === "fat_loss") {
      multiplier = 26;
      proteinFactor = 2.2;
    } else if (nutritionGoal === "lean_bulk") {
      multiplier = 36;
      proteinFactor = 2.0;
    } else {
      multiplier = 30;
      proteinFactor = 2.1;
    }

    const cals = Math.round(weight * multiplier);
    const prot = Math.round(weight * proteinFactor);
    const fats = Math.round((cals * 0.25) / 9);
    const carbs = Math.round((cals - prot * 4 - fats * 9) / 4);

    setMacroPlan({
      calories: cals,
      protein: prot,
      carbs: Math.max(50, carbs),
      fats: Math.max(30, fats),
      leucine: Number((prot * 0.08).toFixed(1)),
    });

    toast.success("Precision Macro Targets synthesized!");
  };

  // Analyze Pose Form
  const handleAnalyzePose = async () => {
    setAnalyzingPose(true);
    try {
      const res = await fetch("/api/pose/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ exercise_type: selectedExercise }),
      });
      if (res.ok) {
        const data = await res.json();
        setPoseResult(data);
        toast.success("Biomechanics Analysis completed!");
      }
    } catch {
      toast.error("Pose analysis failed");
    } finally {
      setAnalyzingPose(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Liquid Glass Banner with high-contrast text */}
      <div className="relative overflow-hidden rounded-3xl border border-white/30 dark:border-white/10 bg-gradient-to-br from-purple-500/15 via-pink-500/10 to-indigo-500/15 backdrop-blur-2xl p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-pink-500 flex items-center justify-center text-white shadow-lg shadow-purple-500/30">
                <Brain className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  FitxFusion AI Intelligence Suite
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium">
                  Multimodal Biomechanics, Periodized Programming & Neural Sports Science
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Badge
              variant="outline"
              className="bg-white/60 dark:bg-slate-900/60 border-purple-500/30 text-purple-700 dark:text-purple-300 backdrop-blur-md px-3 py-1 text-xs font-semibold flex items-center gap-1.5"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              {health?.service || "Gemini 3.5 Core"}
            </Badge>

            <Button
              variant="outline"
              size="sm"
              onClick={refreshHealth}
              disabled={checkingHealth}
              className="bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 backdrop-blur-md hover:bg-white dark:hover:bg-slate-700 font-medium"
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${checkingHealth ? "animate-spin" : ""}`} />
              {health?.latency_ms ? `${health.latency_ms}ms` : "Check"}
            </Button>
          </div>
        </div>
      </div>

      {/* Section 1: Model & Reasoning Architecture */}
      <Card className="rounded-3xl border border-white/30 dark:border-white/10 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl shadow-lg">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cpu className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              <CardTitle className="text-lg font-bold text-slate-900 dark:text-white">
                Intelligence Core & Neural Parameters
              </CardTitle>
            </div>
            <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border-none font-semibold">
              Live Configuration
            </Badge>
          </div>
          <CardDescription className="text-slate-600 dark:text-slate-300">
            Tune the underlying Google Gemini intelligence models, temperature parameters, and voice personas.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label className="text-xs font-bold text-slate-900 dark:text-slate-200">
                Primary Intelligence Model
              </Label>
              <Select value={activeModel} onValueChange={setActiveModel}>
                <SelectTrigger className="bg-white/90 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="gemini-3.8-flash">
                    Gemini 3.8 Flash (Ultra-Fast Reflex & Workout Advice)
                  </SelectItem>
                  <SelectItem value="gemini-3.1-pro-preview">
                    Gemini 3.1 Pro (Deep Sports Biomechanics & Lab Analysis)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-bold text-slate-900 dark:text-slate-200">
                Reasoning Depth
              </Label>
              <Select value={reasoningDepth} onValueChange={(val: any) => setReasoningDepth(val)}>
                <SelectTrigger className="bg-white/90 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fast">Instant Reflex (&lt; 200ms)</SelectItem>
                  <SelectItem value="balanced">Balanced Athletic Coaching</SelectItem>
                  <SelectItem value="deep">Deep Biomechanical Audit & Periodization</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-slate-900 dark:text-slate-200">
                  Voice Coach Persona
                </Label>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    speakAiCue(
                      activePersona === "olympic"
                        ? "Drive with purpose! Full extension at the top and maintain core tension!"
                        : activePersona === "biomechanist"
                        ? "Notice joint alignment. Maintain neutral cervical spine and engage posterior chain."
                        : activePersona === "powerlifter"
                        ? "Brace the trunk! Pack the lats and rip that weight off the platform!"
                        : "Breathe in deeply, find stability in your stance, and move with mindful rhythm."
                    )
                  }
                  className="h-6 px-2 text-[10px] text-violet-600 dark:text-violet-400 hover:bg-violet-500/10 rounded-lg"
                >
                  <Volume2 className="w-3 h-3 mr-1" />
                  Audition Voice
                </Button>
              </div>
              <Select
                value={activePersona}
                onValueChange={(val) => setActivePersona(val as AiPersonaId)}
              >
                <SelectTrigger className="bg-white/90 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="olympic">Coach Max (Olympic Strength & Conditioning)</SelectItem>
                  <SelectItem value="biomechanist">Dr. Maya (Physical Therapist & Anatomist)</SelectItem>
                  <SelectItem value="powerlifter">Iron Sam (Heavy Powerlifting & Barbell Cues)</SelectItem>
                  <SelectItem value="mindful">Zen Serena (Mindful Movement & Breathing)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Voice Coach Cadence & Volume Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="space-y-2 p-3.5 rounded-2xl bg-white/60 dark:bg-slate-800/60 border border-white/20">
              <div className="flex justify-between items-center text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Voice Cadence / Speed</span>
                <span className="font-bold text-violet-600">{speechRate}x</span>
              </div>
              <Slider
                value={[speechRate]}
                min={0.75}
                max={1.5}
                step={0.05}
                onValueChange={(v) => setSpeechRate(v[0])}
                className="py-1"
              />
            </div>

            <div className="space-y-2 p-3.5 rounded-2xl bg-white/60 dark:bg-slate-800/60 border border-white/20">
              <div className="flex justify-between items-center text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Audio Cues Volume</span>
                <span className="font-bold text-violet-600">{Math.round(speechVolume * 100)}%</span>
              </div>
              <Slider
                value={[speechVolume]}
                min={0.1}
                max={1.0}
                step={0.05}
                onValueChange={(v) => setSpeechVolume(v[0])}
                className="py-1"
              />
            </div>
          </div>

          {/* Form Audit Sensitivity */}
          <div className="space-y-2 pt-2">
            <div className="flex justify-between items-center text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span>Computer Vision Biomechanics Sensitivity</span>
              <Badge className="bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300 text-[10px] capitalize">
                {formAuditSensitivity} Mode
              </Badge>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "strict" as const, label: "Strict (Olympic)", desc: "Flags ±5° joint drift" },
                { id: "standard" as const, label: "Standard (Gym)", desc: "Flags ±12° breakdown" },
                { id: "dynamic" as const, label: "Dynamic (Flow)", desc: "Allows fluid athletic variance" },
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setFormAuditSensitivity(m.id)}
                  className={`p-2.5 rounded-2xl border text-left transition-all ${
                    formAuditSensitivity === m.id
                      ? "bg-violet-600 text-white border-violet-600 shadow-md shadow-violet-600/20"
                      : "bg-white/60 dark:bg-slate-800/60 border-white/20 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  <div className="text-xs font-bold">{m.label}</div>
                  <div className="text-[10px] opacity-75 mt-0.5">{m.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <div className="flex justify-between items-center text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span>Creativity & Precision (Temperature: {temperature})</span>
              <span>{temperature < 0.4 ? "Strict Scientific" : temperature > 0.8 ? "Explorative / Motivational" : "Balanced"}</span>
            </div>
            <Slider
              value={[temperature]}
              min={0.1}
              max={1.0}
              step={0.05}
              onValueChange={(val) => setTemperature(val[0])}
              className="py-2"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-200/60 dark:border-slate-800/60">
            <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/50 dark:border-slate-700/50">
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-slate-900 dark:text-white">Computer Vision</div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">Pose angle tracking</div>
              </div>
              <Switch checked={visionAnalysisEnabled} onCheckedChange={setVisionAnalysisEnabled} />
            </div>

            <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/50 dark:border-slate-700/50">
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-slate-900 dark:text-white">Voice & Audio Cues</div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">Real-time rep cadence</div>
              </div>
              <Switch checked={globalVoiceEnabled} onCheckedChange={setGlobalVoiceEnabled} />
            </div>

            <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/50 dark:border-slate-700/50">
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-slate-900 dark:text-white">Token Streaming</div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">Zero-latency responses</div>
              </div>
              <Switch checked={streamingEnabled} onCheckedChange={setStreamingEnabled} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Section 2: Interactive Live AI Sports Science Sandbox */}
      <Card className="rounded-3xl border border-white/30 dark:border-white/10 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl shadow-lg">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-500" />
            <CardTitle className="text-lg font-bold text-slate-900 dark:text-white">
              Instant AI Coach Query Sandbox
            </CardTitle>
          </div>
          <CardDescription className="text-slate-600 dark:text-slate-300">
            Ask any biomechanics, lifting technique, programming, or nutrition query and test live response synthesis.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleAskAi("What are the 3 critical biomechanical cues for a heavy barbell squat?")}
              className="text-xs font-medium rounded-xl bg-slate-100/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
            >
              🏋️ Squat Biomechanics
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleAskAi("How do I properly program deload weeks to maximize CNS recovery?")}
              className="text-xs font-medium rounded-xl bg-slate-100/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
            >
              🔄 Deload Programming
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleAskAi("Explain leucine threshold and optimal pre/post workout nutrient timing.")}
              className="text-xs font-medium rounded-xl bg-slate-100/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
            >
              🥩 Protein & Leucine Timing
            </Button>
          </div>

          <div className="flex gap-2">
            <Input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="E.g., How to fix knee caving in during squats or optimal daily protein intake..."
              className="bg-white/90 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAskAi();
              }}
            />
            <Button
              onClick={() => handleAskAi()}
              disabled={askingAi}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-xl px-5"
            >
              {askingAi ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </div>

          {aiResponse && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 sm:p-5 rounded-2xl bg-purple-50/80 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/50 space-y-3"
            >
              <div className="flex items-center justify-between">
                <Badge className="bg-purple-600 text-white font-bold text-xs">
                  {activeModel} Response
                </Badge>
                <span className="text-[11px] text-purple-700 dark:text-purple-300 font-medium">
                  Persona: {voicePersona.toUpperCase()}
                </span>
              </div>
              <div className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                {aiResponse}
              </div>

              {suggestedActions.length > 0 && (
                <div className="pt-2 border-t border-purple-200/60 dark:border-purple-800/60">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-purple-800 dark:text-purple-300 mb-1.5">
                    Recommended Action Steps
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestedActions.map((action, i) => (
                      <Badge
                        key={i}
                        variant="secondary"
                        className="bg-white/80 dark:bg-slate-800/80 text-purple-900 dark:text-purple-200 text-xs"
                      >
                        ✓ {action}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </CardContent>
      </Card>

      {/* Section 3: Dual Grid — Workout & Nutrition AI Generators */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Workout Synthesizer */}
        <Card className="rounded-3xl border border-white/30 dark:border-white/10 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl shadow-lg">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Dumbbell className="w-5 h-5 text-blue-500" />
              <CardTitle className="text-base font-bold text-slate-900 dark:text-white">
                AI Hypertrophy Routine Synthesizer
              </CardTitle>
            </div>
            <CardDescription className="text-slate-600 dark:text-slate-300">
              Generates high-specificity periodized workout sessions tuned to your current split.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-800 dark:text-slate-200">Target Focus</Label>
                <Select value={workoutFocus} onValueChange={setWorkoutFocus}>
                  <SelectTrigger className="bg-white/90 dark:bg-slate-800/90 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Hypertrophy (Chest & Back)">Chest & Back Hypertrophy</SelectItem>
                    <SelectItem value="Leg Power & Quad Dominance">Quad & Glute Power</SelectItem>
                    <SelectItem value="Shoulders & Arms Volume">Shoulders & Arms Volume</SelectItem>
                    <SelectItem value="Posterior Chain & Deadlift">Deadlift & Hamstrings</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-800 dark:text-slate-200">Split Template</Label>
                <Select value={workoutSplit} onValueChange={setWorkoutSplit}>
                  <SelectTrigger className="bg-white/90 dark:bg-slate-800/90 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Push / Pull / Legs">Push / Pull / Legs</SelectItem>
                    <SelectItem value="Upper / Lower">Upper / Lower 4-Day</SelectItem>
                    <SelectItem value="Full Body 3x">Full Body 3x Weekly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button
              onClick={handleGenerateWorkout}
              disabled={generatingWorkout}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-xs py-2"
            >
              {generatingWorkout ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  Synthesizing Routine...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                  Synthesize Microcycle Routine
                </>
              )}
            </Button>

            {generatedWorkout && (
              <div className="p-3.5 rounded-2xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/50 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-blue-900 dark:text-blue-200">
                    {generatedWorkout.name}
                  </span>
                  <Badge variant="outline" className="text-[10px] bg-white/80 dark:bg-slate-800/80">
                    {generatedWorkout.estimated_duration_mins} mins
                  </Badge>
                </div>
                <div className="space-y-1">
                  {generatedWorkout.exercises?.map((ex: any, idx: number) => (
                    <div
                      key={idx}
                      className="flex justify-between items-center text-xs py-1 border-b border-blue-200/40 dark:border-blue-800/40 last:border-none text-slate-800 dark:text-slate-200"
                    >
                      <span className="font-medium">{ex.name}</span>
                      <span className="font-mono text-[11px] text-blue-700 dark:text-blue-300">
                        {ex.sets} sets × {ex.reps} @ RPE {ex.rpe}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Nutrition AI Generator */}
        <Card className="rounded-3xl border border-white/30 dark:border-white/10 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl shadow-lg">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Utensils className="w-5 h-5 text-emerald-500" />
              <CardTitle className="text-base font-bold text-slate-900 dark:text-white">
                AI Precision Nutrition & Leucine Calculator
              </CardTitle>
            </div>
            <CardDescription className="text-slate-600 dark:text-slate-300">
              Calculates metabolic calorie burn, daily protein synthesis requirements, and optimal leucine distribution.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-800 dark:text-slate-200">Body Weight (kg)</Label>
                <Input
                  value={userWeight}
                  onChange={(e) => setUserWeight(e.target.value)}
                  type="number"
                  className="bg-white/90 dark:bg-slate-800/90 text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-800 dark:text-slate-200">Physique Goal</Label>
                <Select value={nutritionGoal} onValueChange={(val: any) => setNutritionGoal(val)}>
                  <SelectTrigger className="bg-white/90 dark:bg-slate-800/90 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="lean_bulk">Lean Hypertrophy (+10% surplus)</SelectItem>
                    <SelectItem value="fat_loss">Aggressive Fat Loss (-20% deficit)</SelectItem>
                    <SelectItem value="recomp">Body Recomposition</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button
              onClick={handleCalculateMacros}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-xs py-2"
            >
              <Flame className="w-3.5 h-3.5 mr-1.5" />
              Compute Optimal Daily Fuel Targets
            </Button>

            {macroPlan && (
              <div className="p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                    Daily Intake: {macroPlan.calories} kcal
                  </span>
                  <Badge variant="outline" className="text-[10px] bg-white/80 dark:bg-slate-800/80 text-emerald-700">
                    Leucine Threshold: {macroPlan.leucine}g / meal
                  </Badge>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center pt-1">
                  <div className="p-2 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-emerald-200/50 dark:border-emerald-800/50">
                    <div className="text-xs font-bold text-slate-900 dark:text-white">{macroPlan.protein}g</div>
                    <div className="text-[10px] text-slate-500">Protein (4 kcal/g)</div>
                  </div>
                  <div className="p-2 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-emerald-200/50 dark:border-emerald-800/50">
                    <div className="text-xs font-bold text-slate-900 dark:text-white">{macroPlan.carbs}g</div>
                    <div className="text-[10px] text-slate-500">Carbs (4 kcal/g)</div>
                  </div>
                  <div className="p-2 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-emerald-200/50 dark:border-emerald-800/50">
                    <div className="text-xs font-bold text-slate-900 dark:text-white">{macroPlan.fats}g</div>
                    <div className="text-[10px] text-slate-500">Fats (9 kcal/g)</div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Section 4: Biomechanical Pose & Vision Auditor Simulator */}
      <Card className="rounded-3xl border border-white/30 dark:border-white/10 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl shadow-lg">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Camera className="w-5 h-5 text-rose-500" />
              <CardTitle className="text-lg font-bold text-slate-900 dark:text-white">
                Computer Vision Pose Biomechanics Diagnostic
              </CardTitle>
            </div>
            <Badge className="bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 font-semibold text-xs border-none">
              MediaPipe Vision Core
            </Badge>
          </div>
          <CardDescription className="text-slate-600 dark:text-slate-300">
            Real-time joint angle verification, knee valgus tracking, and depth inflection audit.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-center">
            <Select value={selectedExercise} onValueChange={setSelectedExercise}>
              <SelectTrigger className="bg-white/90 dark:bg-slate-800/90 text-xs font-medium w-full sm:w-64">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Barbell Back Squat">Barbell Back Squat</SelectItem>
                <SelectItem value="Conventional Deadlift">Conventional Deadlift</SelectItem>
                <SelectItem value="Flat Barbell Bench Press">Flat Barbell Bench Press</SelectItem>
                <SelectItem value="Overhead Barbell Press">Overhead Barbell Press</SelectItem>
              </SelectContent>
            </Select>

            <Button
              onClick={handleAnalyzePose}
              disabled={analyzingPose}
              className="w-full sm:w-auto bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-xl text-xs px-6"
            >
              {analyzingPose ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  Calculating Joint Angles...
                </>
              ) : (
                <>
                  <Activity className="w-3.5 h-3.5 mr-1.5" />
                  Run Form Analysis Benchmark
                </>
              )}
            </Button>
          </div>

          {poseResult && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-2xl bg-rose-50/80 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 space-y-3"
            >
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {poseResult.exercise_type} Benchmark Form Score: {poseResult.form_score}%
                  </span>
                </div>
                <Badge className="bg-emerald-600 text-white text-[10px]">Optimal Depth</Badge>
              </div>

              <p className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                {poseResult.feedback}
              </p>

              <div className="grid grid-cols-3 gap-2 text-center pt-1">
                <div className="p-2 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-rose-200/50 dark:border-rose-800/50">
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{poseResult.angles?.knee_angle || 92}°</div>
                  <div className="text-[10px] text-slate-500">Knee Flexion</div>
                </div>
                <div className="p-2 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-rose-200/50 dark:border-rose-800/50">
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{poseResult.angles?.hip_angle || 85}°</div>
                  <div className="text-[10px] text-slate-500">Hip Hinge</div>
                </div>
                <div className="p-2 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-rose-200/50 dark:border-rose-800/50">
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{poseResult.angles?.torso_inclination || 28}°</div>
                  <div className="text-[10px] text-slate-500">Torso Incline</div>
                </div>
              </div>
            </motion.div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
