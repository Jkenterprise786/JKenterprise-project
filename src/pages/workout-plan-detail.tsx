import React, { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation, Link } from "react-router-dom";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Dumbbell,
  CheckCircle2,
  Play,
  Flame,
  Star,
  Users,
  Award,
  Sparkles,
  Info,
  Apple,
  Share2,
  BookmarkCheck,
  ChevronRight,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { getDetailedWorkoutPlan, DetailedWorkoutPlan, PlanDaySchedule } from "@/data/workout-plans-data";
import { provideFeedback } from "@/utils/feedback-utils";

export default function WorkoutPlanDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  const isPreviewRoute = location.pathname.endsWith("/preview");
  const planId = id || "plan-4";
  const plan: DetailedWorkoutPlan = getDetailedWorkoutPlan(planId);

  const [selectedWeek, setSelectedWeek] = useState<number>(1);
  const [isEnrolled, setIsEnrolled] = useState<boolean>(false);
  const [completedDays, setCompletedDays] = useState<Record<string, boolean>>({});

  // Load enrollment and progress from localStorage
  useEffect(() => {
    try {
      const activePlans = JSON.parse(localStorage.getItem("fitfusion_active_plans") || "{}");
      if (activePlans[planId]) {
        setIsEnrolled(true);
      }
      const progress = JSON.parse(localStorage.getItem(`fitfusion_plan_progress_${planId}`) || "{}");
      setCompletedDays(progress);
    } catch {
      // fallback
    }
  }, [planId]);

  const handleEnrollToggle = async () => {
    await provideFeedback("button-press", "success");
    const newEnrolled = !isEnrolled;
    setIsEnrolled(newEnrolled);

    try {
      const activePlans = JSON.parse(localStorage.getItem("fitfusion_active_plans") || "{}");
      if (newEnrolled) {
        activePlans[planId] = {
          enrolledAt: new Date().toISOString(),
          planName: plan.name,
          currentWeek: 1,
        };
        toast({
          title: "🎉 Plan Activated!",
          description: `You are now enrolled in ${plan.name}. Let's crush your goals!`,
        });
      } else {
        delete activePlans[planId];
        toast({
          title: "Plan Unenrolled",
          description: `Removed ${plan.name} from your active training programs.`,
        });
      }
      localStorage.setItem("fitfusion_active_plans", JSON.stringify(activePlans));
    } catch {
      // ignore storage error
    }
  };

  const toggleDayCompletion = async (weekNum: number, dayNum: number) => {
    const key = `w${weekNum}_d${dayNum}`;
    const newCompleted = { ...completedDays, [key]: !completedDays[key] };
    setCompletedDays(newCompleted);

    try {
      localStorage.setItem(`fitfusion_plan_progress_${planId}`, JSON.stringify(newCompleted));
    } catch {
      // ignore
    }

    if (!completedDays[key]) {
      await provideFeedback("achievement", "success");
      toast({
        title: "Day Completed! 💪",
        description: `Great job finishing Day ${dayNum} of Week ${weekNum}!`,
      });
    }
  };

  const currentWeekData = plan.weeks.find((w) => w.weekNumber === selectedWeek) || plan.weeks[0];

  // Calculate overall plan completion
  const totalDaysInPlan = plan.weeks.reduce((acc, w) => acc + w.days.filter((d) => d.type === "workout").length, 0) || 1;
  const completedWorkoutCount = Object.keys(completedDays).filter((k) => completedDays[k]).length;
  const completionPercentage = Math.min(100, Math.round((completedWorkoutCount / totalDaysInPlan) * 100));

  const levelBadgeColors = {
    beginner: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    intermediate: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    advanced: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
  };

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-6 max-w-6xl space-y-6">
        {/* Navigation Breadcrumb & Back */}
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/workout-plans")}
            className="gap-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to All Plans
          </Button>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (navigator.share) {
                  navigator.share({
                    title: plan.name,
                    text: plan.tagline,
                    url: window.location.href,
                  });
                } else {
                  navigator.clipboard.writeText(window.location.href);
                  toast({
                    title: "Link Copied!",
                    description: "Plan link copied to clipboard.",
                  });
                }
              }}
              className="gap-1.5 text-xs"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share
            </Button>
          </div>
        </div>

        {/* Hero Plan Header Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-card via-card/90 to-primary/10 border border-border p-6 md:p-8 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className={`font-semibold capitalize ${levelBadgeColors[plan.level]}`}>
                  {plan.level}
                </Badge>
                <Badge variant="secondary" className="font-medium">
                  {plan.category}
                </Badge>
                {isPreviewRoute && (
                  <Badge className="bg-primary text-primary-foreground">
                    <Sparkles className="h-3 w-3 mr-1" />
                    Preview Mode
                  </Badge>
                )}
                <div className="flex items-center text-xs font-semibold text-amber-500 gap-1 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20">
                  <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                  <span>{plan.rating}</span>
                  <span className="text-muted-foreground font-normal">({plan.reviewCount} reviews)</span>
                </div>
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground tracking-tight">
                {plan.name}
              </h1>
              <p className="text-base text-primary/90 font-medium">{plan.tagline}</p>
              <p className="text-sm text-muted-foreground leading-relaxed">{plan.description}</p>

              {/* Quick Metrics Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
                <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-background/60 border border-border/60">
                  <Calendar className="h-5 w-5 text-primary shrink-0" />
                  <div>
                    <p className="text-[11px] text-muted-foreground uppercase font-semibold">Duration</p>
                    <p className="text-sm font-bold text-foreground">{plan.duration} Weeks</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-background/60 border border-border/60">
                  <Dumbbell className="h-5 w-5 text-primary shrink-0" />
                  <div>
                    <p className="text-[11px] text-muted-foreground uppercase font-semibold">Frequency</p>
                    <p className="text-sm font-bold text-foreground">{plan.workoutsPerWeek}x / Week</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-background/60 border border-border/60">
                  <Flame className="h-5 w-5 text-amber-500 shrink-0" />
                  <div>
                    <p className="text-[11px] text-muted-foreground uppercase font-semibold">Weekly Burn</p>
                    <p className="text-sm font-bold text-foreground">~{plan.caloriesBurnEstimateWeekly} kcal</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-background/60 border border-border/60">
                  <Users className="h-5 w-5 text-blue-500 shrink-0" />
                  <div>
                    <p className="text-[11px] text-muted-foreground uppercase font-semibold">Popularity</p>
                    <p className="text-sm font-bold text-foreground">{plan.popularity}% Match</p>
                  </div>
                </div>
              </div>
            </div>

            {/* CTA Card */}
            <div className="lg:w-72 shrink-0 bg-background/80 backdrop-blur-sm border border-border rounded-xl p-5 flex flex-col justify-between gap-4 shadow-sm">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground font-medium">Program Status</span>
                  <Badge variant={isEnrolled ? "default" : "outline"} className="text-[11px]">
                    {isEnrolled ? "Enrolled & Active" : "Not Started"}
                  </Badge>
                </div>

                {isEnrolled && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Overall Progress</span>
                      <span className="font-bold text-primary">{completionPercentage}%</span>
                    </div>
                    <Progress value={completionPercentage} className="h-2" />
                    <p className="text-[10px] text-muted-foreground">
                      {completedWorkoutCount} of {totalDaysInPlan} workouts logged
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Button
                  className={`w-full font-semibold shadow-md ${
                    isEnrolled
                      ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                      : "bg-primary hover:bg-primary/90 text-primary-foreground"
                  }`}
                  onClick={handleEnrollToggle}
                >
                  {isEnrolled ? (
                    <>
                      <BookmarkCheck className="h-4 w-4 mr-2" />
                      Active in My Plans
                    </>
                  ) : (
                    <>
                      <Zap className="h-4 w-4 mr-2" />
                      Start This Program
                    </>
                  )}
                </Button>

                {isPreviewRoute ? (
                  <Button
                    variant="outline"
                    className="w-full text-xs"
                    asChild
                  >
                    <Link to={`/workout-plan/${plan.id}`}>
                      Full Interactive View
                    </Link>
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    className="w-full text-xs"
                    asChild
                  >
                    <Link to={`/workout-plan/${plan.id}/preview`}>
                      <Sparkles className="h-3.5 w-3.5 mr-1.5 text-primary" />
                      Quick Preview Mode
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Layout: Syllabus on Left, Metadata & Coach on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Cols: Interactive Syllabus and Schedule */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader className="pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-xl flex items-center gap-2">
                      <Calendar className="h-5 w-5 text-primary" />
                      Training Syllabus & Weekly Schedule
                    </CardTitle>
                    <CardDescription>
                      Week-by-week progressive training breakdown
                    </CardDescription>
                  </div>

                  {/* Week Selector Pills */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {plan.weeks.map((w) => (
                      <Button
                        key={w.weekNumber}
                        size="sm"
                        variant={selectedWeek === w.weekNumber ? "default" : "outline"}
                        onClick={() => setSelectedWeek(w.weekNumber)}
                        className="h-8 text-xs font-semibold px-3 shrink-0"
                      >
                        Week {w.weekNumber}
                      </Button>
                    ))}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Selected Week Header Banner */}
                <div className="p-4 rounded-xl bg-muted/50 border border-border space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-primary uppercase tracking-wider">
                      {currentWeekData.phaseName}
                    </span>
                    <Badge variant="secondary" className="text-[10px]">
                      {currentWeekData.focus}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{currentWeekData.summary}</p>
                </div>

                {/* Day-by-Day Schedule List */}
                <div className="space-y-3">
                  {currentWeekData.days.map((day) => {
                    const progressKey = `w${selectedWeek}_d${day.day}`;
                    const isDone = !!completedDays[progressKey];

                    return (
                      <div
                        key={day.day}
                        className={`rounded-xl border transition-all duration-200 p-4 ${
                          isDone
                            ? "bg-emerald-500/5 border-emerald-500/30"
                            : day.type === "rest"
                            ? "bg-muted/30 border-dashed border-border"
                            : "bg-card border-border hover:border-primary/40 shadow-xs"
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <button
                              type="button"
                              onClick={() => toggleDayCompletion(selectedWeek, day.day)}
                              className={`mt-0.5 h-6 w-6 rounded-full flex items-center justify-center transition-colors shrink-0 ${
                                isDone
                                  ? "bg-emerald-600 text-white"
                                  : "border-2 border-muted-foreground/30 hover:border-primary text-transparent"
                              }`}
                              title={isDone ? "Mark Incomplete" : "Mark Complete"}
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </button>

                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-bold text-muted-foreground uppercase">
                                  {day.dayName} • Day {day.day}
                                </span>
                                <Badge
                                  variant="outline"
                                  className={`text-[10px] uppercase font-semibold ${
                                    day.type === "workout"
                                      ? "border-primary text-primary"
                                      : day.type === "recovery"
                                      ? "border-blue-500 text-blue-500"
                                      : day.type === "cardio"
                                      ? "border-amber-500 text-amber-500"
                                      : "border-muted-foreground text-muted-foreground"
                                  }`}
                                >
                                  {day.type}
                                </Badge>
                                {day.durationMinutes > 0 && (
                                  <span className="flex items-center text-xs text-muted-foreground gap-1">
                                    <Clock className="h-3 w-3" />
                                    {day.durationMinutes} min
                                  </span>
                                )}
                              </div>
                              <h4 className={`text-base font-bold mt-1 ${isDone ? "line-through text-muted-foreground" : "text-foreground"}`}>
                                {day.title}
                              </h4>
                              <p className="text-xs text-muted-foreground mt-0.5">{day.description}</p>
                            </div>
                          </div>

                          {/* Action Button */}
                          <div className="flex items-center gap-2 self-end sm:self-center">
                            {day.type === "workout" && (
                              <Button
                                size="sm"
                                className="h-8 text-xs font-semibold gap-1.5"
                                onClick={() => {
                                  if (day.workoutId) {
                                    navigate(`/workout-detail/${day.workoutId}`);
                                  } else {
                                    navigate(`/workout-session/1`);
                                  }
                                }}
                              >
                                <Play className="h-3.5 w-3.5 fill-current" />
                                Launch Session
                              </Button>
                            )}
                          </div>
                        </div>

                        {/* Exercise Breakdown for this Day */}
                        {day.exercises.length > 0 && (
                          <div className="mt-3 pt-3 border-t border-border/60 space-y-2">
                            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">
                              Prescribed Routine ({day.exercises.length} movements)
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                              {day.exercises.map((ex) => (
                                <div
                                  key={ex.id}
                                  className="p-2 rounded-lg bg-background/80 border border-border/80 flex items-center justify-between"
                                >
                                  <div className="truncate mr-2">
                                    <p className="font-semibold text-foreground truncate">{ex.name}</p>
                                    {ex.notes && <p className="text-[10px] text-muted-foreground truncate">{ex.notes}</p>}
                                  </div>
                                  <Badge variant="secondary" className="font-mono text-[10px] shrink-0">
                                    {ex.sets} × {ex.reps}
                                  </Badge>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Col: Coach, Equipment, Highlights & Nutrition */}
          <div className="space-y-6">
            {/* Coach Profile Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Award className="h-4 w-4 text-primary" />
                  Program Author & Coach
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3">
                  <img
                    src={plan.coach.avatar}
                    alt={plan.coach.name}
                    className="h-12 w-12 rounded-full object-cover border-2 border-primary"
                    referrerPolicy="no-referrer"
                  />
                  <div>
                    <h4 className="text-sm font-bold text-foreground">{plan.coach.name}</h4>
                    <p className="text-xs text-muted-foreground">{plan.coach.title}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Equipment Required */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Dumbbell className="h-4 w-4 text-primary" />
                  Required Equipment
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-1.5">
                  {plan.equipment.map((item, idx) => (
                    <Badge key={`plan-eq-${item}-${idx}`} variant="outline" className="text-xs py-1 px-2.5 bg-muted/40">
                      {item}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Program Highlights & Goals */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
                  Key Highlights & Benefits
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {plan.highlights.map((h, i) => (
                  <div key={`highlight-${i}-${h.slice(0, 10)}`} className="flex items-start gap-2 text-xs">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span className="text-muted-foreground leading-snug">{h}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Nutrition Protocol */}
            {plan.nutritionTips.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Apple className="h-4 w-4 text-rose-500" />
                    Nutrition & Recovery Protocol
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {plan.nutritionTips.map((tip, idx) => (
                    <p key={`nutri-${idx}-${tip.slice(0, 10)}`} className="text-xs text-muted-foreground leading-relaxed pl-2 border-l-2 border-primary/40">
                      {tip}
                    </p>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
