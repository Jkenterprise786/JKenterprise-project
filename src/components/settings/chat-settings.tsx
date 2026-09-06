import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Bot,
  MessageSquare,
  Sparkles,
  Zap,
  Volume2,
  Lock,
  Trash2,
  Download,
  Brain,
  Shield,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { Textarea } from "@/components/ui/textarea";

interface StudioChatConfig {
  aiPersona: "scientist" | "sergeant" | "zen" | "partner";
  temperature: number;
  streamingEnabled: boolean;
  contextMemoryDepth: "5" | "15" | "30";
  voiceEngine: "browser" | "neural" | "off";
  voiceSpeed: number;
  autoLogWorkouts: boolean;
  biometricGrounding: boolean;
  encryption: boolean;
  readReceipts: boolean;
  typingIndicators: boolean;
  systemPromptAddendum: string;
}

const DEFAULT_CHAT_CONFIG: StudioChatConfig = {
  aiPersona: "scientist",
  temperature: 0.7,
  streamingEnabled: true,
  contextMemoryDepth: "15",
  voiceEngine: "neural",
  voiceSpeed: 1.0,
  autoLogWorkouts: true,
  biometricGrounding: true,
  encryption: true,
  readReceipts: true,
  typingIndicators: true,
  systemPromptAddendum: "",
};

export function ChatSettingsPanel() {
  const { toast } = useToast();

  const [config, setConfig] = useState<StudioChatConfig>(() => {
    try {
      const saved = localStorage.getItem("fitfusion-chat-studio-settings");
      return saved ? { ...DEFAULT_CHAT_CONFIG, ...JSON.parse(saved) } : DEFAULT_CHAT_CONFIG;
    } catch {
      return DEFAULT_CHAT_CONFIG;
    }
  });

  // Auto persist
  useEffect(() => {
    try {
      localStorage.setItem("fitfusion-chat-studio-settings", JSON.stringify(config));
    } catch (e) {
      console.warn("Failed to persist chat settings:", e);
    }
  }, [config]);

  const updateConfig = <K extends keyof StudioChatConfig>(key: K, value: StudioChatConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const handleClearChatHistory = () => {
    try {
      localStorage.removeItem("fitfusion-chat-history");
      localStorage.removeItem("fitfusion-ai-conversation");
      toast({
        title: "Chat History Purged",
        description: "All past conversation sessions have been wiped from local cache.",
      });
    } catch {
      toast({
        title: "Error",
        description: "Failed to clear chat memory.",
        variant: "destructive",
      });
    }
  };

  const handleExportChatLogs = () => {
    try {
      const history = localStorage.getItem("fitfusion-chat-history") || "[]";
      const blob = new Blob([history], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `fitfusion-coach-session-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast({
        title: "Dossier Exported",
        description: "Your chat session transcripts have been downloaded.",
      });
    } catch {
      toast({
        title: "Export Failed",
        description: "Could not compile chat session logs.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* AI Coach Persona & Engine */}
      <Card className="border-border/50 bg-card/60 backdrop-blur-xl">
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-orange-500/10 text-orange-500">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg">AI Coach Personality & Model Specs</CardTitle>
              <CardDescription>Tailor how Gemini responds to training queries</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">Active Coach Persona</Label>
              <Select
                value={config.aiPersona}
                onValueChange={(val: any) => updateConfig("aiPersona", val)}
              >
                <SelectTrigger className="mt-1.5 h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="scientist">Dr. Alex · Sports Biomechanist (Analytical & Precise)</SelectItem>
                  <SelectItem value="sergeant">Sgt. Stone · Tough Love Drill Instructor (High Energy)</SelectItem>
                  <SelectItem value="zen">Maya · Mindfulness & Longevity Guru (Calm & Restorative)</SelectItem>
                  <SelectItem value="partner">Sam · Gym Bro & Hype Partner (Supportive & Relatable)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs text-muted-foreground">Voice Engine</Label>
              <Select
                value={config.voiceEngine}
                onValueChange={(val: any) => updateConfig("voiceEngine", val)}
              >
                <SelectTrigger className="mt-1.5 h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="neural">FitFusion Neural Studio (Ultra-realistic speech)</SelectItem>
                  <SelectItem value="browser">Native Web Speech API</SelectItem>
                  <SelectItem value="off">Mute / Text Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Response Creativity (Temperature: {config.temperature.toFixed(2)})</span>
              <span className="font-semibold text-primary">
                {config.temperature < 0.4 ? "Strict & Deterministic" : config.temperature < 0.8 ? "Balanced Training Coach" : "Creative & Exploratory"}
              </span>
            </div>
            <Slider
              value={[config.temperature]}
              min={0.1}
              max={1.0}
              step={0.05}
              onValueChange={([val]) => updateConfig("temperature", val)}
              className="py-1"
            />
          </div>

          <div className="space-y-2 pt-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Speech Pace ({config.voiceSpeed.toFixed(1)}x)</span>
              <span className="font-semibold">{config.voiceSpeed === 1.0 ? "Normal Cadence" : `${config.voiceSpeed}x Speed`}</span>
            </div>
            <Slider
              value={[config.voiceSpeed]}
              min={0.7}
              max={1.5}
              step={0.1}
              onValueChange={([val]) => updateConfig("voiceSpeed", val)}
              className="py-1"
            />
          </div>

          <div>
            <Label className="text-xs text-muted-foreground">Custom Coach Instructions (System Directive)</Label>
            <Textarea
              placeholder="e.g., 'Focus heavily on kettlebell progressions and avoid recommending heavy barbell squats due to lower back sensitivity.'"
              value={config.systemPromptAddendum}
              onChange={(e) => updateConfig("systemPromptAddendum", e.target.value)}
              className="mt-1.5 text-xs h-20 resize-none bg-background/50"
            />
          </div>
        </CardContent>
      </Card>

      {/* Intelligence & Data Grounding */}
      <Card className="border-border/50 bg-card/60 backdrop-blur-xl">
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-500">
              <Brain className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg">Telemetry Grounding & Memory</CardTitle>
              <CardDescription>How the coach leverages your live workout telemetry</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border/40">
            <div>
              <p className="font-medium text-sm">Biometric Telemetry Grounding</p>
              <p className="text-xs text-muted-foreground">Injects heart rate, recovery score, and today&apos;s exercises into prompts</p>
            </div>
            <Switch
              checked={config.biometricGrounding}
              onCheckedChange={(checked) => updateConfig("biometricGrounding", checked)}
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border/40">
            <div>
              <p className="font-medium text-sm">Auto-Log Workouts via Chat</p>
              <p className="text-xs text-muted-foreground">Allow AI to directly commit sets, reps, and weights to workout logs</p>
            </div>
            <Switch
              checked={config.autoLogWorkouts}
              onCheckedChange={(checked) => updateConfig("autoLogWorkouts", checked)}
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border/40">
            <div>
              <p className="font-medium text-sm">Real-Time Streaming Output</p>
              <p className="text-xs text-muted-foreground">Stream tokens live as Gemini generates advice</p>
            </div>
            <Switch
              checked={config.streamingEnabled}
              onCheckedChange={(checked) => updateConfig("streamingEnabled", checked)}
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border/40">
            <div>
              <p className="font-medium text-sm">Conversation Memory Horizon</p>
              <p className="text-xs text-muted-foreground">Number of previous exchanges remembered by coach</p>
            </div>
            <Select
              value={config.contextMemoryDepth}
              onValueChange={(val: any) => updateConfig("contextMemoryDepth", val)}
            >
              <SelectTrigger className="w-32 h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="5">Short (5 msgs)</SelectItem>
                <SelectItem value="15">Optimal (15 msgs)</SelectItem>
                <SelectItem value="30">Deep (30 msgs)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Chat Session Management & Privacy */}
      <Card className="border-border/50 bg-card/60 backdrop-blur-xl">
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg">Data Storage & Session Archive</CardTitle>
              <CardDescription>Export transcripts or securely purge coach memory</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-xl bg-muted/30 border border-border/40">
            <div>
              <p className="font-medium text-sm">Export Coaching Transcripts</p>
              <p className="text-xs text-muted-foreground">Save your AI training recommendations as a JSON archive</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportChatLogs}
              className="gap-1.5 text-xs rounded-xl shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Download Transcript
            </Button>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20">
            <div>
              <p className="font-medium text-sm text-red-600 dark:text-red-400">Purge Cached Conversation</p>
              <p className="text-xs text-muted-foreground">Erase active thread memory and reset prompt context</p>
            </div>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleClearChatHistory}
              className="gap-1.5 text-xs rounded-xl shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Purge History
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Footer */}
      <div className="flex items-center justify-between pt-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setConfig(DEFAULT_CHAT_CONFIG);
            toast({
              title: "Coach Studio Reset",
              description: "Default AI persona and streaming parameters restored.",
            });
          }}
          className="text-xs text-muted-foreground"
        >
          Reset to Defaults
        </Button>
        <Button
          size="sm"
          onClick={() => {
            localStorage.setItem("fitfusion-chat-studio-settings", JSON.stringify(config));
            toast({
              title: "Studio Settings Saved",
              description: "AI Coach configuration updated successfully.",
            });
          }}
          className="rounded-xl bg-primary text-primary-foreground text-xs gap-1.5"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Save AI Studio Settings
        </Button>
      </div>
    </div>
  );
}
