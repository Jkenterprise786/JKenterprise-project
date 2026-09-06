import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import {
  Brain,
  Activity,
  Sparkles,
  TrendingUp,
  Calculator,
  Stethoscope,
  HeartPulse,
  Scale,
  Disc,
  ArrowRight,
  ShieldCheck
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ClinicalLabAnalyzer } from "./clinical-lab-analyzer";
import {
  calculate1RM,
  calculateRecoveryScore,
  calculateBarbellPlates,
  projectBodyweightTrajectory,
  OneRepMaxResult,
  RecoveryScoreResult,
  PlateCalculationResult,
  WeightProjectionResult
} from "@/lib/python-api";

export function AIFitnessTools() {
  const { toast } = useToast();

  // 1RM States
  const [repMaxWeight, setRepMaxWeight] = useState("100");
  const [repMaxReps, setRepMaxReps] = useState("5");
  const [repMaxBodyweight, setRepMaxBodyweight] = useState("75");
  const [repMaxGender, setRepMaxGender] = useState("male");
  const [oneRmResult, setOneRmResult] = useState<OneRepMaxResult | null>(null);

  // Recovery & Readiness States
  const [hrv, setHrv] = useState(65);
  const [sleepHours, setSleepHours] = useState(7.5);
  const [soreness, setSoreness] = useState(3);
  const [stress, setStress] = useState(3);
  const [recoveryResult, setRecoveryResult] = useState<RecoveryScoreResult | null>(null);
  const [isCalculatingRecovery, setIsCalculatingRecovery] = useState(false);

  // Plate Loading States
  const [targetWeight, setTargetWeight] = useState("140");
  const [barWeight, setBarWeight] = useState("20");
  const [plateResult, setPlateResult] = useState<PlateCalculationResult | null>(null);

  // Weight Projection States
  const [currentWeight, setCurrentWeight] = useState("80");
  const [goalWeight, setGoalWeight] = useState("74");
  const [dailyCalorieDeficit, setDailyCalorieDeficit] = useState("-500");
  const [weightProjection, setWeightProjection] = useState<WeightProjectionResult | null>(null);

  // Handler: 1RM Math
  const handleCalculate1RM = async () => {
    const w = parseFloat(repMaxWeight);
    const r = parseInt(repMaxReps);
    const bw = parseFloat(repMaxBodyweight) || 75;
    if (!w || !r || r < 1) {
      toast({
        title: "Invalid Input",
        description: "Please enter valid weight and reps",
        variant: "destructive",
      });
      return;
    }

    const result = await calculate1RM(w, r, bw, repMaxGender);
    setOneRmResult(result);
    toast({
      title: "1RM & DOTS Calculated",
      description: `Estimated 1RM: ${result.estimated_1rm_kg} kg (IPF DOTS: ${result.dots_score})`,
    });
  };

  // Handler: Readiness & Recovery
  const handleCalculateRecovery = async () => {
    setIsCalculatingRecovery(true);
    try {
      const res = await calculateRecoveryScore({
        hrv_ms: hrv,
        sleep_hours: sleepHours,
        soreness_rating: soreness,
        stress_rating: stress,
      });
      setRecoveryResult(res);
      toast({
        title: "Readiness Score Computed",
        description: `Your physiological score is ${res.recovery_score}/100 (${res.status})`,
      });
    } finally {
      setIsCalculatingRecovery(false);
    }
  };

  // Handler: Plate Calculator
  const handleCalculatePlates = async () => {
    const tw = parseFloat(targetWeight);
    const bw = parseFloat(barWeight) || 20;
    if (!tw || tw < bw) {
      toast({
        title: "Invalid Target Weight",
        description: `Target weight must be at least the barbell weight (${bw} kg)`,
        variant: "destructive",
      });
      return;
    }

    const res = await calculateBarbellPlates(tw, bw);
    setPlateResult(res);
  };

  // Handler: Weight Projection
  const handleProjectWeight = async () => {
    const cw = parseFloat(currentWeight);
    const gw = parseFloat(goalWeight);
    const delta = parseInt(dailyCalorieDeficit);

    if (!cw || !gw || isNaN(delta)) {
      toast({
        title: "Invalid Forecast Parameters",
        description: "Please check your current weight, goal weight, and caloric delta.",
        variant: "destructive"
      });
      return;
    }

    const res = await projectBodyweightTrajectory({
      current_weight_kg: cw,
      target_weight_kg: gw,
      daily_calorie_delta: delta,
      adherence_rate: 0.90,
      weeks_forecast: 16
    });

    setWeightProjection(res);
    toast({
      title: "Trajectory Forecast Ready",
      description: `Estimated ~${res.estimated_weeks_to_goal} weeks to reach ${gw} kg.`,
    });
  };

  return (
    <div className="space-y-6 w-full">
      {/* Top Main Card */}
      <Card className="w-full border-border/60 bg-gradient-to-br from-card/90 to-card/50 backdrop-blur-xl shadow-xl overflow-hidden">
        <CardHeader className="border-b border-border/40 pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-gradient-to-br from-primary to-accent rounded-xl text-primary-foreground shadow-md">
                <Brain className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-xl font-bold flex items-center gap-2">
                  FitxFusion AI & Machine Learning Suite
                  <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 text-xs">
                    Python FastAPI + Scikit-Learn
                  </Badge>
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Clinical laboratory diagnostics, powerlifting DOTS math, recovery regression & plate optimizer
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-6">
          <Tabs defaultValue="medical" className="w-full">
            <TabsList className="grid grid-cols-2 md:grid-cols-5 mb-6 gap-1">
              <TabsTrigger value="medical" className="text-xs gap-1">
                <Stethoscope className="h-3.5 w-3.5" /> Medical Lab OCR
              </TabsTrigger>
              <TabsTrigger value="readiness" className="text-xs gap-1">
                <HeartPulse className="h-3.5 w-3.5" /> ML Readiness
              </TabsTrigger>
              <TabsTrigger value="1rm" className="text-xs gap-1">
                <Calculator className="h-3.5 w-3.5" /> 1RM & DOTS
              </TabsTrigger>
              <TabsTrigger value="plates" className="text-xs gap-1">
                <Disc className="h-3.5 w-3.5" /> Plate Loader
              </TabsTrigger>
              <TabsTrigger value="projection" className="text-xs gap-1">
                <TrendingUp className="h-3.5 w-3.5" /> Goal Forecast
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: MEDICAL LAB OCR */}
            <TabsContent value="medical" className="space-y-4">
              <ClinicalLabAnalyzer />
            </TabsContent>

            {/* TAB 2: ML READINESS & RECOVERY */}
            <TabsContent value="readiness" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-5 p-4 rounded-xl border border-border/50 bg-card/40">
                  <h4 className="font-bold text-sm flex items-center gap-2">
                    <HeartPulse className="h-4 w-4 text-emerald-500" />
                    Biometric & Autonomic Inputs
                  </h4>

                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <Label>Heart Rate Variability (HRV rMSSD)</Label>
                      <span className="font-mono font-bold text-primary">{hrv} ms</span>
                    </div>
                    <Slider
                      value={[hrv]}
                      onValueChange={([v]) => setHrv(v)}
                      min={20}
                      max={120}
                      step={1}
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <Label>Sleep Duration</Label>
                      <span className="font-mono font-bold text-primary">{sleepHours} hrs</span>
                    </div>
                    <Slider
                      value={[sleepHours]}
                      onValueChange={([v]) => setSleepHours(v)}
                      min={4}
                      max={11}
                      step={0.5}
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <Label>Subjective Muscle Soreness (DOMS)</Label>
                      <span className="font-mono font-bold text-primary">{soreness} / 10</span>
                    </div>
                    <Slider
                      value={[soreness]}
                      onValueChange={([v]) => setSoreness(v)}
                      min={1}
                      max={10}
                      step={1}
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <Label>Psychological Stress Level</Label>
                      <span className="font-mono font-bold text-primary">{stress} / 10</span>
                    </div>
                    <Slider
                      value={[stress]}
                      onValueChange={([v]) => setStress(v)}
                      min={1}
                      max={10}
                      step={1}
                    />
                  </div>

                  <Button
                    onClick={handleCalculateRecovery}
                    disabled={isCalculatingRecovery}
                    className="w-full gap-2 font-semibold shadow-md shadow-primary/20"
                  >
                    <Sparkles className="h-4 w-4" /> Compute ML Readiness Score
                  </Button>
                </div>

                {/* Result Card */}
                <div className="p-5 rounded-xl border border-border/50 bg-card/60 flex flex-col justify-between">
                  {recoveryResult ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Central Nervous System Score
                        </span>
                        <Badge
                          style={{ backgroundColor: `${recoveryResult.color}20`, color: recoveryResult.color, borderColor: recoveryResult.color }}
                          className="border font-bold text-xs"
                        >
                          {recoveryResult.status}
                        </Badge>
                      </div>

                      <div className="flex items-baseline gap-2">
                        <span className="text-5xl font-black font-mono tracking-tight" style={{ color: recoveryResult.color }}>
                          {recoveryResult.recovery_score}
                        </span>
                        <span className="text-sm text-muted-foreground">/ 100</span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-muted/40 border border-border/30 text-xs text-foreground leading-relaxed">
                        <b>Coach Prescription:</b> {recoveryResult.recommendation}
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="p-2.5 rounded-lg bg-background/50 border border-border/40">
                          <span className="text-muted-foreground block">Intensity Multiplier</span>
                          <span className="font-bold text-foreground font-mono">
                            {(recoveryResult.intensity_multiplier * 100).toFixed(0)}% Target Load
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-background/50 border border-border/40">
                          <span className="text-muted-foreground block">Systemic Strain</span>
                          <span className="font-bold text-foreground">
                            {recoveryResult.breakdown.system_fatigue_level}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full py-12 text-center text-muted-foreground space-y-2">
                      <Activity className="h-10 w-10 text-muted-foreground/40 animate-pulse" />
                      <p className="text-sm font-medium">Adjust parameters and click compute</p>
                      <p className="text-xs max-w-xs">
                        Machine learning model combines HRV, circadian rhythm, and acute load to calculate physiological capacity.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>

            {/* TAB 3: 1RM & DOTS */}
            <TabsContent value="1rm" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4 p-4 rounded-xl border border-border/50 bg-card/40">
                  <h4 className="font-bold text-sm flex items-center gap-2">
                    <Calculator className="h-4 w-4 text-primary" />
                    Strength & Barbell Parameters
                  </h4>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Weight Lifted (kg)</Label>
                      <Input
                        type="number"
                        value={repMaxWeight}
                        onChange={(e) => setRepMaxWeight(e.target.value)}
                        className="font-mono text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Reps Completed</Label>
                      <Input
                        type="number"
                        value={repMaxReps}
                        onChange={(e) => setRepMaxReps(e.target.value)}
                        className="font-mono text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Bodyweight (kg)</Label>
                      <Input
                        type="number"
                        value={repMaxBodyweight}
                        onChange={(e) => setRepMaxBodyweight(e.target.value)}
                        className="font-mono text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Gender (IPF DOTS)</Label>
                      <select
                        value={repMaxGender}
                        onChange={(e) => setRepMaxGender(e.target.value)}
                        className="w-full h-10 px-3 rounded-md border border-input bg-background text-xs font-medium"
                      >
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                      </select>
                    </div>
                  </div>

                  <Button onClick={handleCalculate1RM} className="w-full font-semibold gap-2">
                    <Sparkles className="h-4 w-4" /> Calculate 1RM & DOTS Score
                  </Button>
                </div>

                {/* 1RM Result Display */}
                <div className="p-5 rounded-xl border border-border/50 bg-card/60 flex flex-col justify-between">
                  {oneRmResult ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Estimated 1-Rep Max
                        </span>
                        <Badge variant="outline" className="text-xs font-mono">
                          IPF DOTS: {oneRmResult.dots_score}
                        </Badge>
                      </div>

                      <div className="flex items-baseline gap-2">
                        <span className="text-5xl font-black font-mono text-primary tracking-tight">
                          {oneRmResult.estimated_1rm_kg}
                        </span>
                        <span className="text-sm font-semibold text-muted-foreground">KG</span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-[11px] text-center">
                        <div className="p-2 rounded-lg bg-background/50 border border-border/40">
                          <span className="text-muted-foreground block">Epley</span>
                          <span className="font-bold font-mono">{oneRmResult.formula_breakdown.epley} kg</span>
                        </div>
                        <div className="p-2 rounded-lg bg-background/50 border border-border/40">
                          <span className="text-muted-foreground block">Brzycki</span>
                          <span className="font-bold font-mono">{oneRmResult.formula_breakdown.brzycki} kg</span>
                        </div>
                        <div className="p-2 rounded-lg bg-background/50 border border-border/40">
                          <span className="text-muted-foreground block">Lombardi</span>
                          <span className="font-bold font-mono">{oneRmResult.formula_breakdown.lombardi} kg</span>
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-2">
                        <span className="text-xs font-semibold text-muted-foreground">Prescribed Working Zones:</span>
                        <div className="grid grid-cols-4 gap-1.5 text-xs text-center font-mono">
                          {Object.entries(oneRmResult.percentage_table).slice(0, 4).map(([pct, data]) => (
                            <div key={pct} className="p-1.5 rounded bg-muted/40 border border-border/30">
                              <span className="text-primary font-bold block">{pct}</span>
                              <span>{data.weight} kg</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full py-12 text-center text-muted-foreground space-y-2">
                      <Scale className="h-10 w-10 text-muted-foreground/40" />
                      <p className="text-sm font-medium">Enter weight and reps to calculate 1RM</p>
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>

            {/* TAB 4: BARBELL PLATE LOADER */}
            <TabsContent value="plates" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4 p-4 rounded-xl border border-border/50 bg-card/40">
                  <h4 className="font-bold text-sm flex items-center gap-2">
                    <Disc className="h-4 w-4 text-primary" />
                    Olympic Barbell Plate Optimizer
                  </h4>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Target Barbell Total (kg)</Label>
                    <Input
                      type="number"
                      value={targetWeight}
                      onChange={(e) => setTargetWeight(e.target.value)}
                      className="font-mono text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Bar Weight (kg)</Label>
                    <select
                      value={barWeight}
                      onChange={(e) => setBarWeight(e.target.value)}
                      className="w-full h-10 px-3 rounded-md border border-input bg-background text-xs font-medium"
                    >
                      <option value="20">20 kg (Standard Olympic Men's Bar)</option>
                      <option value="15">15 kg (Olympic Women's Bar)</option>
                      <option value="10">10 kg (Technique / Junior Bar)</option>
                    </select>
                  </div>

                  <Button onClick={handleCalculatePlates} className="w-full font-semibold gap-2">
                    <Disc className="h-4 w-4" /> Compute Plate Setup
                  </Button>
                </div>

                {/* Plates Output */}
                <div className="p-5 rounded-xl border border-border/50 bg-card/60 flex flex-col justify-between">
                  {plateResult ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Plates Required Per Side
                        </span>
                        <Badge variant="outline" className="text-xs font-mono">
                          {plateResult.weight_per_side} kg / side
                        </Badge>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-2">
                        {plateResult.plates_per_side.map((p, i) => (
                          <div
                            key={i}
                            className="p-3 rounded-xl bg-primary/10 border border-primary/20 flex items-center gap-2"
                          >
                            <span className="p-1.5 rounded-full bg-primary text-primary-foreground font-bold font-mono text-xs">
                              {p.count}×
                            </span>
                            <span className="font-bold text-sm font-mono text-foreground">
                              {p.plate_kg} kg
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="p-3 rounded-lg bg-muted/40 border border-border/30 text-xs space-y-1">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Bar Weight:</span>
                          <span className="font-mono font-semibold">{plateResult.bar_weight} kg</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Loaded Bar Total:</span>
                          <span className="font-mono font-bold text-primary">{plateResult.actual_weight} kg</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full py-12 text-center text-muted-foreground space-y-2">
                      <Disc className="h-10 w-10 text-muted-foreground/40" />
                      <p className="text-sm font-medium">Enter target weight to compute plate stacks</p>
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>

            {/* TAB 5: GOAL & WEIGHT FORECAST */}
            <TabsContent value="projection" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4 p-4 rounded-xl border border-border/50 bg-card/40">
                  <h4 className="font-bold text-sm flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-primary" />
                    Thermodynamic Trajectory Model
                  </h4>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Current Weight (kg)</Label>
                      <Input
                        type="number"
                        value={currentWeight}
                        onChange={(e) => setCurrentWeight(e.target.value)}
                        className="font-mono text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Target Goal (kg)</Label>
                      <Input
                        type="number"
                        value={goalWeight}
                        onChange={(e) => setGoalWeight(e.target.value)}
                        className="font-mono text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Daily Calorie Delta (kcal/day)</Label>
                    <select
                      value={dailyCalorieDeficit}
                      onChange={(e) => setDailyCalorieDeficit(e.target.value)}
                      className="w-full h-10 px-3 rounded-md border border-input bg-background text-xs font-medium"
                    >
                      <option value="-750">-750 kcal/day (Aggressive Fat Loss ~0.7kg/wk)</option>
                      <option value="-500">-500 kcal/day (Standard Sustainable Cut ~0.45kg/wk)</option>
                      <option value="-250">-250 kcal/day (Gentle Lean Recomp ~0.25kg/wk)</option>
                      <option value="250">+250 kcal/day (Lean Muscle Hypertrophy Bulk)</option>
                      <option value="500">+500 kcal/day (Hypertrophic Mass Gain)</option>
                    </select>
                  </div>

                  <Button onClick={handleProjectWeight} className="w-full font-semibold gap-2">
                    <TrendingUp className="h-4 w-4" /> Run Regression Forecast
                  </Button>
                </div>

                {/* Projection Output */}
                <div className="p-5 rounded-xl border border-border/50 bg-card/60 flex flex-col justify-between">
                  {weightProjection ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Projected Timeline
                        </span>
                        <Badge variant="outline" className="text-xs font-mono bg-primary/10 text-primary border-primary/20">
                          ~{weightProjection.estimated_weeks_to_goal} Weeks to Goal
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="p-2.5 rounded-lg bg-background/50 border border-border/40">
                          <span className="text-muted-foreground block">Weekly Change</span>
                          <span className="font-bold font-mono text-foreground">
                            {weightProjection.weekly_rate_kg > 0 ? "+" : ""}{weightProjection.weekly_rate_kg} kg/wk
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-background/50 border border-border/40">
                          <span className="text-muted-foreground block">Adherence Rate</span>
                          <span className="font-bold font-mono text-emerald-500">90% Compliance</span>
                        </div>
                      </div>

                      <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                        {weightProjection.timeline.slice(0, 8).map((t) => (
                          <div
                            key={t.week}
                            className="flex items-center justify-between text-xs py-1 px-2 rounded bg-muted/30 border border-border/20 font-mono"
                          >
                            <span className="text-muted-foreground">Week {t.week}</span>
                            <span className="font-semibold text-foreground">{t.projected_weight_kg} kg</span>
                            <span className="text-xs text-muted-foreground">({t.total_delta_kg > 0 ? "+" : ""}{t.total_delta_kg} kg)</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full py-12 text-center text-muted-foreground space-y-2">
                      <TrendingUp className="h-10 w-10 text-muted-foreground/40" />
                      <p className="text-sm font-medium">Configure parameters to project weight trajectory</p>
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
