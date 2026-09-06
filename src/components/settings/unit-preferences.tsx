import React, { useState, useEffect, useMemo } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Ruler,
  Weight,
  Thermometer,
  Globe,
  Calendar,
  Clock,
  Flame,
  Droplets,
  Dumbbell,
  CheckCircle2,
  Calculator,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

interface UnitSettings {
  weightUnit: "kg" | "lbs";
  heightUnit: "cm" | "ft";
  distanceUnit: "km" | "miles";
  temperatureUnit: "celsius" | "fahrenheit";
  energyUnit: "kcal" | "kj";
  waterUnit: "liters" | "oz";
  paceUnit: "min_km" | "min_mile";
  barbellWeight: number; // in kg (20, 15, 10, 25)
  weightDecimals: "1" | "2";
  dateFormat: string;
  timeFormat: "12h" | "24h";
  firstDayOfWeek: string;
}

const DEFAULT_UNITS: UnitSettings = {
  weightUnit: "kg",
  heightUnit: "cm",
  distanceUnit: "km",
  temperatureUnit: "celsius",
  energyUnit: "kcal",
  waterUnit: "liters",
  paceUnit: "min_km",
  barbellWeight: 20,
  weightDecimals: "1",
  dateFormat: "DD/MM/YYYY",
  timeFormat: "24h",
  firstDayOfWeek: "monday",
};

export function UnitPreferences() {
  const { toast } = useToast();

  const [units, setUnits] = useState<UnitSettings>(() => {
    try {
      const saved = localStorage.getItem("fitfusion-unit-preferences");
      return saved ? { ...DEFAULT_UNITS, ...JSON.parse(saved) } : DEFAULT_UNITS;
    } catch {
      return DEFAULT_UNITS;
    }
  });

  // Interactive barbell calculator state
  const [calcTargetWeight, setCalcTargetWeight] = useState<number>(100);

  // Auto persist and dispatch
  useEffect(() => {
    try {
      localStorage.setItem("fitfusion-unit-preferences", JSON.stringify(units));
      window.dispatchEvent(
        new CustomEvent("unitPreferencesChanged", { detail: units })
      );
    } catch (e) {
      console.warn("Failed to persist unit preferences:", e);
    }
  }, [units]);

  const updateUnit = <K extends keyof UnitSettings>(key: K, value: UnitSettings[K]) => {
    setUnits((prev) => ({ ...prev, [key]: value }));
  };

  const applyMetric = () => {
    const updated: UnitSettings = {
      ...units,
      weightUnit: "kg",
      heightUnit: "cm",
      distanceUnit: "km",
      temperatureUnit: "celsius",
      energyUnit: "kcal",
      waterUnit: "liters",
      paceUnit: "min_km",
      barbellWeight: 20,
      dateFormat: "DD/MM/YYYY",
    };
    setUnits(updated);
    toast({
      title: "Metric System Applied",
      description: "Kg, cm, km, °C and Olympic 20kg bar preferences are active.",
    });
  };

  const applyImperial = () => {
    const updated: UnitSettings = {
      ...units,
      weightUnit: "lbs",
      heightUnit: "ft",
      distanceUnit: "miles",
      temperatureUnit: "fahrenheit",
      energyUnit: "kcal",
      waterUnit: "oz",
      paceUnit: "min_mile",
      barbellWeight: 20.4, // ~45 lbs
      dateFormat: "MM/DD/YYYY",
    };
    setUnits(updated);
    toast({
      title: "Imperial System Applied",
      description: "Lbs, feet, miles, °F and 45lb barbell preferences are active.",
    });
  };

  // Plate calculation math for barbell
  const plateBreakdown = useMemo(() => {
    const bar = units.weightUnit === "kg" ? units.barbellWeight : units.barbellWeight * 2.20462;
    const target = calcTargetWeight;
    if (target <= bar) return [];

    const weightPerSide = (target - bar) / 2;
    let remaining = weightPerSide;
    const plates = units.weightUnit === "kg"
      ? [25, 20, 15, 10, 5, 2.5, 1.25]
      : [45, 35, 25, 10, 5, 2.5];

    const result: { plate: number; count: number }[] = [];
    for (const p of plates) {
      if (remaining >= p) {
        const count = Math.floor(remaining / p);
        remaining = Number((remaining - count * p).toFixed(2));
        result.push({ plate: p, count });
      }
    }
    return result;
  }, [calcTargetWeight, units.barbellWeight, units.weightUnit]);

  return (
    <div className="space-y-6">
      {/* Quick Presets */}
      <Card className="border-border/50 bg-card/60 backdrop-blur-xl">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-500">
                <Globe className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-lg">Measurement System</CardTitle>
                <CardDescription>Instant one-click standard presets</CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant={units.weightUnit === "kg" ? "default" : "outline"}
                size="sm"
                onClick={applyMetric}
                className="text-xs rounded-xl"
              >
                Metric (kg/km/°C)
              </Button>
              <Button
                variant={units.weightUnit === "lbs" ? "default" : "outline"}
                size="sm"
                onClick={applyImperial}
                className="text-xs rounded-xl"
              >
                Imperial (lbs/mi/°F)
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-muted/30 border border-border/40 text-center">
              <p className="text-[11px] text-muted-foreground">Bodyweight</p>
              <p className="text-sm font-semibold mt-0.5">
                {units.weightUnit === "kg" ? "75.0 kg" : "165.3 lbs"}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-muted/30 border border-border/40 text-center">
              <p className="text-[11px] text-muted-foreground">Height</p>
              <p className="text-sm font-semibold mt-0.5">
                {units.heightUnit === "cm" ? "180 cm" : "5'11\""}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-muted/30 border border-border/40 text-center">
              <p className="text-[11px] text-muted-foreground">Cardio Distance</p>
              <p className="text-sm font-semibold mt-0.5">
                {units.distanceUnit === "km" ? "5.0 km" : "3.1 miles"}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-muted/30 border border-border/40 text-center">
              <p className="text-[11px] text-muted-foreground">Pace</p>
              <p className="text-sm font-semibold mt-0.5">
                {units.paceUnit === "min_km" ? "5:00 min/km" : "8:03 min/mi"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Barbell Math & Gym Spec */}
      <Card className="border-border/50 bg-card/60 backdrop-blur-xl">
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Dumbbell className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg">Barbell Math & Plate Loader</CardTitle>
              <CardDescription>Default barbell specs and smart plate calculation</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">Default Barbell Type</Label>
              <Select
                value={units.barbellWeight.toString()}
                onValueChange={(val) => updateUnit("barbellWeight", parseFloat(val))}
              >
                <SelectTrigger className="mt-1.5 h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="20">Olympic Men Bar · 20 kg (44.1 lbs)</SelectItem>
                  <SelectItem value="15">Olympic Women Bar · 15 kg (33.1 lbs)</SelectItem>
                  <SelectItem value="10">EZ Curl Bar · 10 kg (22.0 lbs)</SelectItem>
                  <SelectItem value="25">Hex / Trap Bar · 25 kg (55.1 lbs)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs text-muted-foreground">Weight Decimal Precision</Label>
              <Select
                value={units.weightDecimals}
                onValueChange={(val: any) => updateUnit("weightDecimals", val)}
              >
                <SelectTrigger className="mt-1.5 h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 Decimal Place (e.g. 82.5 {units.weightUnit})</SelectItem>
                  <SelectItem value="2">2 Decimal Places (e.g. 82.55 {units.weightUnit})</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Interactive Plate Visualizer Preview */}
          <div className="p-4 rounded-xl bg-muted/30 border border-border/40 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-medium">
                <Calculator className="h-4 w-4 text-primary" />
                Plate Breakdown per Side Calculator
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Target Lift:</span>
                <Input
                  type="number"
                  value={calcTargetWeight}
                  onChange={(e) => setCalcTargetWeight(Math.max(20, parseFloat(e.target.value) || 20))}
                  className="w-20 h-7 text-xs text-right"
                />
                <span className="text-xs font-semibold">{units.weightUnit}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Badge variant="outline" className="text-xs bg-background/50">
                Bar: {units.barbellWeight} {units.weightUnit}
              </Badge>
              {plateBreakdown.length === 0 ? (
                <span className="text-xs text-muted-foreground">Loaded with bar only</span>
              ) : (
                plateBreakdown.map((item, idx) => (
                  <Badge
                    key={idx}
                    variant="secondary"
                    className="text-xs bg-primary/10 text-primary border-primary/20"
                  >
                    {item.count}× {item.plate} {units.weightUnit}
                  </Badge>
                ))
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Individual Metric Selectors */}
      <Card className="border-border/50 bg-card/60 backdrop-blur-xl">
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-violet-500/10 text-violet-500">
              <Ruler className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg">Granular Dimension Formats</CardTitle>
              <CardDescription>Configure specific parameters to match your region</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Bodyweight & Dumbbells</Label>
            <RadioGroup
              value={units.weightUnit}
              onValueChange={(val: any) => updateUnit("weightUnit", val)}
              className="flex gap-4 pt-1"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="kg" id="w-kg" />
                <Label htmlFor="w-kg" className="text-xs font-medium cursor-pointer">Kilograms (kg)</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="lbs" id="w-lbs" />
                <Label htmlFor="w-lbs" className="text-xs font-medium cursor-pointer">Pounds (lbs)</Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Height & Stature</Label>
            <RadioGroup
              value={units.heightUnit}
              onValueChange={(val: any) => updateUnit("heightUnit", val)}
              className="flex gap-4 pt-1"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="cm" id="h-cm" />
                <Label htmlFor="h-cm" className="text-xs font-medium cursor-pointer">Centimeters (cm)</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="ft" id="h-ft" />
                <Label htmlFor="h-ft" className="text-xs font-medium cursor-pointer">Feet & Inches (ft/in)</Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Distance (Running & Cycling)</Label>
            <RadioGroup
              value={units.distanceUnit}
              onValueChange={(val: any) => updateUnit("distanceUnit", val)}
              className="flex gap-4 pt-1"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="km" id="d-km" />
                <Label htmlFor="d-km" className="text-xs font-medium cursor-pointer">Kilometers (km)</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="miles" id="d-mi" />
                <Label htmlFor="d-mi" className="text-xs font-medium cursor-pointer">Miles (mi)</Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Energy & Nutrition</Label>
            <RadioGroup
              value={units.energyUnit}
              onValueChange={(val: any) => updateUnit("energyUnit", val)}
              className="flex gap-4 pt-1"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="kcal" id="e-kcal" />
                <Label htmlFor="e-kcal" className="text-xs font-medium cursor-pointer">Calories (kcal)</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="kj" id="e-kj" />
                <Label htmlFor="e-kj" className="text-xs font-medium cursor-pointer">Kilojoules (kJ)</Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Water Consumption</Label>
            <RadioGroup
              value={units.waterUnit}
              onValueChange={(val: any) => updateUnit("waterUnit", val)}
              className="flex gap-4 pt-1"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="liters" id="wat-l" />
                <Label htmlFor="wat-l" className="text-xs font-medium cursor-pointer">Liters (L)</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="oz" id="wat-oz" />
                <Label htmlFor="wat-oz" className="text-xs font-medium cursor-pointer">Fluid Ounces (fl oz)</Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Temperature (Weather & Biometrics)</Label>
            <RadioGroup
              value={units.temperatureUnit}
              onValueChange={(val: any) => updateUnit("temperatureUnit", val)}
              className="flex gap-4 pt-1"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="celsius" id="t-c" />
                <Label htmlFor="t-c" className="text-xs font-medium cursor-pointer">Celsius (°C)</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="fahrenheit" id="t-f" />
                <Label htmlFor="t-f" className="text-xs font-medium cursor-pointer">Fahrenheit (°F)</Label>
              </div>
            </RadioGroup>
          </div>
        </CardContent>
      </Card>

      {/* Regional & Calendar Formatting */}
      <Card className="border-border/50 bg-card/60 backdrop-blur-xl">
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg">Calendar & Clock Conventions</CardTitle>
              <CardDescription>Date displays, 12h/24h timestamps and training week start</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <Label className="text-xs text-muted-foreground">Date Format</Label>
            <Select
              value={units.dateFormat}
              onValueChange={(val) => updateUnit("dateFormat", val)}
            >
              <SelectTrigger className="mt-1.5 h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="DD/MM/YYYY">DD/MM/YYYY (31/12/2026)</SelectItem>
                <SelectItem value="MM/DD/YYYY">MM/DD/YYYY (12/31/2026)</SelectItem>
                <SelectItem value="YYYY-MM-DD">YYYY-MM-DD (2026-12-31)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs text-muted-foreground">Time Format</Label>
            <Select
              value={units.timeFormat}
              onValueChange={(val: any) => updateUnit("timeFormat", val)}
            >
              <SelectTrigger className="mt-1.5 h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="24h">24-Hour (17:30)</SelectItem>
                <SelectItem value="12h">12-Hour (5:30 PM)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs text-muted-foreground">First Day of Workout Week</Label>
            <Select
              value={units.firstDayOfWeek}
              onValueChange={(val) => updateUnit("firstDayOfWeek", val)}
            >
              <SelectTrigger className="mt-1.5 h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="monday">Monday (Athlete Standard)</SelectItem>
                <SelectItem value="sunday">Sunday</SelectItem>
                <SelectItem value="saturday">Saturday</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Save Action */}
      <div className="flex items-center justify-between pt-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setUnits(DEFAULT_UNITS);
            toast({
              title: "Defaults Restored",
              description: "Standard metric units have been applied.",
            });
          }}
          className="text-xs text-muted-foreground"
        >
          Reset to Defaults
        </Button>
        <Button
          size="sm"
          onClick={() => {
            localStorage.setItem("fitfusion-unit-preferences", JSON.stringify(units));
            window.dispatchEvent(new CustomEvent("unitPreferencesChanged", { detail: units }));
            toast({
              title: "Preferences Saved",
              description: "Unit formats have been synchronized across all tracking panels.",
            });
          }}
          className="rounded-xl bg-primary text-primary-foreground text-xs gap-1.5"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Save Unit Preferences
        </Button>
      </div>
    </div>
  );
}
