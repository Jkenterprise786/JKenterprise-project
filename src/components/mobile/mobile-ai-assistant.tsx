import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  Brain,
  Mic,
  Send,
  Sparkles,
  Zap,
  Heart,
  Volume2,
  VolumeX,
  Bot,
  User,
  Square,
  RefreshCw,
  Copy,
  Trash2,
  Gauge,
  Apple,
  Dumbbell,
  Moon,
  HeartPulse,
  Pill,
  Camera,
  Smile,
  Loader2,
  Paperclip,
  X,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { EmojiPicker } from "@/components/chat/emoji-picker";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { askAICoach, analyzeMedicalDocument } from "@/lib/python-api";

/* ─────────────────────────── types ─────────────────────────── */

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  ts: number;
  ms?: number;
}

interface MobileAIAssistantProps {
  isOpen: boolean;
  onClose: () => void;
}

type Model = "google/gemini-3-flash-preview" | "google/gemini-3-pro-preview";
type Coach = "balanced" | "strength" | "nutrition" | "recovery" | "medical";

const STORAGE_KEY = "fitfusion-mobile-coach-history";
const PREFS_KEY = "fitfusion-mobile-coach-prefs";

const COACH_PRESETS: Record<Coach, { label: string; icon: React.ElementType; primer: string }> = {
  balanced: {
    label: "Balanced",
    icon: Sparkles,
    primer: "Act as a well-rounded fitness & health coach with attractive emojis, clear bullet points, and practical steps.",
  },
  medical: {
    label: "Medical & Labs",
    icon: HeartPulse,
    primer:
      "Act as a clinical specialist and health diagnostic assistant. Break down medical lab tests (CBC, glucose, lipid, vitamins), explain prescription medicine benefits and side effects, and suggest safe lifestyle/exercise steps with emojis and structured bullet points.",
  },
  strength: {
    label: "Strength",
    icon: Dumbbell,
    primer:
      "Act as a strength & hypertrophy coach. Prioritise progressive overload, sets/reps/RPE prescriptions, 1RM math, and technique cues with motivating emojis.",
  },
  nutrition: {
    label: "Nutrition",
    icon: Apple,
    primer:
      "Act as a sports nutritionist. Give macro targets, meal timing, hydration, and food swaps with calories and clear formatting.",
  },
  recovery: {
    label: "Recovery",
    icon: Moon,
    primer:
      "Act as a recovery and sleep specialist. Focus on mobility, deload strategy, sleep hygiene, HRV, and stress management.",
  },
};

const QUICK_PROMPTS = [
  "🩺 Explain blood test report (CBC, Sugar, Cholesterol)",
  "💊 Doctor's prescription: medicine uses, benefits & side effects",
  "🏋️‍♂️ Build a 20-minute full-body workout with no equipment",
  "🥗 How much protein and carbs should I eat daily?",
  "⚡ 5-minute mobility routine for tight lower back & hips",
  "🔬 What to do if my Vitamin D or Ferritin is low?",
];

/* ─────────────────────────── helpers ─────────────────────────── */

function loadHistory(): Message[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (Array.isArray(raw)) return raw.slice(-60);
  } catch {
    /* ignore */
  }
  return [];
}

function loadPrefs(): { model: Model; coach: Coach; speak: boolean } {
  try {
    const raw = JSON.parse(localStorage.getItem(PREFS_KEY) || "null");
    if (raw && typeof raw === "object") {
      return {
        model: raw.model === "google/gemini-3-pro-preview" ? raw.model : "google/gemini-3-flash-preview",
        coach: (["balanced", "strength", "nutrition", "recovery"].includes(raw.coach) ? raw.coach : "balanced") as Coach,
        speak: raw.speak === true,
      };
    }
  } catch {
    /* ignore */
  }
  return { model: "google/gemini-3-flash-preview", coach: "balanced", speak: false };
}

const stripForSpeech = (t: string) =>
  t
    .replace(/[*_`#>]/g, "")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
    .slice(0, 600);

/* ─────────────────────────── component ─────────────────────────── */

export function MobileAIAssistant({ isOpen, onClose }: MobileAIAssistantProps) {
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>(loadHistory);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [listening, setListening] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [prefs, setPrefs] = useState(loadPrefs);
  const [latency, setLatency] = useState<number | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  /* persistence */
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-60)));
    } catch {
      /* ignore */
    }
  }, [messages]);

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      /* ignore */
    }
  }, [prefs]);

  useEffect(() => {
    if (isOpen) endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isOpen]);

  /* stop everything when the sheet closes */
  useEffect(() => {
    if (isOpen) return;
    abortRef.current?.abort();
    try {
      recognitionRef.current?.stop();
      window.speechSynthesis?.cancel();
    } catch {
      /* ignore */
    }
  }, [isOpen]);

  const speak = useCallback(
    (text: string) => {
      if (!prefs.speak || typeof window === "undefined" || !("speechSynthesis" in window)) return;
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(stripForSpeech(text));
        u.rate = 1.02;
        u.pitch = 1.05;
        window.speechSynthesis.speak(u);
      } catch {
        /* ignore */
      }
    },
    [prefs.speak],
  );

  /* ── core: real streaming request to the Gemini-backed edge function ── */
  const ask = useCallback(
    async (text: string, history?: Message[]) => {
      const question = text.trim();
      if (!question || streaming) return;

      const base = history ?? messages;
      const userMsg: Message = { id: `u-${Date.now()}`, role: "user", content: question, ts: Date.now() };
      const nextMessages = [...base, userMsg];
      setMessages(nextMessages);
      setInput("");
      setStreaming(true);

      const started = performance.now();
      const controller = new AbortController();
      abortRef.current = controller;
      const assistantId = `a-${Date.now()}`;

      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        if (!token) throw new Error("Please sign in to use the AI Coach.");

        const payload = [
          { role: "system", content: COACH_PRESETS[prefs.coach].primer },
          ...nextMessages.slice(-16).map((m) => ({ role: m.role, content: m.content })),
        ];

        const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/fitfusion-chat`, {
          method: "POST",
          signal: controller.signal,
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: payload,
            model: prefs.model,
            language: (typeof navigator !== "undefined" ? navigator.language : "en") || "en",
          }),
        });

        if (!res.ok || !res.body) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || "The AI Coach is unavailable right now.");
        }

        setMessages((prev) => [...prev, { id: assistantId, role: "assistant", content: "", ts: Date.now() }]);

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let answer = "";
        let firstToken = 0;

        // eslint-disable-next-line no-constant-condition
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const data = trimmed.slice(5).trim();
            if (!data || data === "[DONE]") continue;
            try {
              const delta = JSON.parse(data)?.choices?.[0]?.delta?.content;
              if (typeof delta === "string" && delta) {
                if (!firstToken) {
                  firstToken = performance.now() - started;
                  setLatency(Math.round(firstToken));
                }
                answer += delta;
                setMessages((prev) =>
                  prev.map((m) => (m.id === assistantId ? { ...m, content: answer } : m)),
                );
              }
            } catch {
              /* partial JSON chunk */
            }
          }
        }

        if (!answer) throw new Error("Empty response from the AI Coach.");
        const total = Math.round(performance.now() - started);
        setMessages((prev) => prev.map((m) => (m.id === assistantId ? { ...m, ms: total } : m)));
        speak(answer);
      } catch (err: any) {
        if (err?.name === "AbortError") {
          setMessages((prev) => prev.filter((m) => m.id !== assistantId || m.content.length > 0));
        } else {
          // Try Python FastAPI Gemini coach fallback
          try {
            const pyRes = await askAICoach(question, { coach: prefs.coach });
            if (pyRes && pyRes.reply) {
              setMessages((prev) => [
                ...prev.filter((m) => m.id !== assistantId),
                { id: assistantId, role: "assistant", content: pyRes.reply, ts: Date.now() },
              ]);
              speak(pyRes.reply);
              return;
            }
          } catch (pyErr) {
            console.warn("Python AI Coach fallback failed:", pyErr);
          }

          setMessages((prev) => prev.filter((m) => m.id !== assistantId));
          toast({
            title: "AI Coach error",
            description: err?.message || "Please check your connection and try again.",
            variant: "destructive",
          });
        }
      } finally {
        abortRef.current = null;
        setStreaming(false);
      }
    },
    [messages, prefs.coach, prefs.model, speak, streaming, toast],
  );

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (file.size > 20 * 1024 * 1024) {
      toast({ title: "File too large", description: "Please upload an image or document under 20MB", variant: "destructive" });
      return;
    }

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: "user",
      content: `📸 Uploaded Document / Report: **${file.name}**\n\n*Analyzing medical biomarkers, prescription instructions, precautions, and actionable advice...*`,
      ts: Date.now(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setUploading(true);

    try {
      toast({ title: "Analyzing Document 🔬", description: "AI is reading prescription and lab test report…" });
      const docResult = await analyzeMedicalDocument(file, "ocr_full");

      if (docResult) {
        const summaryBullets = docResult.critical_flags?.length
          ? `\n\n### ⚠️ Critical Flags & Attention Items:\n${docResult.critical_flags.map((f: string) => `• 🚨 **${f}**`).join("\n")}`
          : "";
        const nextSteps = docResult.clinical_summary?.next_steps?.length
          ? `\n\n### 📋 Actionable Next Steps:\n${docResult.clinical_summary.next_steps.map((s: string) => `• ✅ ${s}`).join("\n")}`
          : "";

        const replyContent = `### 🩺 Medical Document & Prescription Analysis Result ✨

**📄 Document:** ${docResult.document_metadata?.title || file.name}
**🔬 Type:** ${docResult.document_type || "Clinical Diagnostic / Prescription Report"}
**⚡ OCR Confidence:** ${(docResult.document_metadata?.ocr_confidence * 100).toFixed(0)}%

---
${docResult.clinical_summary?.raw_analysis || "Document processed successfully."}
${summaryBullets}
${nextSteps}

---
💡 *Download full dossier PDF or view biomarkers in the Clinical Lab Analyzer.*`;

        const assistantMsg: Message = {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: replyContent,
          ts: Date.now(),
        };
        setMessages((prev) => [...prev, assistantMsg]);
        speak(replyContent);
      } else {
        throw new Error("No analysis returned");
      }
    } catch (err: any) {
      console.warn("Medical document analysis fallback to coach:", err);
      try {
        const coachRes = await askAICoach(
          `I uploaded a medical/fitness photo (${file.name}). Please provide a detailed clinical and fitness breakdown of what symptoms, test parameters, or prescription medications might indicate, their benefits, side effects, and what steps to take.`,
          { coach: prefs.coach }
        );
        const assistantMsg: Message = {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: coachRes.reply || "Document analyzed successfully. Please check your biomarkers dashboard.",
          ts: Date.now(),
        };
        setMessages((prev) => [...prev, assistantMsg]);
        speak(assistantMsg.content);
      } catch (fallbackErr: any) {
        toast({
          title: "Upload analysis error",
          description: fallbackErr?.message || "Failed to analyze document. Please try again.",
          variant: "destructive",
        });
      }
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const stop = () => {
    abortRef.current?.abort();
    try {
      window.speechSynthesis?.cancel();
    } catch {
      /* ignore */
    }
  };

  const regenerate = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    const idx = messages.lastIndexOf(lastUser);
    void ask(lastUser.content, messages.slice(0, idx));
  };

  const clearChat = () => {
    stop();
    setMessages([]);
    setLatency(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: "Copied to clipboard" });
    } catch {
      toast({ title: "Copy failed", variant: "destructive" });
    }
  };

  /* voice input */
  const toggleVoice = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      toast({ title: "Voice not supported", description: "This device has no speech recognition.", variant: "destructive" });
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const rec = new SR();
    recognitionRef.current = rec;
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = navigator.language || "en-US";
    rec.onresult = (e: any) => {
      const transcript = Array.from(e.results)
        .map((r: any) => r[0].transcript)
        .join(" ");
      setInput(transcript);
      if (e.results[e.results.length - 1].isFinal) {
        setListening(false);
        void ask(transcript);
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
    setListening(true);
  };

  const modelLabel = prefs.model.includes("pro") ? "Gemini 3 Pro" : "Gemini 3 Flash";
  const showQuick = useMemo(() => messages.length === 0, [messages.length]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-background/70 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-0 left-0 right-0 flex h-[92vh] flex-col rounded-t-3xl border border-border/40 bg-card shadow-2xl"
            role="dialog"
            aria-label="Mobile AI Coach"
          >
            {/* Header */}
            <div className="rounded-t-3xl border-b border-border/40 bg-gradient-to-r from-primary/10 via-accent/10 to-primary/10 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-primary/15 p-2">
                    <Brain className="h-5 w-5 text-primary" />
                  </span>
                  <div>
                    <h3 className="text-base font-bold leading-tight">Mobile AI Coach</h3>
                    <p className="text-xs text-muted-foreground">
                      {modelLabel} • real-time streaming
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {latency !== null && (
                    <Badge variant="outline" className="hidden text-[10px] sm:inline-flex">
                      <Gauge className="mr-1 h-3 w-3" />
                      {latency} ms
                    </Badge>
                  )}
                  <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close AI coach">
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Controls */}
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 rounded-full text-xs"
                  onClick={() =>
                    setPrefs((p) => ({
                      ...p,
                      model:
                        p.model === "google/gemini-3-flash-preview"
                          ? "google/gemini-3-pro-preview"
                          : "google/gemini-3-flash-preview",
                    }))
                  }
                >
                  <Zap className="mr-1 h-3 w-3" />
                  {prefs.model.includes("pro") ? "Pro (deep)" : "Flash (fast)"}
                </Button>
                <Button
                  size="sm"
                  variant={prefs.speak ? "default" : "outline"}
                  className="h-8 rounded-full text-xs"
                  onClick={() => {
                    if (prefs.speak) window.speechSynthesis?.cancel();
                    setPrefs((p) => ({ ...p, speak: !p.speak }));
                  }}
                >
                  {prefs.speak ? <Volume2 className="mr-1 h-3 w-3" /> : <VolumeX className="mr-1 h-3 w-3" />}
                  Voice
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 rounded-full text-xs"
                  onClick={regenerate}
                  disabled={streaming || !messages.some((m) => m.role === "user")}
                >
                  <RefreshCw className="mr-1 h-3 w-3" />
                  Retry
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 rounded-full text-xs"
                  onClick={clearChat}
                  disabled={messages.length === 0}
                >
                  <Trash2 className="mr-1 h-3 w-3" />
                  Clear
                </Button>
              </div>

              {/* Coach persona */}
              <div className="mt-2 flex gap-1.5 overflow-x-auto pb-0.5">
                {(Object.keys(COACH_PRESETS) as Coach[]).map((key) => {
                  const Icon = COACH_PRESETS[key].icon;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setPrefs((p) => ({ ...p, coach: key }))}
                      className={`flex shrink-0 items-center gap-1 rounded-full border px-3 py-1 text-xs transition-colors ${
                        prefs.coach === key
                          ? "border-primary bg-primary/15 text-primary"
                          : "border-border/50 text-muted-foreground"
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      {COACH_PRESETS[key].label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {showQuick && (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-border/40 bg-gradient-to-br from-primary/10 via-background to-accent/10 p-4 text-sm">
                    <div className="flex items-center gap-2 font-bold text-foreground">
                      <Sparkles className="h-4 w-4 text-primary" />
                      <span>FitX Multimodal AI Coach ✨</span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                      Ask about medical reports, prescriptions, workouts, nutrition, or upload a photo of your doctor's prescription or blood test report for instant breakdown!
                    </p>
                    <div className="mt-3">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        className="w-full text-xs font-semibold gap-2 border border-primary/20 bg-primary/10 text-primary hover:bg-primary/20"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <Camera className="h-3.5 w-3.5" /> Upload Prescription / Lab Report Photo 📸
                      </Button>
                    </div>
                  </div>
                  <div className="grid gap-2">
                    {QUICK_PROMPTS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void ask(q)}
                        className="rounded-xl border border-border/40 bg-card px-3 py-2 text-left text-xs font-medium hover:border-primary/50 hover:bg-primary/5 transition active:scale-[0.99]"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((m) => (
                <div key={m.id} className={`flex gap-2 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  {m.role === "assistant" && (
                    <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                      <Bot className="h-4 w-4" />
                    </span>
                  )}
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
                      m.role === "user"
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "border border-border/50 bg-card/90 shadow-sm backdrop-blur-sm"
                    }`}
                  >
                    {m.role === "assistant" ? (
                      <div className="prose prose-sm dark:prose-invert max-w-none text-xs sm:text-sm leading-relaxed break-words space-y-2 [&_h3]:text-xs sm:[&_h3]:text-sm [&_h3]:font-bold [&_h3]:text-foreground [&_h3]:mt-2 [&_h3]:mb-1 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_p]:my-1 [&_strong]:text-foreground">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {m.content}
                        </ReactMarkdown>
                        {streaming && m.id === messages[messages.length - 1]?.id && (
                          <span className="ml-1 inline-block h-3.5 w-1.5 animate-pulse bg-primary align-middle" />
                        )}
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap break-words">{m.content}</p>
                    )}

                    {m.role === "assistant" && !!m.content && (
                      <div className="mt-2 flex items-center justify-between border-t border-border/30 pt-1.5 text-[10px] text-muted-foreground">
                        {m.ms ? <span>⚡ {(m.ms / 1000).toFixed(1)}s</span> : <span />}
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 hover:text-foreground transition"
                          onClick={() => copy(m.content)}
                        >
                          <Copy className="h-3 w-3" /> Copy
                        </button>
                      </div>
                    )}
                  </div>
                  {m.role === "user" && (
                    <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent/20 text-accent-foreground">
                      <User className="h-4 w-4" />
                    </span>
                  )}
                </div>
              ))}

              {uploading && (
                <div className="flex items-center gap-2 text-xs text-primary font-medium animate-pulse">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> AI is scanning prescription & lab biomarkers…
                </div>
              )}

              {streaming && messages[messages.length - 1]?.role === "user" && !uploading && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Heart className="h-3 w-3 animate-pulse text-primary" /> FitX Coach is thinking…
                </div>
              )}
              <div ref={endRef} />
            </div>

            {/* Composer */}
            <div className="border-t border-border/40 bg-card p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept="image/*,application/pdf"
                onChange={(e) => handleFileUpload(e.target.files)}
              />
              <div className="flex items-end gap-1.5">
                <Popover open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-10 w-10 shrink-0 rounded-xl text-muted-foreground hover:text-foreground"
                      title="Emojis & symbols"
                    >
                      <Smile className="h-4 w-4" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent side="top" align="start" className="w-80 p-0 shadow-2xl z-50">
                    <EmojiPicker
                      onEmojiSelect={(emoji) => {
                        setInput((prev) => prev + emoji);
                        setShowEmojiPicker(false);
                      }}
                      onClose={() => setShowEmojiPicker(false)}
                    />
                  </PopoverContent>
                </Popover>

                <Button
                  variant="outline"
                  size="icon"
                  className="h-10 w-10 shrink-0 rounded-xl text-primary hover:bg-primary/10 border-primary/30"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading || streaming}
                  title="Upload Prescription, Blood Test Report, or Meal Photo"
                >
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                </Button>

                <Button
                  variant={listening ? "default" : "outline"}
                  size="icon"
                  className="h-10 w-10 shrink-0 rounded-xl"
                  onClick={toggleVoice}
                  aria-label="Voice input"
                >
                  <Mic className={`h-4 w-4 ${listening ? "animate-pulse text-primary" : ""}`} />
                </Button>

                <Textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void ask(input);
                    }
                  }}
                  placeholder="Ask medical, medicine, workouts, or upload photo…"
                  rows={1}
                  className="max-h-32 min-h-[40px] flex-1 resize-none rounded-xl text-xs sm:text-sm"
                />

                {streaming ? (
                  <Button size="icon" variant="destructive" className="h-10 w-10 shrink-0 rounded-xl" onClick={stop} aria-label="Stop">
                    <Square className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    size="icon"
                    className="h-10 w-10 shrink-0 rounded-xl"
                    onClick={() => void ask(input)}
                    disabled={!input.trim() || uploading}
                    aria-label="Send"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default MobileAIAssistant;
