import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MainLayout } from "@/components/layout/main-layout";
import { useIsMobile } from "@/hooks/use-mobile";
import { ActivitySummary } from "@/components/activity-summary";
import { userProfile } from "@/data/user";
import { WelcomeHeader } from "@/components/dashboard/welcome-header";
import { ProfileHeader } from "@/components/profile-header";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Brain, Heart, TrendingUp, Shield, Sparkles, Dumbbell, Flame, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MobileNav } from "@/components/mobile-nav";

import { DailyTip } from "@/components/daily-tip";
import { TodaysWorkout } from "@/components/dashboard/todays-workout";
import { UpcomingWorkouts } from "@/components/dashboard/upcoming-workouts";
import { RecentActivitySection } from "@/components/dashboard/recent-activity-section";
import { FitfusionChatSection } from "@/components/dashboard/fitfusion-chat-section";
import { RescheduleDialog } from "@/components/dashboard/reschedule-dialog";
import { QuickActionsPanel } from "@/components/dashboard/quick-actions-panel";
import { HealthMetricsPanel } from "@/components/dashboard/health-metrics-panel";
import { AchievementNotifications } from "@/components/dashboard/achievement-notifications";
import { MotivationalQuotes } from "@/components/dashboard/motivational-quotes";
import { EnhancedNotifications } from "@/components/dashboard/enhanced-notifications";
import { DailyWorkouts } from "@/components/dashboard/daily-workouts";
import { WorkoutStreakWidget } from "@/components/dashboard/workout-streak-widget";
import { BiometricHUD } from "@/components/dashboard/biometric-hud";
import { HydrationEnergyTracker } from "@/components/dashboard/hydration-energy-tracker";
import { AdaptiveWorkoutEngine } from "@/components/dashboard/adaptive-workout-engine";
import { TodaysGoalsWidget } from "@/components/dashboard/todays-goals-widget";
import { PersonalRecordsWidget } from "@/components/dashboard/personal-records-widget";
import { QuickBoostWidget } from "@/components/dashboard/quick-boost-widget";
import { DailyChallengeWidget } from "@/components/dashboard/daily-challenge-widget";
import { MonthlySecurityScanWidget } from "@/components/home/monthly-security-scan-widget";
import { VitalityIndexWidget } from "@/components/dashboard/vitality-index-widget";
import { SmartwatchControlWidget } from "@/components/dashboard/smartwatch-control-widget";
import { MindfulMinuteWidget } from "@/components/dashboard/mindful-minute-widget";
import { AiDailyBriefingWidget } from "@/components/dashboard/ai-daily-briefing-widget";
import { HomeCommandCenter } from "@/components/home/home-command-center";
import { MobileAIAssistant } from "@/components/mobile/mobile-ai-assistant";
import { MobileSecurityCenter } from "@/components/mobile/mobile-security-center";

const scheduledWorkouts = [
  { id: "1", name: "AI-Powered HIIT", time: "07:00 AM", day: "Today", duration: "45 min", difficulty: "Intermediate", calories: 380 },
  { id: "2", name: "Smart Strength Training", time: "06:30 AM", day: "Tomorrow", duration: "50 min", difficulty: "Advanced", calories: 420 },
];

const Index = () => {
  const navigate = useNavigate();
  const [showReschedule, setShowReschedule] = useState(false);
  const [selectedWorkout, setSelectedWorkout] = useState<any>(null);
  const [scheduledDate, setScheduledDate] = useState<Date | undefined>(new Date());
  const [scheduledTime, setScheduledTime] = useState("07:00 AM");
  const [showMobileAI, setShowMobileAI] = useState(false);
  const [showMobileSecurity, setShowMobileSecurity] = useState(false);
  const isMobile = useIsMobile();

  useEffect(() => {
    const handleProfileUpdate = () => {
      // Trigger any necessary updates
    };
    window.addEventListener("profileUpdated", handleProfileUpdate);
    return () => {
      window.removeEventListener("profileUpdated", handleProfileUpdate);
    };
  }, []);

  const stagger = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
  };
  const fadeUp = {
    hidden: { y: 16, opacity: 0 },
    visible: { y: 0, opacity: 1, transition: { duration: 0.45, ease: "easeOut" as const } },
  };

  return (
    <MainLayout showFooter={false}>
      <div className="min-h-dvh bg-background pb-24 relative overflow-hidden">
        {/* Liquid Glass Ambient Canvas */}
        <div className="fixed inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-32 -right-32 w-96 h-96 bg-violet-600/10 dark:bg-violet-500/15 rounded-full blur-3xl animate-pulse" />
          <div className="absolute top-1/3 -left-32 w-80 h-80 bg-pink-500/10 dark:bg-pink-500/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-cyan-500/10 dark:bg-cyan-500/15 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "2s" }} />
        </div>

        <WelcomeHeader userName={userProfile.name} showCompactProfile={true} />

        <motion.div variants={fadeUp} initial="hidden" animate="visible" className="px-4 mt-4">
          <ProfileHeader />
        </motion.div>

        <motion.div variants={stagger} initial="hidden" animate="visible" className="space-y-5 relative z-10 mt-4">
          {/* Daily Motivation Quote */}
          <motion.div variants={fadeUp} className="px-4">
            <div className="rounded-3xl border border-white/40 dark:border-white/10 bg-white/70 dark:bg-slate-900/60 backdrop-blur-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-4 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-violet-500/10 rounded-full blur-2xl pointer-events-none" />
              <div className="flex items-start gap-3 relative z-10">
                <div className="p-2.5 bg-gradient-to-tr from-violet-600 to-pink-500 text-white rounded-2xl shrink-0 shadow-md shadow-violet-500/20">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-foreground italic">"The only bad workout is the one that didn't happen."</p>
                  <p className="text-xs text-muted-foreground mt-1 font-medium">— Daily Motivation · FitFusion AI</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* AI Daily Briefing — new v7.3 */}
          <motion.div variants={fadeUp} className="px-4">
            <AiDailyBriefingWidget />
          </motion.div>

          {/* Daily Command Center — quick logging, check-in, focus timer, planner */}
          <motion.div variants={fadeUp} className="px-4">
            <HomeCommandCenter />
          </motion.div>

          {/* Quick Start Workout */}
          <motion.div variants={fadeUp} className="px-4">
            <div className="rounded-3xl border border-white/40 dark:border-white/10 bg-gradient-to-r from-violet-500/10 via-pink-500/10 to-indigo-500/10 backdrop-blur-2xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] p-4.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-gradient-to-tr from-violet-600 to-pink-600 rounded-2xl shadow-md text-white">
                    <Zap className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-foreground">Quick Start</h2>
                    <p className="text-xs text-muted-foreground">Jump into a recommended workout</p>
                  </div>
                </div>
                <Button size="sm" onClick={() => navigate("/workouts?quick=true")} className="rounded-2xl h-9 px-4 text-xs bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-700 hover:to-pink-700 text-white shadow-md">
                  <Flame className="h-3.5 w-3.5 mr-1" />Start Now
                </Button>
              </div>
            </div>
          </motion.div>

          {/* Activity Summary */}
          <motion.div variants={fadeUp} className="px-4">
            <div className="rounded-3xl border border-white/40 dark:border-white/10 bg-white/70 dark:bg-slate-900/60 backdrop-blur-2xl shadow-[0_8px_30px_rgb(0,0,0,0.05)] overflow-hidden">
              <ActivitySummary
                workoutsCompleted={userProfile.stats.workoutsCompleted}
                streakDays={userProfile.stats.streakDays}
                caloriesBurned={userProfile.stats.caloriesBurned}
                avgHeartRate={userProfile.stats.avgHeartRate}
              />
            </div>
          </motion.div>

          {/* Smartwatch Control Hub — v7.1 */}
          <motion.div variants={fadeUp} className="px-4">
            <SmartwatchControlWidget />
          </motion.div>

          {/* Vitality Index — new in v7.0 */}
          <motion.div variants={fadeUp} className="px-4">
            <VitalityIndexWidget />
          </motion.div>

          {/* Daily Challenge — claim XP for daily targets */}
          <motion.div variants={fadeUp} className="px-4">
            <DailyChallengeWidget />
          </motion.div>

          {/* Today's Goals (Liquid Glass) */}
          <motion.div variants={fadeUp} className="px-4">
            <TodaysGoalsWidget />
          </motion.div>

          {/* Personal Records Showcase */}
          <motion.div variants={fadeUp} className="px-4">
            <PersonalRecordsWidget />
          </motion.div>

          {/* Monthly Security & Privacy Scan */}
          <motion.div variants={fadeUp} className="px-4">
            <MonthlySecurityScanWidget />
          </motion.div>

          {/* Quick Boost — 4 micro-actions for instant momentum */}
          <motion.div variants={fadeUp}>
            <QuickBoostWidget />
          </motion.div>



          {/* Weekly Summary Card */}
          <motion.div variants={fadeUp} className="px-4">
            <div className="rounded-2xl border border-border/20 bg-card/60 backdrop-blur-xl shadow-lg p-4">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="h-4 w-4 text-primary" />
                <h2 className="text-sm font-bold text-foreground">This Week</h2>
                <Badge className="ml-auto bg-accent/20 text-accent-foreground border-accent/30 text-[10px]">+12%</Badge>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="p-2.5 bg-muted/30 rounded-xl text-center">
                  <div className="text-lg font-bold text-foreground">4</div>
                  <div className="text-[10px] text-muted-foreground">Workouts</div>
                </div>
                <div className="p-2.5 bg-muted/30 rounded-xl text-center">
                  <div className="text-lg font-bold text-foreground">2.1k</div>
                  <div className="text-[10px] text-muted-foreground">Calories</div>
                </div>
                <div className="p-2.5 bg-muted/30 rounded-xl text-center">
                  <div className="text-lg font-bold text-foreground">128m</div>
                  <div className="text-[10px] text-muted-foreground">Active</div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* AI Banner */}
          <motion.div variants={fadeUp} className="px-4">
            <div className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-primary via-primary/80 to-accent-foreground p-5 shadow-lg">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/90 to-primary/60" />
              <div className="relative z-10 text-primary-foreground">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="h-5 w-5" />
                  <Badge className="bg-primary-foreground/20 text-primary-foreground border-primary-foreground/30 text-xs">
                    AI POWERED
                  </Badge>
                </div>
                <h2 className="text-lg font-bold mb-1">Next-Gen Fitness</h2>
                <p className="text-primary-foreground/80 text-sm mb-3">AI coaching, biometrics & personalized plans</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    { icon: Brain, label: "AI Coach" },
                    { icon: Heart, label: "Biometric Sync" },
                    { icon: TrendingUp, label: "Analytics" },
                    { icon: Shield, label: "Privacy First" },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center gap-1.5 text-primary-foreground/90">
                      <item.icon className="h-3.5 w-3.5" />
                      <span>{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>

          {/* Biometric HUD */}
          <motion.div variants={fadeUp} className="px-4">
            <BiometricHUD />
          </motion.div>

          {/* Adaptive Engine + Hydration */}
          <motion.div variants={fadeUp} className="px-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <AdaptiveWorkoutEngine />
              <HydrationEnergyTracker />
            </div>
          </motion.div>

          {/* Daily Workouts */}
          <motion.div variants={fadeUp} className="px-4">
            <DailyWorkouts />
          </motion.div>

          {/* Workout Streak */}
          <motion.div variants={fadeUp} className="px-4">
            <WorkoutStreakWidget />
          </motion.div>

          {/* Quick Actions */}
          <motion.div variants={fadeUp}>
            <QuickActionsPanel />
          </motion.div>

          {/* Today's Workout */}
          <motion.div variants={fadeUp}>
            <TodaysWorkout workouts={scheduledWorkouts} onReschedule={(w: any) => { setSelectedWorkout(w); setShowReschedule(true); }} />
          </motion.div>

          {/* Metrics + Weather */}
          <motion.div variants={fadeUp} className="px-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <HealthMetricsPanel />
              <MotivationalQuotes />
            </div>
          </motion.div>

          {/* Mindful Minute - Breathing */}
          <motion.div variants={fadeUp} className="px-4">
            <MindfulMinuteWidget />
          </motion.div>

          {/* Notifications */}
          <motion.div variants={fadeUp} className="px-4">
            <EnhancedNotifications />
          </motion.div>

          {/* Achievements */}
          <motion.div variants={fadeUp} className="px-4">
            <AchievementNotifications />
          </motion.div>

          {/* Upcoming Workouts */}
          <motion.div variants={fadeUp}>
            <UpcomingWorkouts workouts={scheduledWorkouts} />
          </motion.div>

          {/* Chat Section */}
          <motion.div variants={fadeUp}>
            <FitfusionChatSection />
          </motion.div>

          {/* Recent Activity */}
          <motion.div variants={fadeUp}>
            <RecentActivitySection />
          </motion.div>

          {/* Daily Tip */}
          <motion.div variants={fadeUp} className="px-4 mb-20">
            <DailyTip />
          </motion.div>
        </motion.div>

        <RescheduleDialog
          isOpen={showReschedule}
          onClose={() => setShowReschedule(false)}
          workout={selectedWorkout}
          scheduledDate={scheduledDate}
          onDateChange={setScheduledDate}
          scheduledTime={scheduledTime}
          onTimeChange={setScheduledTime}
        />

        {isMobile && (
          <>
            <MobileAIAssistant isOpen={showMobileAI} onClose={() => setShowMobileAI(false)} />
            <MobileSecurityCenter isOpen={showMobileSecurity} onClose={() => setShowMobileSecurity(false)} />
          </>
        )}
        <MobileNav />
      </div>
    </MainLayout>
  );
};

export default Index;
