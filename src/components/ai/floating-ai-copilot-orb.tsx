import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Sparkles,
  Brain,
  Zap,
  Activity,
  ChevronRight,
  X,
  Volume2,
  Play,
  RotateCcw,
  Flame,
  Shield,
  Send,
  Dumbbell,
  Target,
  Clock,
  Layers,
  Bot,
  MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { useAiIntelligence } from "@/contexts/ai-intelligence-context";
import { FitFusionAiCopilot } from "@/components/ai/fitfusion-ai-copilot";

export const FloatingAiCopilotOrb: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    aiEnabled,
    activePersona,
    readinessScore,
    dailyBriefing,
    suggestedAction,
    speakAiCue,
    runBiomechanicsAudit,
    isAiModalOpen,
    setIsAiModalOpen,
    generateAdaptiveWorkout,
    addToWorkoutQueue,
  } = useAiIntelligence();

  const [expanded, setExpanded] = useState<boolean>(false);
  const [activeSubTab, setActiveSubTab] = useState<"chat" | "briefing" | "quickgen" | "form" | "voice">("chat");
  const [testExercise, setTestExercise] = useState<string>("Squat");
  const [auditResult, setAuditResult] = useState<any | null>(null);
  const [voiceText, setVoiceText] = useState<string>("Push through the floor, drive your elbows under the bar, and lock out!");
  const [genFocus, setGenFocus] = useState<string>("Push & Shoulders");
  const [genDuration, setGenDuration] = useState<number>(25);

  if (!aiEnabled || location.pathname === "/chat") return null;

  // Derive page contextual intelligence
  const getPageContext = () => {
    switch (location.pathname) {
      case "/workouts":
        return {
          title: "Workouts Neural Engine",
          hint: "Overload tracking active: auto-tempo & set adjustment ready.",
          badge: "Biomechanics Core",
        };
      case "/progress":
        return {
          title: "Predictive Recovery Hub",
          hint: "Plateau risk is minimal (14%). Hypertrophy phase is progressing.",
          badge: "Predictive AI",
        };
      case "/settings":
        return {
          title: "FitFusion AI Core Engine",
          hint: "Gemini 3.8 Flash online. Voice coaching & real-time pose active.",
          badge: "Settings Active",
        };
      case "/nutrition":
        return {
          title: "Metabolic Partitioning",
          hint: "Leucine timing: 3.5g per meal optimal for current volume.",
          badge: "Nutrient Partition",
        };
      default:
        return {
          title: "FitFusion AI Copilot",
          hint: dailyBriefing,
          badge: `${readinessScore}% Readiness`,
        };
    }
  };

  const pageContext = getPageContext();

  const handleRunFormCheck = () => {
    const res = runBiomechanicsAudit(testExercise);
    setAuditResult(res);
    speakAiCue(`Form audit complete for ${testExercise}. Form score is ${res.score} percent.`);
  };

  const handleQuickRoutineGen = () => {
    const routine = generateAdaptiveWorkout({
      focus: genFocus,
      durationMin: genDuration,
      equipment: ["dumbbells", "bodyweight"],
      intensity: "High",
    });
    addToWorkoutQueue(routine);
    speakAiCue(`Generated custom ${genFocus} routine for ${genDuration} minutes.`);
    setExpanded(false);
    navigate("/workouts");
  };

  return (
    <>
      {/* Liquid Glass Circular Floating Action Button (Round FAB) - Bottom Right */}
      <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] right-4 sm:bottom-6 sm:right-6 z-40">
        <motion.button
          id="fitfusion-ai-round-fab"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => setExpanded(true)}
          className="group relative flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 rounded-full backdrop-blur-2xl bg-gradient-to-tr from-violet-600/95 via-indigo-600/95 to-pink-500/95 border border-white/40 dark:border-white/20 shadow-[0_12px_40px_rgba(139,92,246,0.45)] hover:shadow-violet-500/60 transition-all duration-300"
          aria-label="Open FitFusion AI Copilot"
        >
          {/* Ambient breathing liquid light halo */}
          <motion.div
            aria-hidden
            className="absolute -inset-3 rounded-full blur-xl pointer-events-none opacity-70"
            style={{
              background:
                "conic-gradient(from 0deg, #8b5cf6, #ec4899, #06b6d4, #8b5cf6)",
            }}
            animate={{ rotate: 360 }}
            transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
          />

          {/* Specular highlight sheen */}
          <span className="absolute inset-0 rounded-full bg-gradient-to-b from-white/40 via-transparent to-transparent pointer-events-none" />
          <span className="absolute inset-x-2.5 top-1.5 h-2 rounded-full bg-white/50 blur-[2px] pointer-events-none" />

          {/* Icon */}
          <div className="relative z-10 flex items-center justify-center text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.3)]">
            <Bot className="w-7 h-7 sm:w-8 sm:h-8" />
          </div>

          {/* Expanding pulse ring */}
          <motion.span
            aria-hidden
            className="absolute inset-0 rounded-full border border-white/60 pointer-events-none"
            animate={{ scale: [1, 1.45], opacity: [0.65, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut" }}
          />

          {/* Sparkles indicator / real-time online badge */}
          <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-gradient-to-br from-amber-300 to-pink-500 shadow-md flex items-center justify-center border-2 border-white dark:border-slate-900">
            <Sparkles className="w-2.5 h-2.5 text-white" />
          </span>
        </motion.button>
      </div>

      {/* Interactive Liquid Glass Copilot Drawer / Modal */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-md flex flex-col justify-center items-center p-2 sm:p-4 overflow-y-auto"
            onClick={() => setExpanded(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 20, opacity: 0 }}
              transition={{ type: "spring", damping: 28, stiffness: 360 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl sm:max-w-3xl h-[min(680px,calc(100dvh-24px))] flex flex-col rounded-3xl backdrop-blur-3xl bg-slate-900/95 dark:bg-slate-950/95 border border-white/25 dark:border-white/15 shadow-[0_25px_70px_-15px_rgba(0,0,0,0.6)] overflow-hidden flex-shrink-0"
            >
              {/* Top ambient liquid light orb */}
              <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-gradient-to-br from-violet-500/20 to-pink-500/20 blur-3xl animate-pulse" />
              <div className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-gradient-to-tl from-emerald-500/15 to-cyan-500/15 blur-3xl" />
              {/* Specular edge sheen */}
              <div className="pointer-events-none absolute inset-x-6 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/50 to-transparent z-30" />

              {/* Mobile Drag Indicator */}
              <div className="w-12 h-1.5 rounded-full bg-white/30 mx-auto mt-2 sm:hidden flex-shrink-0" />

              {/* Header */}
              <div className="relative flex-shrink-0 px-3.5 py-3 sm:px-5 sm:py-3.5 border-b border-white/15 flex items-center justify-between bg-white/10 dark:bg-slate-900/60 backdrop-blur-xl z-20">
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-tr from-violet-600 via-indigo-600 to-pink-500 flex items-center justify-center text-white shadow-lg shadow-violet-500/30 flex-shrink-0">
                    <Brain className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <h3 className="text-sm sm:text-base font-bold text-white">
                        FitFusion AI Copilot
                      </h3>
                      <Badge className="bg-gradient-to-r from-violet-500/25 to-pink-500/25 text-violet-300 border border-violet-400/30 text-[9.5px] sm:text-[10px] font-semibold">
                        Gemini 3.8 Flash
                      </Badge>
                    </div>
                    <p className="text-[11px] sm:text-xs text-slate-300 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Transparent Liquid Glass Core · Ready
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setExpanded(false)}
                    className="rounded-xl w-8 h-8 p-0 text-slate-300 hover:text-white hover:bg-white/10"
                    aria-label="Close Copilot"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Sub-tab selection */}
              <div className="flex-shrink-0 px-3 sm:px-5 pt-2 pb-2 border-b border-white/10 flex gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar bg-slate-950/30">
                <button
                  onClick={() => setActiveSubTab("chat")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                    activeSubTab === "chat"
                      ? "bg-violet-600 text-white shadow-md shadow-violet-600/30"
                      : "text-slate-300 hover:text-white hover:bg-white/10"
                  }`}
                >
                  <MessageSquare className="w-3 h-3 inline" />
                  AI Copilot Chat
                </button>
                <button
                  onClick={() => setActiveSubTab("briefing")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                    activeSubTab === "briefing"
                      ? "bg-violet-600 text-white shadow-md shadow-violet-600/30"
                      : "text-slate-300 hover:text-white hover:bg-white/10"
                  }`}
                >
                  <Zap className="w-3 h-3 inline" />
                  Daily Briefing
                </button>
                <button
                  onClick={() => setActiveSubTab("quickgen")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                    activeSubTab === "quickgen"
                      ? "bg-violet-600 text-white shadow-md shadow-violet-600/30"
                      : "text-slate-300 hover:text-white hover:bg-white/10"
                  }`}
                >
                  <Dumbbell className="w-3 h-3 inline" />
                  Adaptive Routine
                </button>
                <button
                  onClick={() => setActiveSubTab("form")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                    activeSubTab === "form"
                      ? "bg-violet-600 text-white shadow-md shadow-violet-600/30"
                      : "text-slate-300 hover:text-white hover:bg-white/10"
                  }`}
                >
                  <Activity className="w-3 h-3 inline" />
                  Biomechanics
                </button>
                <button
                  onClick={() => setActiveSubTab("voice")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                    activeSubTab === "voice"
                      ? "bg-violet-600 text-white shadow-md shadow-violet-600/30"
                      : "text-slate-300 hover:text-white hover:bg-white/10"
                  }`}
                >
                  <Volume2 className="w-3 h-3 inline" />
                  Voice Cues
                </button>
              </div>

              {/* Body Content */}
              {activeSubTab === "chat" ? (
                <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-slate-950/40">
                  <FitFusionAiCopilot
                    mode="embedded"
                    hideHeader={true}
                    containerClassName="h-full min-h-0 border-0 shadow-none rounded-none bg-transparent"
                  />
                </div>
              ) : (
                <div className="p-4 sm:p-5 flex-1 min-h-0 overflow-y-auto space-y-4">
                {activeSubTab === "briefing" && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl bg-gradient-to-br from-violet-500/10 via-pink-500/5 to-transparent border border-violet-500/20 backdrop-blur-md space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-violet-800 dark:text-violet-300 flex items-center gap-1.5">
                          <Activity className="w-3.5 h-3.5" />
                          CNS Readiness Index
                        </span>
                        <Badge className="bg-emerald-600 text-white text-[10px]">
                          {readinessScore}% Prime
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                        {dailyBriefing}
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-white/70 dark:bg-slate-800/60 border border-white/20 dark:border-white/10 space-y-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <Target className="w-3.5 h-3.5 text-pink-500" />
                        AI Recommended Focus For Today
                      </span>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {suggestedAction.description}
                      </p>
                      <Button
                        size="sm"
                        onClick={() => {
                          setExpanded(false);
                          navigate(suggestedAction.route);
                        }}
                        className="w-full mt-2 bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-700 hover:to-pink-700 text-white rounded-xl text-xs"
                      >
                        Launch Suggested Focus ({suggestedAction.badge})
                        <ChevronRight className="w-3.5 h-3.5 ml-1" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 rounded-2xl bg-white/60 dark:bg-slate-800/50 border border-white/20">
                        <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Active AI Persona</div>
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-0.5 capitalize">{activePersona}</div>
                      </div>
                      <div className="p-3 rounded-2xl bg-white/60 dark:bg-slate-800/50 border border-white/20">
                        <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Current Latency</div>
                        <div className="text-xs font-bold text-emerald-600 mt-0.5">12ms · Real-time</div>
                      </div>
                    </div>
                  </div>
                )}

                {activeSubTab === "quickgen" && (
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        Target Muscle Group
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {["Push & Chest", "Pull & Back", "Legs & Posterior", "Full Body Core"].map((f) => (
                          <button
                            key={f}
                            onClick={() => setGenFocus(f)}
                            className={`p-2.5 rounded-xl text-xs font-medium border text-left transition-all ${
                              genFocus === f
                                ? "bg-violet-600 text-white border-violet-600 shadow-md shadow-violet-600/25"
                                : "bg-white/60 dark:bg-slate-800/60 border-white/20 text-slate-700 dark:text-slate-300"
                            }`}
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
                        <span>Duration</span>
                        <span className="text-violet-600">{genDuration} minutes</span>
                      </div>
                      <Slider
                        value={[genDuration]}
                        min={10}
                        max={60}
                        step={5}
                        onValueChange={(val) => setGenDuration(val[0])}
                      />
                    </div>

                    <Button
                      onClick={handleQuickRoutineGen}
                      className="w-full bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-700 hover:to-pink-700 text-white rounded-xl text-xs font-semibold py-2.5"
                    >
                      <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                      Synthesize & Queue Routine
                    </Button>
                  </div>
                )}

                {activeSubTab === "form" && (
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      {["Squat", "Deadlift", "Bench Press"].map((ex) => (
                        <button
                          key={ex}
                          onClick={() => setTestExercise(ex)}
                          className={`flex-1 py-2 rounded-xl text-xs font-medium border transition-all ${
                            testExercise === ex
                              ? "bg-pink-600 text-white border-pink-600 shadow-md shadow-pink-600/25"
                              : "bg-white/60 dark:bg-slate-800/60 border-white/20 text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          {ex}
                        </button>
                      ))}
                    </div>

                    <Button
                      onClick={handleRunFormCheck}
                      className="w-full bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-semibold"
                    >
                      <Activity className="w-3.5 h-3.5 mr-1.5" />
                      Run Biomechanical Analysis on {testExercise}
                    </Button>

                    {auditResult && (
                      <div className="p-4 rounded-2xl bg-pink-50/80 dark:bg-pink-950/40 border border-pink-200 dark:border-pink-800/50 space-y-2.5">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            Form Efficiency: {auditResult.score}%
                          </span>
                          <Badge className="bg-emerald-600 text-white text-[10px]">
                            {auditResult.riskLevel === "low" ? "Safe Kinetic Chain" : "Check Cues"}
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-700 dark:text-slate-300">
                          {auditResult.feedback}
                        </p>
                        <div className="space-y-1 pt-1 border-t border-pink-200/50 dark:border-pink-800/50">
                          {auditResult.cues.map((cue: string, idx: number) => (
                            <div key={idx} className="text-[11px] text-slate-600 dark:text-slate-400 flex items-start gap-1.5">
                              <span className="text-pink-500 font-bold">•</span>
                              <span>{cue}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeSubTab === "voice" && (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                      Test real-time dynamic vocal coaching cues using your configured voice pitch and rate.
                    </p>

                    <div className="space-y-2">
                      <textarea
                        value={voiceText}
                        onChange={(e) => setVoiceText(e.target.value)}
                        rows={3}
                        className="w-full p-3 rounded-2xl text-xs bg-white/70 dark:bg-slate-800/70 border border-white/20 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                        placeholder="Type coaching phrase..."
                      />

                      <div className="flex gap-2">
                        <Button
                          onClick={() => speakAiCue(voiceText)}
                          className="flex-1 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-semibold"
                        >
                          <Volume2 className="w-3.5 h-3.5 mr-1.5" />
                          Speak Prompt Cue
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => speakAiCue("Three seconds on the descent! Explode up now!")}
                          className="rounded-xl text-xs border-white/20 bg-white/40 dark:bg-slate-800/40"
                        >
                          Tempo Cue
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
