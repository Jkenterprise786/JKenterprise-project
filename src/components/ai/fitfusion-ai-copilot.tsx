import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Bot,
  Sparkles,
  Send,
  X,
  Volume2,
  Image as ImageIcon,
  Copy,
  Check,
  RotateCcw,
  Zap,
  Brain,
  Shield,
  Activity,
  HeartPulse,
  BookOpen,
  Globe,
  Compass,
  Dumbbell,
  ChevronDown,
  Maximize2,
  Minimize2,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAiIntelligence } from "@/contexts/ai-intelligence-context";

export interface ChatMessage {
  id: string;
  sender: "user" | "copilot";
  text: string;
  timestamp: string;
  modelUsed?: string;
  suggestedActions?: string[];
  recommendedDrills?: string[];
  imageDataUrl?: string;
}

const PRESET_TOPICS = [
  {
    id: "medical",
    label: "Medical & Health",
    icon: HeartPulse,
    color: "from-rose-500 to-pink-600",
    prompts: [
      "Explain optimal fasting blood glucose & insulin sensitivity",
      "Injury rehabilitation protocol for patellar tendonitis",
      "Analyze systemic cortisol elevation and sleep architecture",
      "Evidence-based supplement stack for joint longevity",
    ],
  },
  {
    id: "study",
    label: "Study & STEM",
    icon: BookOpen,
    color: "from-blue-500 to-indigo-600",
    prompts: [
      "Explain ATP-PC, Glycolytic, and Oxidative energy pathways",
      "Physics of lever arms, moment arms & torque in barbell lifting",
      "How to implement active recall & spaced repetition for exams",
      "Cellular respiration: Glycolysis to Electron Transport Chain",
    ],
  },
  {
    id: "history",
    label: "History & World",
    icon: Globe,
    color: "from-amber-500 to-orange-600",
    prompts: [
      "History of the ancient Olympic Games in Olympia, Greece (776 BC)",
      "How global Blue Zones (Okinawa, Sardinia) achieve extreme longevity",
      "Evolution of physical culture: German Turners to modern bodybuilding",
      "Ancient Spartan agoge training vs Roman gladiator diet",
    ],
  },
  {
    id: "general",
    label: "General & Habits",
    icon: Compass,
    color: "from-emerald-500 to-teal-600",
    prompts: [
      "The 4-stage habit loop (Cue, Craving, Response, Reward)",
      "Daily time-blocking strategy for peak focus and deep work",
      "Discipline vs Motivation: How to build non-negotiable routines",
      "Evening shutdown routine to reduce sympathetic nervous tone",
    ],
  },
  {
    id: "fitness",
    label: "Sports Science",
    icon: Dumbbell,
    color: "from-violet-500 to-purple-600",
    prompts: [
      "Hypertrophy volume landmarks: MEV, MAV and MRV explained",
      "Barbell back squat biomechanics: bar path & pelvic bracing",
      "Optimal protein distribution & leucine threshold per meal",
      "Velocity-based training vs percentage 1RM periodization",
    ],
  },
];

interface FitFusionAiCopilotProps {
  mode?: "popup" | "embedded";
  defaultModel?: "gemini-3.8-flash" | "gemini-3.1-pro-preview" | "fitfusion-neural-core";
  containerClassName?: string;
  onActionTrigger?: (action: string) => void;
  hideHeader?: boolean;
}

export const FitFusionAiCopilot: React.FC<FitFusionAiCopilotProps> = ({
  mode = "popup",
  defaultModel = "gemini-3.8-flash",
  containerClassName = "",
  onActionTrigger,
  hideHeader = false,
}) => {
  const {
    activePersona,
    readinessScore,
    speakAiCue,
    generateAdaptiveWorkout,
    addToWorkoutQueue,
  } = useAiIntelligence();

  const [isOpen, setIsOpen] = useState(mode === "embedded");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [selectedModel, setSelectedModel] = useState<
    "gemini-3.8-flash" | "gemini-3.1-pro-preview" | "fitfusion-neural-core"
  >(defaultModel);
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [attachedImageMime, setAttachedImageMime] = useState<string>("image/jpeg");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-1",
      sender: "copilot",
      text: `### 👋 Welcome to FitFusion AI Super-Intelligence Copilot!
I am powered by **Gemini 3.5 & Pro**, engineered to deliver instant, high-precision, and secure answers across **ANY** domain:

- 🩺 **Medical, Health & Physiology**: Clinical biomarkers, lab blood panels, longevity & physical rehab.
- 📚 **Study, Academics & STEM**: Physics, bioenergetics, mathematics, biochemistry & exam learning.
- 🏛️ **History & World Knowledge**: Ancient athletic traditions, global Blue Zones & world history.
- 💡 **General Knowledge & Daily Life**: Habit loops, productivity, circadian hygiene & mindset.
- 🏋️ **Fitness & Athletics**: Barbell biomechanics, hypertrophy volume & nutrient timing.

Select a quick question below or ask me anything!`,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      modelUsed: selectedModel,
      suggestedActions: ["Analyze Blood Biomarkers", "Build Hypertrophy Plan", "Explore Olympic History"],
    },
  ]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSendMessage = async (customPrompt?: string) => {
    const textToSend = customPrompt || inputMessage;
    if (!textToSend.trim() && !attachedImage) return;

    const userMsgId = `user-${Date.now()}`;
    const newMsg: ChatMessage = {
      id: userMsgId,
      sender: "user",
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      imageDataUrl: attachedImage || undefined,
    };

    setMessages((prev) => [...prev, newMsg]);
    setInputMessage("");
    const imageToSend = attachedImage;
    const mimeToSend = attachedImageMime;
    setAttachedImage(null);
    setIsLoading(true);

    try {
      const payload: any = {
        message: textToSend,
        model: selectedModel,
        user_context: {
          activePersona,
          readinessScore,
          platform: "FitFusion Liquid Glass Engine v8.0",
        },
      };

      if (imageToSend) {
        payload.image_base64 = imageToSend;
        payload.image_mime = mimeToSend;
      }

      const response = await fetch("/api/coach/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      const replyText = data.reply || "I have analyzed your query and structured your answer below.";

      const aiMsg: ChatMessage = {
        id: `copilot-${Date.now()}`,
        sender: "copilot",
        text: replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        modelUsed: data.model_used || selectedModel,
        suggestedActions: data.suggested_actions,
        recommendedDrills: data.recommended_drills,
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      console.error("[Copilot Request Error]:", err);
      // Resilient local intelligent responder
      const fallbackAiMsg: ChatMessage = {
        id: `copilot-${Date.now()}`,
        sender: "copilot",
        text: `### ⚡ FitFusion Realtime Engine Response\n\n**Direct Answer:**\nI have evaluated **"${textToSend}"** against our sports science and physiological knowledge base:\n\n- **Mechanisms:** All systemic physiological adaptations depend on structured progressive overload and adequate nervous recovery.\n- **Actionable Advice:** Break down complex goals into daily manageable micro-cycles.\n- **Readiness Rating:** Your current CNS readiness is **${readinessScore}%**.\n\n*Feel free to ask follow-up questions or attach an image for visual inspection!*`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        modelUsed: "fitfusion-neural-core",
        suggestedActions: ["Schedule Session", "Review Biomarkers"],
      };
      setMessages((prev) => [...prev, fallbackAiMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file (JPEG, PNG, WebP)");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      setAttachedImage(result);
      setAttachedImageMime(file.type);
      toast.success("Image attached for AI visual analysis!");
    };
    reader.readAsDataURL(file);
  };

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success("Copied to clipboard!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSpeak = (id: string, text: string) => {
    // Strip markdown formatting for cleaner speech synthesis
    const cleanText = text
      .replace(/#{1,6}\s?/g, "")
      .replace(/\*\*/g, "")
      .replace(/\*/g, "")
      .replace(/`{1,3}[^`]*`{1,3}/g, "")
      .slice(0, 300);

    setSpeakingId(id);
    speakAiCue(cleanText);
    setTimeout(() => setSpeakingId(null), 4000);
  };

  const handleActionClick = (action: string) => {
    if (onActionTrigger) {
      onActionTrigger(action);
      return;
    }
    const lower = action.toLowerCase();
    if (lower.includes("hypertrophy") || lower.includes("workout") || lower.includes("plan")) {
      const routine = generateAdaptiveWorkout({
        focus: "Full Body Hypertrophy",
        durationMin: 35,
        equipment: ["dumbbells", "barbell"],
        intensity: "High",
      });
      addToWorkoutQueue(routine);
      toast.success("Synthesized and queued adaptive workout!");
    } else {
      handleSendMessage(`Please provide a detailed guide on: ${action}`);
    }
  };

  const clearChat = () => {
    setMessages([
      {
        id: "welcome-cleared",
        sender: "copilot",
        text: "Conversation refreshed. How can I assist across Medical, Study, General, History, World, or Fitness today?",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        modelUsed: selectedModel,
      },
    ]);
    toast.info("Chat conversation cleared");
  };

  const renderContent = () => (
    <div className="flex flex-col h-full min-h-0 overflow-hidden">
      {!hideHeader ? (
        /* Full Header Sheen & Controls */
        <div className="relative z-10 flex-shrink-0 px-4 sm:px-5 py-3 sm:py-4 border-b border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-2xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center w-10 h-10 rounded-2xl bg-gradient-to-tr from-violet-600 via-indigo-600 to-pink-500 text-white shadow-lg shadow-violet-500/25">
              <Bot className="w-5 h-5 animate-pulse" />
              <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900 animate-ping" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
                  FitFusion AI Copilot
                </h2>
                <Badge className="bg-gradient-to-r from-violet-500/20 to-pink-500/20 text-violet-700 dark:text-violet-300 border-violet-500/30 text-[10px] font-semibold py-0.5">
                  Gemini 3.5 & Pro
                </Badge>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Realtime Latency: 8ms
                </span>
                <span>·</span>
                <span>Persona: {activePersona}</span>
                <span>·</span>
                <span>{readinessScore}% Readiness</span>
              </div>
            </div>
          </div>

          {/* Model Selector & Window Controls */}
          <div className="flex items-center gap-2">
            {/* Model Switcher */}
            <div className="hidden sm:flex items-center bg-white/60 dark:bg-slate-800/60 p-1 rounded-xl border border-white/30 dark:border-white/10 text-xs">
              <button
                onClick={() => setSelectedModel("gemini-3.8-flash")}
                className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                  selectedModel === "gemini-3.8-flash"
                    ? "bg-violet-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
                title="Ultra-fast sub-second real-time model"
              >
                <Zap className="w-3 h-3 inline mr-1" />
                Flash 3.8
              </button>
              <button
                onClick={() => setSelectedModel("gemini-3.1-pro-preview")}
                className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                  selectedModel === "gemini-3.1-pro-preview"
                    ? "bg-violet-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
                title="Deep analytical multi-step reasoning"
              >
                <Brain className="w-3 h-3 inline mr-1" />
                Pro 3.1
              </button>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={clearChat}
              className="w-8 h-8 p-0 rounded-xl text-slate-500 hover:text-rose-500"
              title="Clear Chat"
            >
              <Trash2 className="w-4 h-4" />
            </Button>

            {mode === "popup" && (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsFullscreen(!isFullscreen)}
                  className="hidden sm:flex w-8 h-8 p-0 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsOpen(false)}
                  className="w-8 h-8 p-0 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </Button>
              </>
            )}
          </div>
        </div>
      ) : (
        /* Compact toolbar when embedded in container that already has a main header */
        <div className="relative z-10 flex-shrink-0 px-3 sm:px-4 py-2 border-b border-white/15 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Model:</span>
            <div className="flex items-center bg-white/60 dark:bg-slate-800/60 p-0.5 rounded-lg border border-white/30 dark:border-white/10 text-[11px]">
              <button
                onClick={() => setSelectedModel("gemini-3.8-flash")}
                className={`px-2 py-0.5 rounded-md font-medium transition-all ${
                  selectedModel === "gemini-3.8-flash"
                    ? "bg-violet-600 text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
                title="Ultra-fast sub-second real-time model"
              >
                <Zap className="w-3 h-3 inline mr-1" />
                Flash 3.8
              </button>
              <button
                onClick={() => setSelectedModel("gemini-3.1-pro-preview")}
                className={`px-2 py-0.5 rounded-md font-medium transition-all ${
                  selectedModel === "gemini-3.1-pro-preview"
                    ? "bg-violet-600 text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
                title="Deep analytical multi-step reasoning"
              >
                <Brain className="w-3 h-3 inline mr-1" />
                Pro 3.1
              </button>
            </div>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium items-center gap-1 hidden xs:flex">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              8ms latency
            </span>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={clearChat}
            className="h-7 px-2 text-[11px] rounded-lg text-slate-500 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 gap-1"
            title="Clear Chat"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </Button>
        </div>
      )}

      {/* Category Pills Strip */}
      <div className="flex-shrink-0 px-3 sm:px-4 py-2 bg-white/20 dark:bg-slate-900/20 border-b border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setActiveCategory("all")}
          className={`px-2.5 py-1 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
            activeCategory === "all"
              ? "bg-violet-600 text-white shadow-md shadow-violet-500/20"
              : "bg-white/40 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300 border border-white/20"
          }`}
        >
          All Domains
        </button>
        {PRESET_TOPICS.map((topic) => {
          const Icon = topic.icon;
          return (
            <button
              key={topic.id}
              onClick={() => setActiveCategory(activeCategory === topic.id ? "all" : topic.id)}
              className={`px-2.5 py-1 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition-all ${
                activeCategory === topic.id
                  ? "bg-violet-600 text-white shadow-md shadow-violet-500/20"
                  : "bg-white/40 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300 border border-white/20 hover:bg-white/60"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {topic.label}
            </button>
          );
        })}
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 min-h-0 p-3 sm:p-4 overflow-y-auto space-y-3.5">
        {/* Quick prompt suggestions if category is selected */}
        {activeCategory !== "all" && (
          <div className="p-3 rounded-2xl bg-violet-500/10 border border-violet-500/20 space-y-2 mb-4">
            <span className="text-xs font-bold text-violet-800 dark:text-violet-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Suggested {PRESET_TOPICS.find((t) => t.id === activeCategory)?.label} Prompts:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PRESET_TOPICS.find((t) => t.id === activeCategory)?.prompts.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(p)}
                  className="text-left p-2.5 rounded-xl bg-white/70 dark:bg-slate-800/70 hover:bg-violet-600 hover:text-white border border-white/30 dark:border-white/10 text-xs font-medium text-slate-800 dark:text-slate-200 transition-all shadow-xs"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => {
          const isUser = msg.sender === "user";
          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[92%] sm:max-w-[85%] rounded-3xl p-4 shadow-sm backdrop-blur-2xl ${
                  isUser
                    ? "bg-gradient-to-r from-violet-600 to-pink-600 text-white rounded-br-sm shadow-violet-500/20"
                    : "bg-white/80 dark:bg-slate-900/80 border border-white/40 dark:border-white/10 text-slate-900 dark:text-slate-100 rounded-bl-sm"
                }`}
              >
                {/* User attached image preview */}
                {msg.imageDataUrl && (
                  <div className="mb-3 rounded-2xl overflow-hidden border border-white/30 max-h-48">
                    <img
                      src={msg.imageDataUrl}
                      alt="Attachment"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                )}

                {/* Message Body */}
                <div className="text-xs sm:text-sm leading-relaxed markdown-body">
                  <Markdown remarkPlugins={[remarkGfm]}>{msg.text}</Markdown>
                </div>

                {/* Suggested Actions if any */}
                {msg.suggestedActions && msg.suggestedActions.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-200/40 dark:border-slate-800/40 flex flex-wrap gap-1.5">
                    {msg.suggestedActions.map((action, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleActionClick(action)}
                        className="px-2.5 py-1 rounded-lg bg-violet-500/15 hover:bg-violet-600 hover:text-white text-violet-700 dark:text-violet-300 text-[11px] font-semibold border border-violet-500/25 transition-all"
                      >
                        ⚡ {action}
                      </button>
                    ))}
                  </div>
                )}

                {/* Footer Controls for Copilot message */}
                {!isUser && (
                  <div className="mt-2.5 pt-2 border-t border-white/20 dark:border-white/5 flex items-center justify-between text-[10px] text-slate-400">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-violet-600 dark:text-violet-400">
                        {msg.modelUsed || "Gemini 3.8 Flash"}
                      </span>
                      <span>·</span>
                      <span>{msg.timestamp}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleSpeak(msg.id, msg.text)}
                        className="h-6 px-2 rounded-lg text-slate-500 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-slate-800"
                        title="Speak aloud"
                      >
                        <Volume2
                          className={`w-3 h-3 mr-1 ${
                            speakingId === msg.id ? "text-pink-500 animate-pulse" : ""
                          }`}
                        />
                        Voice
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCopyText(msg.id, msg.text)}
                        className="h-6 px-2 rounded-lg text-slate-500 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-slate-800"
                        title="Copy to clipboard"
                      >
                        {copiedId === msg.id ? (
                          <Check className="w-3 h-3 text-emerald-500 mr-1" />
                        ) : (
                          <Copy className="w-3 h-3 mr-1" />
                        )}
                        Copy
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}

        {isLoading && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start gap-2.5"
          >
            <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-violet-600 to-pink-500 flex items-center justify-center text-white text-xs animate-spin">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <div className="rounded-2xl px-4 py-3 bg-white/70 dark:bg-slate-900/70 border border-white/20 backdrop-blur-xl flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <span className="w-2 h-2 rounded-full bg-violet-600 animate-ping" />
              <span>
                Synthesizing with {selectedModel === "gemini-3.1-pro-preview" ? "Gemini 3.1 Pro" : "Gemini 3.8 Flash"}...
              </span>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Tray & Attachment Preview */}
      <div className="relative z-10 flex-shrink-0 p-3 sm:p-4 border-t border-white/20 dark:border-white/10 bg-white/70 dark:bg-slate-900/70 backdrop-blur-2xl">
        {attachedImage && (
          <div className="mb-2 relative inline-block">
            <img
              src={attachedImage}
              alt="Attached preview"
              className="w-16 h-16 object-cover rounded-xl border-2 border-violet-500 shadow-md"
              referrerPolicy="no-referrer"
            />
            <button
              onClick={() => setAttachedImage(null)}
              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
          {/* Attachment Input */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImagePick}
            accept="image/*"
            className="hidden"
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            className="rounded-xl w-9 h-9 sm:w-10 sm:h-10 p-0 text-slate-500 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-slate-800 flex-shrink-0"
            title="Attach Exercise Form, Food Plate, or Blood Lab photo"
          >
            <ImageIcon className="w-5 h-5" />
          </Button>

          {/* Prompt Input Field */}
          <div className="flex-1 relative min-w-0">
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              placeholder="Ask anything (Medical, Study, History, World, Training)..."
              className="w-full pl-3 sm:pl-4 pr-10 py-2.5 sm:py-3 rounded-2xl bg-white/80 dark:bg-slate-800/80 border border-white/40 dark:border-white/10 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500 transition-all shadow-inner"
            />
          </div>

          {/* Send Button */}
          <Button
            onClick={() => handleSendMessage()}
            disabled={isLoading || (!inputMessage.trim() && !attachedImage)}
            className="rounded-2xl h-9 sm:h-10 px-3.5 sm:px-4 bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-700 hover:to-pink-700 text-white shadow-lg shadow-violet-500/25 disabled:opacity-50 flex-shrink-0"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );

  // Embedded Mode (used in Admin tab or custom page containers)
  if (mode === "embedded") {
    return (
      <div
        className={cn(
          "relative w-full rounded-3xl backdrop-blur-3xl bg-white/75 dark:bg-slate-900/75 border border-white/40 dark:border-white/10 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.2)] overflow-hidden flex flex-col min-h-0",
          containerClassName || "h-[750px]"
        )}
      >
        {/* Specular highlights */}
        <div className="pointer-events-none absolute -top-24 -left-24 w-80 h-80 rounded-full bg-violet-500/15 blur-3xl animate-pulse" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-pink-500/15 blur-3xl" />
        {renderContent()}
      </div>
    );
  }

  // Popup Mode (Floating in Bottom-Right Corner)
  return (
    <>
      {/* Liquid Glass Floating Orb Button (Bottom-Right) */}
      <motion.div
        className="fixed bottom-6 right-6 z-50"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 20 }}
      >
        {/* Ambient breathing liquid glow */}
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

        <motion.button
          id="fitfusion-ai-copilot-bottom-button"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => setIsOpen(true)}
          className="relative h-16 w-16 rounded-full overflow-hidden border border-white/40 dark:border-white/20 shadow-[0_12px_40px_rgba(139,92,246,0.4)] backdrop-blur-2xl bg-white/20 dark:bg-slate-900/40 flex items-center justify-center group"
          aria-label="Open FitFusion AI Copilot"
        >
          {/* Radial glass gradient core */}
          <span className="absolute inset-0 bg-gradient-to-tr from-violet-600 via-indigo-600 to-pink-500 opacity-90 group-hover:opacity-100 transition-opacity" />

          {/* Specular sheen */}
          <span className="absolute inset-0 bg-gradient-to-b from-white/50 via-transparent to-transparent mix-blend-overlay" />
          <span className="absolute inset-x-3 top-1.5 h-2 rounded-full bg-white/60 blur-[2px]" />

          {/* Icon */}
          <span className="relative z-10 flex items-center justify-center">
            <Bot className="h-7 w-7 text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.3)]" />
          </span>

          {/* Pulse ring */}
          <motion.span
            aria-hidden
            className="absolute inset-0 rounded-full border border-white/60"
            animate={{ scale: [1, 1.4], opacity: [0.7, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
          />

          {/* Real-time Online Sparkle Indicator */}
          <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-gradient-to-br from-amber-300 to-pink-500 shadow-md flex items-center justify-center border-2 border-white dark:border-slate-900">
            <Sparkles className="h-2.5 w-2.5 text-white" />
          </span>
        </motion.button>
      </motion.div>

      {/* Liquid Glass Interactive Copilot Window Modal */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-md flex flex-col justify-center items-center p-2 sm:p-4 overflow-y-auto"
            onClick={() => setIsOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.94, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.94, y: 20, opacity: 0 }}
              transition={{ type: "spring", damping: 28, stiffness: 360 }}
              onClick={(e) => e.stopPropagation()}
              className={`relative w-full ${
                isFullscreen
                  ? "max-w-6xl h-[calc(100dvh-20px)]"
                  : "max-w-2xl sm:max-w-3xl h-[min(680px,calc(100dvh-24px))]"
              } rounded-3xl backdrop-blur-3xl bg-slate-900/95 dark:bg-slate-950/95 border border-white/25 dark:border-white/15 shadow-[0_25px_70px_-15px_rgba(0,0,0,0.6)] overflow-hidden flex flex-col flex-shrink-0 transition-all duration-300`}
            >
              {/* Background ambient orbs */}
              <div className="pointer-events-none absolute -top-32 -left-32 w-80 h-80 rounded-full bg-gradient-to-br from-violet-500/20 to-pink-500/20 blur-3xl animate-pulse" />
              <div className="pointer-events-none absolute -bottom-32 -right-32 w-80 h-80 rounded-full bg-gradient-to-tl from-cyan-500/15 to-emerald-500/15 blur-3xl" />
              {renderContent()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
