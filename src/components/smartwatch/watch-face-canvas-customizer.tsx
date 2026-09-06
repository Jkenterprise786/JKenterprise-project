import React, { useEffect, useRef, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import {
  Palette,
  Download,
  Check,
  Sparkles,
  Heart,
  Footprints,
  Flame,
  Battery,
  CloudSun,
  Calendar,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { type WatchFace, saveCustomFaces, loadCustomFaces, EVT } from "@/lib/smartwatch";

export interface WatchFaceCustomizerProps {
  onApplyFace?: (face: WatchFace) => void;
  currentFaceId?: string;
}

const COLOR_PRESETS = [
  { name: "Cyan Pulse", accent: "#06b6d4", bg1: "#083344", bg2: "#020617" },
  { name: "Crimson Forge", accent: "#f43f5e", bg1: "#4c0519", bg2: "#0f0508" },
  { name: "Emerald Bio", accent: "#10b981", bg1: "#022c22", bg2: "#030d09" },
  { name: "Amber Glow", accent: "#f59e0b", bg1: "#451a03", bg2: "#0c0803" },
  { name: "Violet Nova", accent: "#a855f7", bg1: "#3b0764", bg2: "#0b0314" },
  { name: "Electric Blue", accent: "#38bdf8", bg1: "#0c4a6e", bg2: "#030712" },
  { name: "Monochrome Stealth", accent: "#f3f4f6", bg1: "#27272a", bg2: "#09090b" },
];

export const WatchFaceCanvasCustomizer: React.FC<WatchFaceCustomizerProps> = ({
  onApplyFace,
  currentFaceId,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Customizer state
  const [faceName, setFaceName] = useState("Pro Chrono Custom");
  const [style, setStyle] = useState<"digital" | "analog" | "hybrid">("hybrid");
  const [selectedColor, setSelectedColor] = useState(COLOR_PRESETS[0]);
  const [accentColor, setAccentColor] = useState(COLOR_PRESETS[0].accent);
  const [showSteps, setShowSteps] = useState(true);
  const [showHeartRate, setShowHeartRate] = useState(true);
  const [showCalories, setShowCalories] = useState(true);
  const [showBattery, setShowBattery] = useState(true);
  const [showDate, setShowDate] = useState(true);
  const [showWeather, setShowWeather] = useState(true);
  const [bezelThickness, setBezelThickness] = useState(12);

  // Sample data to draw on canvas
  const sampleData = {
    steps: 8420,
    bpm: 74,
    kcal: 485,
    battery: 84,
    temp: 24,
  };

  // Draw the watch face on the HTML5 Canvas
  const renderWatchFace = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = width / 2 - bezelThickness;

    ctx.clearRect(0, 0, width, height);

    // 1. Draw Watch Outer Bezel
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, width / 2 - 2, 0, Math.PI * 2);
    ctx.fillStyle = "#18181b";
    ctx.fill();
    ctx.lineWidth = bezelThickness;
    ctx.strokeStyle = "#27272a";
    ctx.stroke();

    // Metallic highlight rim
    ctx.beginPath();
    ctx.arc(centerX, centerY, width / 2 - bezelThickness, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    ctx.stroke();
    ctx.restore();

    // 2. Watch Face Background Gradient
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.clip();

    const radialGrad = ctx.createRadialGradient(
      centerX - radius * 0.3,
      centerY - radius * 0.3,
      radius * 0.1,
      centerX,
      centerY,
      radius
    );
    radialGrad.addColorStop(0, selectedColor.bg1);
    radialGrad.addColorStop(1, selectedColor.bg2);
    ctx.fillStyle = radialGrad;
    ctx.fill();

    // Subtle carbon/grid texture
    ctx.strokeStyle = "rgba(255, 255, 255, 0.03)";
    ctx.lineWidth = 1;
    const gridSize = 16;
    for (let x = centerX - radius; x < centerX + radius; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, centerY - radius);
      ctx.lineTo(x, centerY + radius);
      ctx.stroke();
    }
    for (let y = centerY - radius; y < centerY + radius; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(centerX - radius, y);
      ctx.lineTo(centerX + radius, y);
      ctx.stroke();
    }

    // 3. Ambient Hour Tick Marks
    for (let i = 0; i < 60; i++) {
      const angle = (i * Math.PI) / 30;
      const isMajor = i % 5 === 0;
      const tickLength = isMajor ? 14 : 6;
      const tickWidth = isMajor ? 3 : 1;
      const innerR = radius - tickLength - 4;
      const outerR = radius - 4;

      const x1 = centerX + Math.cos(angle) * innerR;
      const y1 = centerY + Math.sin(angle) * innerR;
      const x2 = centerX + Math.cos(angle) * outerR;
      const y2 = centerY + Math.sin(angle) * outerR;

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = isMajor ? accentColor : "rgba(255, 255, 255, 0.25)";
      ctx.lineWidth = tickWidth;
      ctx.stroke();
    }

    // 4. Complications Progress Rings
    if (showSteps) {
      const stepRadius = radius - 26;
      const stepPct = Math.min(1, sampleData.steps / 10000);
      ctx.beginPath();
      ctx.arc(centerX, centerY, stepRadius, -Math.PI / 2, -Math.PI / 2 + stepPct * Math.PI * 1.5);
      ctx.lineWidth = 4;
      ctx.strokeStyle = accentColor;
      ctx.lineCap = "round";
      ctx.stroke();
    }

    if (showBattery) {
      const battRadius = radius - 34;
      const battPct = sampleData.battery / 100;
      ctx.beginPath();
      ctx.arc(centerX, centerY, battRadius, Math.PI, Math.PI + battPct * Math.PI * 0.8);
      ctx.lineWidth = 3;
      ctx.strokeStyle = sampleData.battery > 20 ? "#10b981" : "#f43f5e";
      ctx.lineCap = "round";
      ctx.stroke();
    }

    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();
    const timeStr = `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;

    // 5. Digital Time Display
    if (style === "digital" || style === "hybrid") {
      ctx.font = `bold ${style === "digital" ? 64 : 44}px 'Space Grotesk', system-ui, sans-serif`;
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // Glow effect
      ctx.shadowColor = accentColor;
      ctx.shadowBlur = 16;
      const textY = style === "digital" ? centerY - 10 : centerY - 32;
      ctx.fillText(timeStr, centerX, textY);
      ctx.shadowBlur = 0; // reset glow

      // Seconds pill
      ctx.font = "bold 14px system-ui";
      ctx.fillStyle = accentColor;
      ctx.fillText(`:${seconds.toString().padStart(2, "0")}`, centerX + (style === "digital" ? 95 : 72), textY);
    }

    // 6. Analog Hands
    if (style === "analog" || style === "hybrid") {
      const hourAngle = ((hours % 12) + minutes / 60) * ((Math.PI * 2) / 12) - Math.PI / 2;
      const minuteAngle = (minutes + seconds / 60) * ((Math.PI * 2) / 60) - Math.PI / 2;
      const secondAngle = seconds * ((Math.PI * 2) / 60) - Math.PI / 2;

      // Hour Hand
      ctx.beginPath();
      ctx.moveTo(centerX - Math.cos(hourAngle) * 14, centerY - Math.sin(hourAngle) * 14);
      ctx.lineTo(centerX + Math.cos(hourAngle) * (radius * 0.45), centerY + Math.sin(hourAngle) * (radius * 0.45));
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#f4f4f5";
      ctx.lineCap = "round";
      ctx.stroke();

      // Minute Hand
      ctx.beginPath();
      ctx.moveTo(centerX - Math.cos(minuteAngle) * 16, centerY - Math.sin(minuteAngle) * 16);
      ctx.lineTo(centerX + Math.cos(minuteAngle) * (radius * 0.68), centerY + Math.sin(minuteAngle) * (radius * 0.68));
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = "#e4e4e7";
      ctx.lineCap = "round";
      ctx.stroke();

      // Second Hand
      ctx.beginPath();
      ctx.moveTo(centerX - Math.cos(secondAngle) * 20, centerY - Math.sin(secondAngle) * 20);
      ctx.lineTo(centerX + Math.cos(secondAngle) * (radius * 0.78), centerY + Math.sin(secondAngle) * (radius * 0.78));
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = accentColor;
      ctx.stroke();

      // Center Pin
      ctx.beginPath();
      ctx.arc(centerX, centerY, 5, 0, Math.PI * 2);
      ctx.fillStyle = accentColor;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // 7. Date Complication
    if (showDate) {
      const dateStr = now.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }).toUpperCase();
      ctx.font = "bold 11px system-ui";
      ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
      ctx.textAlign = "center";
      ctx.fillText(dateStr, centerX, centerY + (style === "digital" ? -55 : 28));
    }

    // 8. Lower Complications Bar (HR, Steps, kcal, battery)
    const lowerY = centerY + (style === "digital" ? 48 : 64);
    const comps = [];
    if (showHeartRate) comps.push(`❤️ ${sampleData.bpm}`);
    if (showSteps) comps.push(`👟 ${sampleData.steps}`);
    if (showCalories) comps.push(`🔥 ${sampleData.kcal}`);

    if (comps.length > 0) {
      ctx.font = "bold 12px system-ui";
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.fillText(comps.join("   "), centerX, lowerY);
    }

    if (showBattery) {
      ctx.font = "10px system-ui";
      ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
      ctx.fillText(`⚡ ${sampleData.battery}%`, centerX, lowerY + 18);
    }

    // Glass Reflection Curvature
    const reflectionGrad = ctx.createLinearGradient(centerX - radius, centerY - radius, centerX + radius, centerY);
    reflectionGrad.addColorStop(0, "rgba(255, 255, 255, 0.12)");
    reflectionGrad.addColorStop(0.35, "rgba(255, 255, 255, 0.03)");
    reflectionGrad.addColorStop(0.36, "rgba(255, 255, 255, 0.0)");
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.fillStyle = reflectionGrad;
    ctx.fill();

    ctx.restore();
  }, [
    faceName,
    style,
    selectedColor,
    accentColor,
    showSteps,
    showHeartRate,
    showCalories,
    showBattery,
    showDate,
    showWeather,
    bezelThickness,
  ]);

  // Live timer tick for seconds hand and digits
  useEffect(() => {
    renderWatchFace();
    const interval = setInterval(renderWatchFace, 1000);
    return () => clearInterval(interval);
  }, [renderWatchFace]);

  // Export Watch Face Canvas as PNG
  const exportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const dataUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `${faceName.toLowerCase().replace(/\s+/g, "-")}-watchface.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast.success("Watch Face Exported", {
        description: `Saved as high-res PNG image (${canvas.width}x${canvas.height}px).`,
      });
    } catch (err) {
      toast.error("Export failed", { description: String(err) });
    }
  };

  // Save as Custom Face and Apply
  const applyCustomFace = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");

    const newFace: WatchFace = {
      id: `custom-canvas-${Date.now()}`,
      name: faceName,
      gradient: "from-primary via-accent to-primary",
      accent: accentColor,
      style,
      image: dataUrl,
      imageFit: "cover",
    };

    const currentCustom = loadCustomFaces();
    const updated = [newFace, ...currentCustom];
    saveCustomFaces(updated);

    if (onApplyFace) {
      onApplyFace(newFace);
    }
    window.dispatchEvent(new Event(EVT));
    toast.success("Watch Face Applied", {
      description: `"${faceName}" is now active on your FitFusion Watch.`,
    });
  };

  return (
    <div className="rounded-2xl border border-border/20 bg-card/60 backdrop-blur-xl p-5 shadow-lg space-y-6">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-border/10 pb-4">
        <div>
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <Palette className="h-4 w-4 text-primary" />
            Watch Face Canvas Studio
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Real-time interactive HTML5 canvas renderer with customizable complications and asset export.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={exportPng} className="h-8 gap-1.5 text-xs">
            <Download className="h-3.5 w-3.5" />
            Export PNG
          </Button>
          <Button size="sm" onClick={applyCustomFace} className="h-8 gap-1.5 text-xs font-semibold">
            <Check className="h-3.5 w-3.5" />
            Apply to Watch
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left: Live Canvas Preview */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center p-4 bg-background/40 rounded-2xl border border-border/10">
          <div className="relative p-2">
            <canvas
              ref={canvasRef}
              width={320}
              height={320}
              className="rounded-full shadow-2xl drop-shadow-[0_10px_25px_rgba(0,0,0,0.6)] cursor-pointer"
              title="Click to re-render"
              onClick={renderWatchFace}
            />
          </div>
          <div className="text-center mt-3">
            <div className="text-xs font-semibold text-foreground">{faceName}</div>
            <div className="text-[11px] text-muted-foreground">
              320 × 320 px · 60fps Tick · Live Complications
            </div>
          </div>
        </div>

        {/* Right: Customization Controls */}
        <div className="lg:col-span-7 space-y-4">
          {/* Face Name & Style */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Face Name</Label>
              <Input
                value={faceName}
                onChange={(e) => setFaceName(e.target.value)}
                className="h-8 text-xs"
                placeholder="Name your watch face"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Dial Style</Label>
              <div className="grid grid-cols-3 gap-1 bg-muted/20 p-0.5 rounded-lg border border-border/20">
                {(["hybrid", "digital", "analog"] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStyle(st)}
                    className={`py-1 text-xs font-semibold rounded-md capitalize transition-colors ${
                      style === st ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Color Presets */}
          <div className="space-y-2">
            <Label className="text-xs font-medium flex items-center justify-between">
              <span>Color Themes</span>
              <span className="text-[10px] text-muted-foreground">{selectedColor.name}</span>
            </Label>
            <div className="flex items-center gap-2 flex-wrap">
              {COLOR_PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => {
                    setSelectedColor(p);
                    setAccentColor(p.accent);
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition-all ${
                    selectedColor.name === p.name
                      ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
                      : "border-border/30 hover:border-border/60 text-muted-foreground"
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.accent }} />
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          {/* Complications Toggles */}
          <div className="space-y-2 pt-1 border-t border-border/10">
            <Label className="text-xs font-medium">Display Complications</Label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div className="flex items-center justify-between p-2 rounded-lg bg-background/50 border border-border/10">
                <span className="text-xs flex items-center gap-1.5">
                  <Footprints className="h-3 w-3 text-emerald-400" />
                  Steps Arc
                </span>
                <Switch checked={showSteps} onCheckedChange={setShowSteps} className="scale-75" />
              </div>

              <div className="flex items-center justify-between p-2 rounded-lg bg-background/50 border border-border/10">
                <span className="text-xs flex items-center gap-1.5">
                  <Heart className="h-3 w-3 text-rose-400" />
                  Heart Rate
                </span>
                <Switch checked={showHeartRate} onCheckedChange={setShowHeartRate} className="scale-75" />
              </div>

              <div className="flex items-center justify-between p-2 rounded-lg bg-background/50 border border-border/10">
                <span className="text-xs flex items-center gap-1.5">
                  <Flame className="h-3 w-3 text-amber-400" />
                  Calories
                </span>
                <Switch checked={showCalories} onCheckedChange={setShowCalories} className="scale-75" />
              </div>

              <div className="flex items-center justify-between p-2 rounded-lg bg-background/50 border border-border/10">
                <span className="text-xs flex items-center gap-1.5">
                  <Battery className="h-3 w-3 text-sky-400" />
                  Battery
                </span>
                <Switch checked={showBattery} onCheckedChange={setShowBattery} className="scale-75" />
              </div>

              <div className="flex items-center justify-between p-2 rounded-lg bg-background/50 border border-border/10">
                <span className="text-xs flex items-center gap-1.5">
                  <Calendar className="h-3 w-3 text-purple-400" />
                  Date
                </span>
                <Switch checked={showDate} onCheckedChange={setShowDate} className="scale-75" />
              </div>

              <div className="flex items-center justify-between p-2 rounded-lg bg-background/50 border border-border/10">
                <span className="text-xs flex items-center gap-1.5">
                  <CloudSun className="h-3 w-3 text-yellow-400" />
                  Weather
                </span>
                <Switch checked={showWeather} onCheckedChange={setShowWeather} className="scale-75" />
              </div>
            </div>
          </div>

          {/* Bezel Slider */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Bezel Thickness</span>
              <span className="font-mono text-foreground">{bezelThickness}px</span>
            </div>
            <Slider
              value={[bezelThickness]}
              min={6}
              max={22}
              step={1}
              onValueChange={(val) => setBezelThickness(val[0])}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
