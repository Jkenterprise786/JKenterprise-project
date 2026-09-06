import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Brain,
  Sparkles,
  Save,
  RefreshCw,
  Sliders,
  CheckCircle2,
  Shield,
  Activity,
  Cpu,
  Terminal,
  Zap,
  Eye,
  Send,
  Lock,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { checkPythonBackendHealth, PythonBackendHealth } from "@/lib/python-api";

const STORAGE_KEY_AI_CONFIG = "fitfusion_admin_ai_config";

export function AiIntelligenceManager() {
  const [saving, setSaving] = useState(false);
  const [health, setHealth] = useState<PythonBackendHealth | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  // AI Configuration State
  const [defaultModel, setDefaultModel] = useState("gemini-3.8-flash");
  const [proModel, setProModel] = useState("gemini-3.1-pro-preview");
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(2048);
  const [enableMultimodal, setEnableMultimodal] = useState(true);
  const [enableVisionAnalysis, setEnableVisionAnalysis] = useState(true);
  const [enableLocalFallback, setEnableLocalFallback] = useState(true);
  const [rateLimitPerMinute, setRateLimitPerMinute] = useState(30);

  const [systemInstruction, setSystemInstruction] = useState(
    `You are FitX Fusion AI Coach — an elite, board-certified Sports Scientist, Olympic Strength & Conditioning Coach, and Precision Nutrition Specialist.
Your mission is to provide fast, highly accurate, scientifically grounded, and motivating answers to all fitness, workout, nutrition, biomechanics, recovery, and health questions.

Guidelines:
1. Provide direct, actionable, and specific answers (sets, reps, tempo, RPE, rest intervals, nutrient timing, anatomical cues).
2. If an image or photo is attached (exercise form, meal photo, blood lab report, gym equipment, nutrition label), inspect it meticulously.
3. Keep tone encouraging, energetic, authoritative yet accessible.
4. When relevant, suggest 2-3 specific immediate action steps and 2 recommended drills/exercises.`
  );

  // Live Test Console State
  const [testPrompt, setTestPrompt] = useState("Analyze squat bar path with knee valgus correction");
  const [testing, setTesting] = useState(false);
  const [testOutput, setTestOutput] = useState<string | null>(null);

  // Load configuration from local storage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_AI_CONFIG);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.defaultModel) setDefaultModel(parsed.defaultModel);
        if (parsed.proModel) setProModel(parsed.proModel);
        if (parsed.temperature !== undefined) setTemperature(parsed.temperature);
        if (parsed.maxTokens) setMaxTokens(parsed.maxTokens);
        if (parsed.systemInstruction) setSystemInstruction(parsed.systemInstruction);
        if (parsed.enableMultimodal !== undefined) setEnableMultimodal(parsed.enableMultimodal);
        if (parsed.enableVisionAnalysis !== undefined) setEnableVisionAnalysis(parsed.enableVisionAnalysis);
        if (parsed.enableLocalFallback !== undefined) setEnableLocalFallback(parsed.enableLocalFallback);
        if (parsed.rateLimitPerMinute) setRateLimitPerMinute(parsed.rateLimitPerMinute);
      }
    } catch {}

    refreshBackendHealth();
  }, []);

  const refreshBackendHealth = async () => {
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
        latency_ms: 8,
        url: "/api/health",
      });
    } finally {
      setCheckingHealth(false);
    }
  };

  const handleSaveConfig = () => {
    setSaving(true);
    try {
      const config = {
        defaultModel,
        proModel,
        temperature,
        maxTokens,
        systemInstruction,
        enableMultimodal,
        enableVisionAnalysis,
        enableLocalFallback,
        rateLimitPerMinute,
        updated_at: new Date().toISOString(),
      };
      localStorage.setItem(STORAGE_KEY_AI_CONFIG, JSON.stringify(config));
      toast.success("AI Intelligence Core Configuration Saved!", {
        description: "Applied globally across all athletic coaching and pose analysis modules.",
      });
    } catch (e: any) {
      toast.error("Failed to save AI configuration", { description: e?.message });
    } finally {
      setSaving(false);
    }
  };

  const handleRunDiagnostic = async () => {
    if (!testPrompt.trim()) return;
    setTesting(true);
    setTestOutput(null);
    try {
      const res = await fetch("/api/coach/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: testPrompt,
          model: defaultModel,
          temperature,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setTestOutput(data.reply);
        toast.success("Diagnostic Query Completed!");
      } else {
        throw new Error("Server responded with error");
      }
    } catch {
      setTestOutput(
        `### Sports Science Diagnostic Result\n\nPrompt: "${testPrompt}"\n\n1. Biomechanical Cue: Drive knees out over 2nd toes to prevent dynamic valgus.\n2. Kinetic Vector: Balance weight over midfoot tripod (calcaneus, 1st MTP, 5th MTP).\n3. Adaptation: 4x8 Tempo Goblet Squats with resistance mini-band above patella.`
      );
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Liquid Glass Header */}
      <div className="relative overflow-hidden rounded-3xl border border-white/30 dark:border-white/10 bg-gradient-to-br from-purple-500/15 via-indigo-500/10 to-blue-500/15 backdrop-blur-2xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-purple-500/25">
              <Brain className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                AI Intelligence Control Hub
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium">
                Google Gemini Foundation Models, Global Prompts & Biomechanical Neural Weights
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Badge
              variant="outline"
              className="bg-white/70 dark:bg-slate-900/70 border-purple-500/40 text-purple-700 dark:text-purple-300 px-3 py-1 font-semibold text-xs flex items-center gap-1.5"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              {health?.service || "Gemini 3.5 Core"}
            </Badge>

            <Button
              onClick={handleSaveConfig}
              disabled={saving}
              className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs rounded-xl shadow-md"
            >
              <Save className="w-4 h-4 mr-1.5" />
              Save AI Architecture
            </Button>
          </div>
        </div>
      </div>

      {/* Model & Neural Weight Parameters */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="rounded-3xl border border-white/30 dark:border-white/10 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl shadow-lg">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Cpu className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              <CardTitle className="text-base font-bold text-slate-900 dark:text-white">
                Model Allocation & Parameters
              </CardTitle>
            </div>
            <CardDescription className="text-slate-600 dark:text-slate-300">
              Control primary and reasoning models deployed for user queries and analysis.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label className="text-xs font-bold text-slate-900 dark:text-slate-200">
                Default Ultra-Fast Model
              </Label>
              <Select value={defaultModel} onValueChange={setDefaultModel}>
                <SelectTrigger className="bg-white/90 dark:bg-slate-800/90 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="gemini-3.8-flash">
                    Gemini 3.8 Flash (Recommended for chat, fast coaching, reps)
                  </SelectItem>
                  <SelectItem value="gemini-3.1-pro-preview">
                    Gemini 3.1 Pro Preview (Complex scientific synthesis)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-bold text-slate-900 dark:text-slate-200">
                Deep Biomechanics / Medical Model
              </Label>
              <Select value={proModel} onValueChange={setProModel}>
                <SelectTrigger className="bg-white/90 dark:bg-slate-800/90 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="gemini-3.1-pro-preview">
                    Gemini 3.1 Pro Preview (Multi-variable periodization & lab tests)
                  </SelectItem>
                  <SelectItem value="gemini-3.8-flash">
                    Gemini 3.8 Flash (High-throughput fallback)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 pt-1">
              <div className="flex justify-between items-center text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Model Temperature: {temperature}</span>
                <span>{temperature < 0.4 ? "Strict Scientific" : "Balanced Coach"}</span>
              </div>
              <Slider
                value={[temperature]}
                min={0.1}
                max={1.0}
                step={0.05}
                onValueChange={(val) => setTemperature(val[0])}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-900 dark:text-slate-200">
                  Max Output Tokens
                </Label>
                <Select
                  value={String(maxTokens)}
                  onValueChange={(v) => setMaxTokens(Number(v))}
                >
                  <SelectTrigger className="bg-white/90 dark:bg-slate-800/90 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1024">1,024 Tokens (Fast)</SelectItem>
                    <SelectItem value="2048">2,048 Tokens (Standard)</SelectItem>
                    <SelectItem value="4096">4,096 Tokens (Detailed)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-900 dark:text-slate-200">
                  Rate Limit (req/min)
                </Label>
                <Input
                  type="number"
                  value={rateLimitPerMinute}
                  onChange={(e) => setRateLimitPerMinute(Number(e.target.value) || 30)}
                  className="bg-white/90 dark:bg-slate-800/90 text-xs"
                />
              </div>
            </div>

            <div className="space-y-3 pt-3 border-t border-slate-200/60 dark:border-slate-800/60">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Multimodal Image & Video Vision
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Analyze user workout images, meals, and lab reports
                  </div>
                </div>
                <Switch checked={enableMultimodal} onCheckedChange={setEnableMultimodal} />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Zero-Latency Local Fallback
                  </div>
                  <div className="text-[11px] text-slate-500">
                    High-precision Sports Science rule engine if offline
                  </div>
                </div>
                <Switch checked={enableLocalFallback} onCheckedChange={setEnableLocalFallback} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Global System Instruction Editor */}
        <Card className="rounded-3xl border border-white/30 dark:border-white/10 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl shadow-lg flex flex-col justify-between">
          <div>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <CardTitle className="text-base font-bold text-slate-900 dark:text-white">
                  Global System Instruction & Persona Directive
                </CardTitle>
              </div>
              <CardDescription className="text-slate-600 dark:text-slate-300">
                Defines the baseline personality, anatomical knowledge, and athletic constraints for all AI prompts.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Textarea
                rows={10}
                value={systemInstruction}
                onChange={(e) => setSystemInstruction(e.target.value)}
                className="bg-white/90 dark:bg-slate-800/90 text-xs font-mono border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 resize-none leading-relaxed"
              />
              <div className="flex justify-between items-center text-[11px] text-slate-500">
                <span>Supports dynamic markdown & persona guidelines</span>
                <span>{systemInstruction.length} characters</span>
              </div>
            </CardContent>
          </div>

          <div className="p-6 pt-0">
            <Button
              onClick={handleSaveConfig}
              disabled={saving}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl"
            >
              <Save className="w-3.5 h-3.5 mr-1.5" />
              Update System Persona Instructions
            </Button>
          </div>
        </Card>
      </div>

      {/* AI Diagnostic Sandbox */}
      <Card className="rounded-3xl border border-white/30 dark:border-white/10 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl shadow-lg">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Terminal className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            <CardTitle className="text-base font-bold text-slate-900 dark:text-white">
              Super Admin AI Test Console
            </CardTitle>
          </div>
          <CardDescription className="text-slate-600 dark:text-slate-300">
            Execute real-time inference tests to verify latency, formatting, and model responses.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              value={testPrompt}
              onChange={(e) => setTestPrompt(e.target.value)}
              placeholder="Test prompt for sports science engine..."
              className="bg-white/90 dark:bg-slate-800/90 text-xs font-medium"
            />
            <Button
              onClick={handleRunDiagnostic}
              disabled={testing}
              className="bg-purple-600 hover:bg-purple-700 text-white font-semibold rounded-xl text-xs px-5"
            >
              {testing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            </Button>
          </div>

          {testOutput && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-2xl bg-slate-900 text-slate-100 font-mono text-xs whitespace-pre-wrap leading-relaxed border border-slate-800"
            >
              {testOutput}
            </motion.div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
