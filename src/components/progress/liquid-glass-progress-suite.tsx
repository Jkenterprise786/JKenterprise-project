import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Activity,
  Heart,
  TrendingUp,
  Brain,
  Scale,
  Zap,
  Plus,
  Calendar,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { useAiIntelligence } from "@/contexts/ai-intelligence-context";

interface MetricLog {
  date: string;
  weight: number;
  bodyFat: number;
  muscleMass: number;
}

const DEFAULT_METRIC_LOGS: MetricLog[] = [
  { date: "Feb 10", weight: 78.5, bodyFat: 18.2, muscleMass: 34.2 },
  { date: "Feb 17", weight: 78.0, bodyFat: 17.8, muscleMass: 34.5 },
  { date: "Feb 24", weight: 77.6, bodyFat: 17.4, muscleMass: 34.8 },
  { date: "Mar 03", weight: 77.1, bodyFat: 16.9, muscleMass: 35.1 },
  { date: "Mar 10", weight: 76.7, bodyFat: 16.5, muscleMass: 35.4 },
];

export const LiquidGlassProgressSuite: React.FC = () => {
  const { toast } = useToast();
  const { readinessScore, recalculateReadiness, speakAiCue } = useAiIntelligence();

  // Recovery Log Inputs
  const [sleepHours, setSleepHours] = useState<number>(7.5);
  const [sorenessLevel, setSorenessLevel] = useState<number>(3); // 1-10
  const [stressLevel, setStressLevel] = useState<number>(4); // 1-10

  // Metric Logs State
  const [metricLogs, setMetricLogs] = useState<MetricLog[]>(() => {
    const saved = localStorage.getItem("fitfusion_metric_logs");
    return saved ? JSON.parse(saved) : DEFAULT_METRIC_LOGS;
  });

  const [activeMetricTab, setActiveMetricTab] = useState<"weight" | "bodyFat" | "muscleMass">("weight");
  const [showLogModal, setShowLogModal] = useState<boolean>(false);
  const [newWeight, setNewWeight] = useState<string>("");
  const [newBodyFat, setNewBodyFat] = useState<string>("");
  const [newMuscleMass, setNewMuscleMass] = useState<string>("");

  const handleRecalibrateRecovery = () => {
    recalculateReadiness(sleepHours, sorenessLevel, stressLevel);
    speakAiCue(`Recovery recalibrated. Your current readiness is ${readinessScore} percent.`);
    toast({
      title: "⚡ Readiness Recalibrated",
      description: `CNS and Muscular status updated based on ${sleepHours}h rest.`,
    });
  };

  const handleAddMetric = (e: React.FormEvent) => {
    e.preventDefault();
    const w = parseFloat(newWeight) || 76.5;
    const bf = parseFloat(newBodyFat) || 16.2;
    const mm = parseFloat(newMuscleMass) || 35.6;

    const newLog: MetricLog = {
      date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      weight: w,
      bodyFat: bf,
      muscleMass: mm,
    };

    const updated = [...metricLogs.slice(-6), newLog];
    setMetricLogs(updated);
    localStorage.setItem("fitfusion_metric_logs", JSON.stringify(updated));
    setShowLogModal(false);
    setNewWeight("");
    setNewBodyFat("");
    setNewMuscleMass("");

    toast({
      title: "📈 Metric Logged",
      description: `Logged weight ${w} kg. AI trajectory updated!`,
    });
  };

  const currentLog = metricLogs[metricLogs.length - 1];
  const previousLog = metricLogs[metricLogs.length - 2] || currentLog;
  const weightDiff = (currentLog.weight - previousLog.weight).toFixed(1);

  return (
    <div className="space-y-6">
      {/* 1. Liquid Glass AI CNS Recovery & Readiness Center */}
      <Card className="rounded-3xl border border-white/40 dark:border-white/10 bg-white/75 dark:bg-slate-900/75 backdrop-blur-2xl shadow-[0_12px_36px_rgba(0,0,0,0.08)] overflow-hidden">
        <div className="p-5 pb-3 flex items-center justify-between border-b border-white/20 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/20">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                AI CNS Readiness & Neuromuscular Recovery
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Calculated dynamically from biometric rest & strain algorithms
              </p>
            </div>
          </div>
          <Badge
            className={`font-semibold text-xs border-none ${
              readinessScore >= 80
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : readinessScore >= 60
                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
            }`}
          >
            {readinessScore}% Optimal
          </Badge>
        </div>

        <CardContent className="p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Sleep dial */}
            <div className="space-y-2 p-3.5 rounded-2xl bg-white/50 dark:bg-slate-800/50 border border-white/20">
              <div className="flex justify-between items-center text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Sleep Duration</span>
                <span className="font-bold text-cyan-600">{sleepHours} hrs</span>
              </div>
              <Slider
                value={[sleepHours]}
                min={4}
                max={11}
                step={0.5}
                onValueChange={(v) => setSleepHours(v[0])}
                className="py-1"
              />
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>4h</span>
                <span>8h (Ideal)</span>
                <span>11h</span>
              </div>
            </div>

            {/* Muscle Soreness */}
            <div className="space-y-2 p-3.5 rounded-2xl bg-white/50 dark:bg-slate-800/50 border border-white/20">
              <div className="flex justify-between items-center text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Muscular Soreness</span>
                <span className="font-bold text-amber-500">{sorenessLevel}/10</span>
              </div>
              <Slider
                value={[sorenessLevel]}
                min={1}
                max={10}
                step={1}
                onValueChange={(v) => setSorenessLevel(v[0])}
                className="py-1"
              />
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>Fresh (1)</span>
                <span>DOMS (10)</span>
              </div>
            </div>

            {/* Daily Stress */}
            <div className="space-y-2 p-3.5 rounded-2xl bg-white/50 dark:bg-slate-800/50 border border-white/20">
              <div className="flex justify-between items-center text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Cognitive Strain</span>
                <span className="font-bold text-indigo-500">{stressLevel}/10</span>
              </div>
              <Slider
                value={[stressLevel]}
                min={1}
                max={10}
                step={1}
                onValueChange={(v) => setStressLevel(v[0])}
                className="py-1"
              />
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>Zen (1)</span>
                <span>High (10)</span>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              onClick={handleRecalibrateRecovery}
              size="sm"
              className="rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white text-xs shadow-md shadow-cyan-500/20"
            >
              <RefreshCw className="w-3 h-3 mr-1.5" />
              Recalibrate Recovery Model
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 2. Liquid Glass Body Composition & Biometric Timeline */}
      <Card className="rounded-3xl border border-white/40 dark:border-white/10 bg-white/75 dark:bg-slate-900/75 backdrop-blur-2xl shadow-[0_12px_36px_rgba(0,0,0,0.08)] overflow-hidden">
        <div className="p-5 pb-3 flex items-center justify-between border-b border-white/20 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-violet-600 to-purple-600 flex items-center justify-center text-white shadow-md shadow-violet-500/20">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Biometric Body Composition Tracker
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Weekly weigh-ins, lean mass trends & predictive body recomposition
              </p>
            </div>
          </div>
          <Button
            size="sm"
            onClick={() => setShowLogModal(!showLogModal)}
            className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs h-8"
          >
            <Plus className="w-3.5 h-3.5 mr-1" />
            Log Metric
          </Button>
        </div>

        <CardContent className="p-5 space-y-4">
          {/* Quick metric switcher */}
          <div className="flex gap-2">
            {[
              { id: "weight" as const, label: "Weight (kg)", val: `${currentLog.weight} kg` },
              { id: "bodyFat" as const, label: "Body Fat %", val: `${currentLog.bodyFat}%` },
              { id: "muscleMass" as const, label: "Muscle Mass", val: `${currentLog.muscleMass} kg` },
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => setActiveMetricTab(m.id)}
                className={`flex-1 p-3 rounded-2xl border text-left transition-all ${
                  activeMetricTab === m.id
                    ? "bg-violet-600 text-white border-violet-600 shadow-md shadow-violet-600/20"
                    : "bg-white/60 dark:bg-slate-800/60 border-white/20 text-slate-700 dark:text-slate-300"
                }`}
              >
                <div className="text-[11px] opacity-80">{m.label}</div>
                <div className="text-base font-bold mt-0.5">{m.val}</div>
              </button>
            ))}
          </div>

          {/* Interactive Visual Bar Representation */}
          <div className="p-4 rounded-2xl bg-white/50 dark:bg-slate-800/50 border border-white/20 space-y-3">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Recent 5-Week Trajectory
              </span>
              <span className="text-emerald-500 font-bold text-xs">
                {Number(weightDiff) <= 0 ? `${weightDiff} kg (Fat Loss)` : `+${weightDiff} kg`}
              </span>
            </div>

            <div className="h-32 flex items-end justify-between gap-3 pt-4 px-2">
              {metricLogs.map((log, i) => {
                const val =
                  activeMetricTab === "weight"
                    ? log.weight
                    : activeMetricTab === "bodyFat"
                    ? log.bodyFat
                    : log.muscleMass;
                // normalize height
                const min = activeMetricTab === "weight" ? 70 : activeMetricTab === "bodyFat" ? 14 : 30;
                const max = activeMetricTab === "weight" ? 85 : activeMetricTab === "bodyFat" ? 22 : 40;
                const pct = Math.max(15, Math.min(100, ((val - min) / (max - min)) * 100));

                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">
                      {val}
                    </span>
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${pct}%` }}
                      transition={{ duration: 0.5, delay: i * 0.05 }}
                      className="w-full max-w-[36px] rounded-xl bg-gradient-to-t from-violet-600 to-indigo-400 shadow-sm"
                    />
                    <span className="text-[10px] text-slate-400 mt-0.5">{log.date}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Metric Log Input Popup/Inline */}
          <AnimatePresence>
            {showLogModal && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleAddMetric}
                className="overflow-hidden p-4 rounded-2xl bg-violet-50/80 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800/40 space-y-3"
              >
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Add New Metric Check-in
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-500">Weight (kg)</label>
                    <Input
                      type="number"
                      step="0.1"
                      placeholder="e.g. 76.5"
                      value={newWeight}
                      onChange={(e) => setNewWeight(e.target.value)}
                      className="h-8 text-xs rounded-xl bg-white dark:bg-slate-900"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500">Body Fat (%)</label>
                    <Input
                      type="number"
                      step="0.1"
                      placeholder="e.g. 16.2"
                      value={newBodyFat}
                      onChange={(e) => setNewBodyFat(e.target.value)}
                      className="h-8 text-xs rounded-xl bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500">Muscle Mass (kg)</label>
                    <Input
                      type="number"
                      step="0.1"
                      placeholder="e.g. 35.6"
                      value={newMuscleMass}
                      onChange={(e) => setNewMuscleMass(e.target.value)}
                      className="h-8 text-xs rounded-xl bg-white dark:bg-slate-900"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowLogModal(false)}
                    className="h-7 text-xs"
                  >
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" className="h-7 text-xs bg-violet-600 text-white rounded-xl">
                    Save Record
                  </Button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>
    </div>
  );
};
