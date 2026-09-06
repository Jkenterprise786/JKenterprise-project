import React, { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import {
  Camera,
  Upload,
  Sparkles,
  Utensils,
  Flame,
  CheckCircle2,
  AlertCircle,
  Plus,
  RefreshCw,
  Scan,
} from "lucide-react";
import {
  analyzeMealImage,
  MealAnalysisResult,
  getPythonBackendUrl,
} from "@/lib/python-api";

interface MealVisionScannerProps {
  onLogMeal?: (mealData: {
    food: string;
    calories: number;
    protein: number;
    carbs?: number;
    fats?: number;
    meal: string;
  }) => void;
}

export function MealVisionScanner({ onLogMeal }: MealVisionScannerProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [mealHint, setMealHint] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<MealAnalysisResult | null>(null);
  const [selectedMealType, setSelectedMealType] = useState("Lunch");

  const handleImageSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = (event) => {
      setSelectedImage(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSampleMeal = (hint: string, sampleUrl: string) => {
    setMealHint(hint);
    setSelectedImage(sampleUrl);
    setSelectedFile(null);
  };

  const triggerScan = async () => {
    if (!selectedImage && !selectedFile) {
      toast({
        title: "Image required",
        description: "Please upload a photo of your meal or choose a sample.",
        variant: "destructive",
      });
      return;
    }

    setIsScanning(true);
    try {
      const payload = selectedFile || selectedImage!;
      const result = await analyzeMealImage(payload, mealHint);
      setScanResult(result);

      toast({
        title: "Scan Completed! 🥗",
        description: `Identified ${result.detected_food_count} items with ${result.nutrition_totals.total_calories} kcal & ${result.nutrition_totals.total_protein_g}g protein.`,
      });
    } catch (err) {
      toast({
        title: "Scan Failed",
        description: "Unable to process food vision. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsScanning(false);
    }
  };

  const handleLogToDiary = () => {
    if (!scanResult) return;
    const foodName = scanResult.items.map((i) => i.name).join(" + ") || "AI Scanned Meal";
    const calories = scanResult.nutrition_totals.total_calories;
    const protein = scanResult.nutrition_totals.total_protein_g;
    const carbs = scanResult.nutrition_totals.total_carbs_g;
    const fats = scanResult.nutrition_totals.total_fats_g;

    onLogMeal?.({
      food: foodName,
      calories,
      protein,
      carbs,
      fats,
      meal: selectedMealType,
    });

    toast({
      title: "Logged to Food Diary! 📝",
      description: `Added ${foodName} to ${selectedMealType}.`,
    });
  };

  return (
    <Card className="border border-primary/20 bg-card/90 shadow-xl backdrop-blur-xl overflow-hidden">
      <CardHeader className="bg-gradient-to-r from-primary/10 via-amber-500/10 to-transparent pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-gradient-to-br from-primary to-amber-500 text-white shadow-md">
              <Scan className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                AI Food & Macro Vision Scanner
                <Badge variant="secondary" className="text-xs bg-amber-500/20 text-amber-600 dark:text-amber-400 border-none">
                  Python YOLOv8 + Vision
                </Badge>
              </CardTitle>
              <CardDescription className="text-xs">
                Snap any meal photo to calculate exact calories, protein, carbs, and micronutrients
              </CardDescription>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-5 space-y-5">
        {/* Image Upload Area */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-primary/30 hover:border-primary/60 transition-all rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer bg-background/50 relative overflow-hidden group min-h-[200px]"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageSelected}
            />

            {selectedImage ? (
              <div className="relative w-full h-full min-h-[180px] flex items-center justify-center">
                <img
                  src={selectedImage}
                  alt="Meal Preview"
                  className="max-h-[180px] w-full object-cover rounded-xl shadow-md"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl flex items-center justify-center text-white text-xs font-semibold">
                  Click to Change Photo
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="p-3 rounded-full bg-primary/10 text-primary mx-auto w-fit">
                  <Camera className="h-6 w-6" />
                </div>
                <p className="text-sm font-semibold">Tap to Take or Upload Meal Photo</p>
                <p className="text-xs text-muted-foreground">Supports JPEG, PNG, WebP</p>
              </div>
            )}
          </div>

          <div className="space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-foreground">
                Meal Hint or Restaurant Name (Optional)
              </label>
              <Input
                placeholder="e.g. Grilled salmon with quinoa & asparagus"
                value={mealHint}
                onChange={(e) => setMealHint(e.target.value)}
                className="text-sm"
              />

              <label className="text-xs font-semibold text-muted-foreground block pt-2">
                Or pick a quick sample:
              </label>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="text-xs h-7"
                  onClick={() =>
                    handleSampleMeal(
                      "Grilled Chicken & Quinoa",
                      "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop"
                    )
                  }
                >
                  🍗 Chicken Bowl
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-xs h-7"
                  onClick={() =>
                    handleSampleMeal(
                      "Salmon Fillet & Asparagus",
                      "https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=600&auto=format&fit=crop"
                    )
                  }
                >
                  🐟 Salmon Plate
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-xs h-7"
                  onClick={() =>
                    handleSampleMeal(
                      "Greek Yogurt Berry Bowl",
                      "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=600&auto=format&fit=crop"
                    )
                  }
                >
                  🫐 Yogurt Bowl
                </Button>
              </div>
            </div>

            <Button
              onClick={triggerScan}
              disabled={isScanning || !selectedImage}
              className="w-full gap-2 font-semibold shadow-md"
            >
              {isScanning ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" /> Scanning with Python Vision...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" /> Run Vision Nutrition Analysis
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Scan Results Breakdown */}
        {scanResult && (
          <div className="space-y-4 pt-2 border-t border-border/40 animate-in fade-in-50 duration-300">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-center">
                <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 block uppercase">
                  Total Calories
                </span>
                <span className="text-2xl font-black text-amber-600 dark:text-amber-400">
                  {scanResult.nutrition_totals.total_calories}
                </span>
                <span className="text-[10px] text-muted-foreground block">kcal</span>
              </div>

              <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-center">
                <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 block uppercase">
                  Protein
                </span>
                <span className="text-2xl font-black text-blue-600 dark:text-blue-400">
                  {scanResult.nutrition_totals.total_protein_g}
                </span>
                <span className="text-[10px] text-muted-foreground block">grams</span>
              </div>

              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center">
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 block uppercase">
                  Carbs
                </span>
                <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                  {scanResult.nutrition_totals.total_carbs_g}
                </span>
                <span className="text-[10px] text-muted-foreground block">grams</span>
              </div>

              <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-center">
                <span className="text-[11px] font-semibold text-purple-600 dark:text-purple-400 block uppercase">
                  Fats
                </span>
                <span className="text-2xl font-black text-purple-600 dark:text-purple-400">
                  {scanResult.nutrition_totals.total_fats_g}
                </span>
                <span className="text-[10px] text-muted-foreground block">grams</span>
              </div>
            </div>

            {/* Identified Food Items list */}
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Detected Food Items & Estimated Portions
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {scanResult.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-background border border-border flex items-center justify-between"
                  >
                    <div>
                      <p className="text-xs font-bold text-foreground">{item.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        Est. {item.portion_grams}g · {item.calories} kcal · {item.protein_g}g Protein
                      </p>
                    </div>
                    <Badge variant="outline" className="text-[10px] font-semibold">
                      {Math.round(item.confidence * 100)}% Match
                    </Badge>
                  </div>
                ))}
              </div>
            </div>

            {/* AI Insights & Log Button */}
            <div className="p-3.5 rounded-xl bg-primary/10 border border-primary/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <span className="text-[11px] font-bold text-primary flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5" /> AI Nutritionist Insight
                </span>
                <p className="text-xs text-foreground/90">{scanResult.ai_insights}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={selectedMealType}
                  onChange={(e) => setSelectedMealType(e.target.value)}
                  className="text-xs bg-background border border-border rounded-lg px-2.5 py-1.5 font-medium"
                >
                  <option value="Breakfast">Breakfast</option>
                  <option value="Lunch">Lunch</option>
                  <option value="Dinner">Dinner</option>
                  <option value="Snack">Snack</option>
                </select>

                <Button size="sm" onClick={handleLogToDiary} className="gap-1.5 text-xs font-semibold">
                  <Plus className="h-3.5 w-3.5" /> Log to Diary
                </Button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
