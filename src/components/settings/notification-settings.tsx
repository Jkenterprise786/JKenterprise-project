import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Bell,
  Mail,
  Smartphone,
  Trophy,
  Calendar,
  MessageSquare,
  Zap,
  Clock,
  Droplets,
  Flame,
  Volume2,
  Vibrate,
  Moon,
  Sparkles,
  CheckCircle2,
  Play,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface NotificationConfig {
  push: boolean;
  email: boolean;
  workoutReminders: boolean;
  preferredWorkoutTime: string;
  achievements: boolean;
  social: boolean;
  messages: boolean;
  progress: boolean;
  challenges: boolean;
  reminderTime: string;
  hydrationAlerts: boolean;
  hydrationInterval: string;
  streakSaver: boolean;
  aiVoiceCoaching: boolean;
  recoveryAlerts: boolean;
  weeklyDigest: boolean;
  hapticPattern: "gentle" | "crisp" | "double" | "energetic";
  quietHours: {
    enabled: boolean;
    start: string;
    end: string;
  };
  frequency: string;
}

const DEFAULT_CONFIG: NotificationConfig = {
  push: true,
  email: true,
  workoutReminders: true,
  preferredWorkoutTime: "17:30",
  achievements: true,
  social: false,
  messages: true,
  progress: true,
  challenges: true,
  reminderTime: "30",
  hydrationAlerts: true,
  hydrationInterval: "60",
  streakSaver: true,
  aiVoiceCoaching: true,
  recoveryAlerts: true,
  weeklyDigest: true,
  hapticPattern: "crisp",
  quietHours: {
    enabled: false,
    start: "22:00",
    end: "07:00",
  },
  frequency: "realtime",
};

export function NotificationSettings() {
  const { toast } = useToast();

  const [config, setConfig] = useState<NotificationConfig>(() => {
    try {
      const saved = localStorage.getItem("fitfusion-notification-settings");
      return saved ? { ...DEFAULT_CONFIG, ...JSON.parse(saved) } : DEFAULT_CONFIG;
    } catch {
      return DEFAULT_CONFIG;
    }
  });

  const [testNotificationActive, setTestNotificationActive] = useState(false);

  // Auto-persist changes
  useEffect(() => {
    try {
      localStorage.setItem("fitfusion-notification-settings", JSON.stringify(config));
    } catch (e) {
      console.warn("Failed to persist notification settings:", e);
    }
  }, [config]);

  const updateConfig = <K extends keyof NotificationConfig>(key: K, value: NotificationConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const requestNotificationPermission = async () => {
    if ("Notification" in window) {
      try {
        const permission = await Notification.requestPermission();
        if (permission === "granted") {
          toast({
            title: "Notifications Enabled",
            description: "Browser push notifications are now active.",
          });
          updateConfig("push", true);
        } else {
          toast({
            title: "Permission Blocked",
            description: "Please allow notifications in your browser permission bar.",
            variant: "destructive",
          });
          updateConfig("push", false);
        }
      } catch (e) {
        console.error("Notification permission error:", e);
      }
    } else {
      toast({
        title: "Notification API Unavailable",
        description: "Browser push notifications are not supported in this frame.",
      });
    }
  };

  const handleTestNotification = () => {
    setTestNotificationActive(true);

    // Try native vibration if available
    if (navigator.vibrate) {
      if (config.hapticPattern === "double") {
        navigator.vibrate([100, 50, 100]);
      } else if (config.hapticPattern === "energetic") {
        navigator.vibrate([150, 100, 200]);
      } else {
        navigator.vibrate(100);
      }
    }

    // Try native browser notification
    if ("Notification" in window && Notification.permission === "granted") {
      try {
        new Notification("FitFusion Coach", {
          body: "Time for your afternoon workout! Stay hydrated and keep your streak alive.",
          icon: "/favicon.ico",
        });
      } catch {
        /* ignore */
      }
    }

    toast({
      title: "Test Alert Dispatched",
      description: "Haptic pulse and notification sent according to your current preferences.",
    });

    setTimeout(() => {
      setTestNotificationActive(false);
    }, 4000);
  };

  return (
    <div className="space-y-6">
      {/* Test Alert Banner */}
      {testNotificationActive && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-primary/20 border border-amber-500/30 backdrop-blur-xl animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-500">
              <Bell className="h-5 w-5 animate-bounce" />
            </div>
            <div>
              <p className="font-semibold text-sm">FitFusion AI Push Alert</p>
              <p className="text-xs text-muted-foreground">
                Workout Session Scheduled for {config.preferredWorkoutTime} · Rest interval: 90s · Hydration goal: 2.5L
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Delivery Channels */}
      <Card className="border-border/50 bg-card/60 backdrop-blur-xl">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-primary/10 text-primary">
                <Bell className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-lg">Delivery Channels</CardTitle>
                <CardDescription>Select which endpoints receive real-time alerts</CardDescription>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleTestNotification}
              className="gap-1.5 text-xs rounded-xl"
            >
              <Play className="h-3.5 w-3.5 text-primary" />
              Test Alert
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border/40">
            <div className="flex items-center gap-3">
              <Smartphone className="h-4 w-4 text-primary" />
              <div>
                <p className="font-medium text-sm">Push Notifications</p>
                <p className="text-xs text-muted-foreground">Receive real-time banners and haptics on this device</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {config.push && <Badge variant="secondary" className="text-[10px] bg-emerald-500/10 text-emerald-500">Active</Badge>}
              <Switch
                checked={config.push}
                onCheckedChange={(checked) => {
                  if (checked) {
                    requestNotificationPermission();
                  } else {
                    updateConfig("push", false);
                  }
                }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border/40">
            <div className="flex items-center gap-3">
              <Mail className="h-4 w-4 text-primary" />
              <div>
                <p className="font-medium text-sm">Email Digests</p>
                <p className="text-xs text-muted-foreground">Receive weekly performance summaries and milestone certificates</p>
              </div>
            </div>
            <Switch
              checked={config.email}
              onCheckedChange={(checked) => updateConfig("email", checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Smart Fitness Reminders */}
      <Card className="border-border/50 bg-card/60 backdrop-blur-xl">
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg">Smart Training & Bio-Alerts</CardTitle>
              <CardDescription>Configured for optimum athletic performance and recovery</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Workout Reminders */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border/40">
            <div className="flex items-center gap-3">
              <Calendar className="h-4 w-4 text-amber-500" />
              <div>
                <p className="font-medium text-sm">Daily Workout Alarm</p>
                <p className="text-xs text-muted-foreground">Prompt before scheduled session time</p>
              </div>
            </div>
            <Switch
              checked={config.workoutReminders}
              onCheckedChange={(checked) => updateConfig("workoutReminders", checked)}
            />
          </div>

          {config.workoutReminders && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-4 border-l-2 border-primary/30">
              <div>
                <Label className="text-xs text-muted-foreground">Preferred Workout Time</Label>
                <Input
                  type="time"
                  value={config.preferredWorkoutTime}
                  onChange={(e) => updateConfig("preferredWorkoutTime", e.target.value)}
                  className="mt-1 h-9 text-xs"
                />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Notice Lead Time</Label>
                <Select
                  value={config.reminderTime}
                  onValueChange={(val) => updateConfig("reminderTime", val)}
                >
                  <SelectTrigger className="mt-1 h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="15">15 minutes prior</SelectItem>
                    <SelectItem value="30">30 minutes prior</SelectItem>
                    <SelectItem value="60">1 hour prior</SelectItem>
                    <SelectItem value="120">2 hours prior</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {/* Hydration Reminder */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border/40">
            <div className="flex items-center gap-3">
              <Droplets className="h-4 w-4 text-cyan-500" />
              <div>
                <p className="font-medium text-sm">Hydration Water Alerts</p>
                <p className="text-xs text-muted-foreground">Drink reminders during workout & throughout the day</p>
              </div>
            </div>
            <Switch
              checked={config.hydrationAlerts}
              onCheckedChange={(checked) => updateConfig("hydrationAlerts", checked)}
            />
          </div>

          {config.hydrationAlerts && (
            <div className="pl-4 border-l-2 border-cyan-500/30">
              <Label className="text-xs text-muted-foreground">Hydration Interval</Label>
              <Select
                value={config.hydrationInterval}
                onValueChange={(val) => updateConfig("hydrationInterval", val)}
              >
                <SelectTrigger className="mt-1 h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">Every 30 minutes</SelectItem>
                  <SelectItem value="60">Every 1 hour (Recommended)</SelectItem>
                  <SelectItem value="90">Every 90 minutes</SelectItem>
                  <SelectItem value="120">Every 2 hours</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Streak Saver */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border/40">
            <div className="flex items-center gap-3">
              <Flame className="h-4 w-4 text-orange-500" />
              <div>
                <p className="font-medium text-sm">Streak Saver Emergency Prompt</p>
                <p className="text-xs text-muted-foreground">Alert 2 hours before midnight if daily activity is unlogged</p>
              </div>
            </div>
            <Switch
              checked={config.streakSaver}
              onCheckedChange={(checked) => updateConfig("streakSaver", checked)}
            />
          </div>

          {/* AI Voice Coaching */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border/40">
            <div className="flex items-center gap-3">
              <Sparkles className="h-4 w-4 text-purple-500" />
              <div>
                <p className="font-medium text-sm">AI Form Voice Coaching Cues</p>
                <p className="text-xs text-muted-foreground">Spoken audio feedback when rep form deviates</p>
              </div>
            </div>
            <Switch
              checked={config.aiVoiceCoaching}
              onCheckedChange={(checked) => updateConfig("aiVoiceCoaching", checked)}
            />
          </div>

          {/* Recovery & Bedtime Sleep */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border/40">
            <div className="flex items-center gap-3">
              <Moon className="h-4 w-4 text-indigo-500" />
              <div>
                <p className="font-medium text-sm">Sleep & Muscle Recovery Alert</p>
                <p className="text-xs text-muted-foreground">Wind-down notification for 8-hour hypertrophy recovery</p>
              </div>
            </div>
            <Switch
              checked={config.recoveryAlerts}
              onCheckedChange={(checked) => updateConfig("recoveryAlerts", checked)}
            />
          </div>

          {/* Achievements */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border/40">
            <div className="flex items-center gap-3">
              <Trophy className="h-4 w-4 text-yellow-500" />
              <div>
                <p className="font-medium text-sm">PR & Achievement Badges</p>
                <p className="text-xs text-muted-foreground">Instant celebrations when you break personal records</p>
              </div>
            </div>
            <Switch
              checked={config.achievements}
              onCheckedChange={(checked) => updateConfig("achievements", checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Haptics & Quiet Hours */}
      <Card className="border-border/50 bg-card/60 backdrop-blur-xl">
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-violet-500/10 text-violet-500">
              <Vibrate className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg">Haptics & Quiet Hours</CardTitle>
              <CardDescription>Control vibration feedback and bedtime silence windows</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-xs text-muted-foreground">Haptic Feedback Style</Label>
            <Select
              value={config.hapticPattern}
              onValueChange={(val: any) => updateConfig("hapticPattern", val)}
            >
              <SelectTrigger className="mt-1 h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="gentle">Gentle · Subtle tick</SelectItem>
                <SelectItem value="crisp">Crisp · Standard sports pulse</SelectItem>
                <SelectItem value="double">Double-Beat · High-contrast pulse</SelectItem>
                <SelectItem value="energetic">Energetic · Maximum workout tactile</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border/40">
            <div>
              <Label className="text-sm font-medium">Quiet Hours (Do Not Disturb)</Label>
              <p className="text-xs text-muted-foreground">Suppress all fitness notifications during your rest hours</p>
            </div>
            <Switch
              checked={config.quietHours.enabled}
              onCheckedChange={(checked) =>
                setConfig((prev) => ({
                  ...prev,
                  quietHours: { ...prev.quietHours, enabled: checked },
                }))
              }
            />
          </div>

          {config.quietHours.enabled && (
            <div className="grid grid-cols-2 gap-3 pl-4 border-l-2 border-violet-500/30">
              <div>
                <Label className="text-xs text-muted-foreground">Silence Starts</Label>
                <Input
                  type="time"
                  value={config.quietHours.start}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      quietHours: { ...prev.quietHours, start: e.target.value },
                    }))
                  }
                  className="mt-1 h-9 text-xs"
                />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Silence Ends</Label>
                <Input
                  type="time"
                  value={config.quietHours.end}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      quietHours: { ...prev.quietHours, end: e.target.value },
                    }))
                  }
                  className="mt-1 h-9 text-xs"
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Action footer */}
      <div className="flex items-center justify-between pt-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setConfig(DEFAULT_CONFIG);
            toast({
              title: "Restored to Defaults",
              description: "Standard athletic notification preferences have been loaded.",
            });
          }}
          className="text-xs text-muted-foreground"
        >
          Reset to Defaults
        </Button>
        <Button
          size="sm"
          onClick={() => {
            localStorage.setItem("fitfusion-notification-settings", JSON.stringify(config));
            toast({
              title: "Preferences Saved",
              description: "All notification and alert configurations are synchronized.",
            });
          }}
          className="rounded-xl bg-primary text-primary-foreground text-xs gap-1.5"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Save Preferences
        </Button>
      </div>
    </div>
  );
}
