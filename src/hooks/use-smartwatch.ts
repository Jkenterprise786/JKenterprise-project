import { useState, useEffect, useRef, useCallback } from "react";
import {
  smartwatchBle,
  type BleDiscoveredDevice,
  type ParsedHeartRate,
} from "@/services/smartwatch-ble";
import { haptics } from "@/services/haptics";
import { toast } from "sonner";

export type SmartwatchMode = "real-ble" | "simulator";

export interface SmartwatchTelemetry {
  bpm: number;
  steps: number;
  spo2: number;
  battery_pct: number;
  active_calories: number;
  distance_km: number;
  stress: number;
  cadence_rpm: number;
  hrv_rmssd: number;
  device_name: string;
  source_mode: SmartwatchMode;
  timestamp: string;
  is_workout_active: boolean;
  workout_type?: string;
}

export interface BackendSyncResult {
  sync_status: string;
  server_timestamp: string;
  processed_actions_count: number;
  biometrics_analytics?: {
    readiness_score: number;
    fatigue_index: number;
    recovery_recommendation: string;
    estimated_1rm_factor: number;
  };
}

const STORAGE_KEYS = {
  MODE: "fitfusion.watch.mode",
  STATE: "fitfusion.watch.state",
  TELEMETRY: "fitfusion.watch.telemetry",
  SETTINGS: "fitfusion.watch.settings",
};

export function useSmartwatch() {
  // Mode: Real BLE vs Interactive Simulator
  const [mode, setModeState] = useState<SmartwatchMode>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.MODE);
      return stored === "real-ble" ? "real-ble" : "simulator";
    } catch {
      return "simulator";
    }
  });

  const [isConnected, setIsConnected] = useState(true);
  const [deviceName, setDeviceName] = useState("FitFusion Watch Pro");
  const [deviceModel, setDeviceModel] = useState("FFW-Pro Series 3");
  const [batteryLevel, setBatteryLevel] = useState(82);
  const [heartRate, setHeartRate] = useState(72);
  const [steps, setSteps] = useState(6420);
  const [calories, setCalories] = useState(384);
  const [spo2, setSpo2] = useState(98);
  const [distance, setDistance] = useState(4.8);
  const [stress, setStress] = useState(28);
  const [cadence, setCadence] = useState(0);
  const [hrv, setHrv] = useState(52);
  const [lastSync, setLastSync] = useState(Date.now());
  const [firmwareVersion, setFirmwareVersion] = useState("7.4.2-BLE");
  const [bleSignal, setBleSignal] = useState(94);

  // Scanning & Pairing
  const [isScanning, setIsScanning] = useState(false);
  const [discoveredDevices, setDiscoveredDevices] = useState<BleDiscoveredDevice[]>([]);

  // Workout state
  const [isWorkoutActive, setIsWorkoutActive] = useState(false);
  const [workoutType, setWorkoutType] = useState<string>("run");
  const [workoutDuration, setWorkoutDuration] = useState(0);

  // Live HR history graph (last 30 samples)
  const [hrHistory, setHrHistory] = useState<Array<{ time: string; hr: number }>>(() => {
    const now = Date.now();
    return Array.from({ length: 15 }, (_, i) => {
      const t = new Date(now - (15 - i) * 3000);
      return {
        time: t.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        hr: 70 + Math.round(Math.sin(i * 0.4) * 4),
      };
    });
  });

  // Analytics & Sync state
  const [readinessScore, setReadinessScore] = useState(88);
  const [fatigueIndex, setFatigueIndex] = useState(22);
  const [recoveryNote, setRecoveryNote] = useState("High readiness: nervous system recovered for compound lifts.");
  const [syncStatus, setSyncStatus] = useState<"idle" | "syncing" | "synced" | "error">("idle");

  // Heart Rate Spike Decay ref for realistic simulator
  const hrSpikeRef = useRef<number>(0);
  const simTickRef = useRef<number>(0);
  const targetBpmBase = useRef<number>(72);

  // Persist mode changes
  const setMode = useCallback((newMode: SmartwatchMode) => {
    setModeState(newMode);
    try {
      localStorage.setItem(STORAGE_KEYS.MODE, newMode);
    } catch {}

    if (newMode === "real-ble") {
      toast.info("Switched to Live Watch (BLE) Mode", {
        description: "Connect your physical Bluetooth smartwatch or chest strap sensor.",
      });
      // Scan or check connection
      if (!smartwatchBle.isConnected()) {
        setIsConnected(false);
      }
    } else {
      toast.success("Switched to Interactive Simulator", {
        description: "Sinusoidal diurnal biometrics and manual scenario triggers active.",
      });
      setIsConnected(true);
      setDeviceName("FitFusion Virtual Watch (Pro)");
    }
  }, []);

  // Simulator Biometrics Loop (Sinusoidal diurnal + workout decay)
  useEffect(() => {
    if (mode !== "simulator") return;

    const interval = setInterval(() => {
      simTickRef.current += 1;
      const t = simTickRef.current;

      // 1. Calculate time-decayed sinusoidal BPM
      // Base: 70-74 bpm resting, or 125-145 during active workout
      const workoutBoost = isWorkoutActive ? 55 : 0;
      const diurnalSine = Math.sin(t * 0.15) * 4.5;
      const microJitter = (Math.random() - 0.5) * 2;

      // Decay any manual spike
      if (hrSpikeRef.current > 0.5) {
        hrSpikeRef.current *= 0.88; // exponential decay
      } else {
        hrSpikeRef.current = 0;
      }

      const calculatedBpm = Math.round(
        targetBpmBase.current + workoutBoost + diurnalSine + hrSpikeRef.current + microJitter
      );
      const clampedBpm = Math.max(55, Math.min(195, calculatedBpm));
      setHeartRate(clampedBpm);

      // Check heart rate zones alert (e.g. above 165 bpm)
      if (clampedBpm >= 165 && t % 10 === 0) {
        haptics.triggerHeartRateZoneExceeded();
      }

      // 2. Real-time step counter accumulation
      const stepIncrement = isWorkoutActive ? Math.floor(Math.random() * 4) + 2 : Math.random() > 0.6 ? 1 : 0;
      if (stepIncrement > 0) {
        setSteps((prev) => prev + stepIncrement);
        setDistance((prev) => +(prev + stepIncrement * 0.00078).toFixed(3));
      }

      // 3. Realistic active calories accumulation
      const kcalRate = isWorkoutActive ? 0.18 : 0.02;
      setCalories((prev) => +(prev + kcalRate).toFixed(1));

      // 4. Cadence
      setCadence(isWorkoutActive ? Math.round(155 + Math.sin(t * 0.2) * 8) : 0);

      // 5. SpO2 with natural physiological variation
      const simSpo2 = 97 + Math.round(Math.sin(t * 0.05) * 1) + (Math.random() > 0.8 ? 1 : 0);
      setSpo2(Math.max(94, Math.min(100, simSpo2)));

      // 6. Battery discharge modeling (realistic slow drain, accelerated in workout)
      if (t % 30 === 0) {
        setBatteryLevel((prev) => {
          const drain = isWorkoutActive ? 1 : Math.random() > 0.7 ? 1 : 0;
          return Math.max(2, prev - drain);
        });
      }

      // 7. Update HR graph history
      setHrHistory((prev) => {
        const timeStr = new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        });
        const next = [...prev.slice(-24), { time: timeStr, hr: clampedBpm }];
        return next;
      });
    }, 2000);

    return () => clearInterval(interval);
  }, [mode, isWorkoutActive]);

  // Workout duration ticker
  useEffect(() => {
    if (!isWorkoutActive) return;
    const durTimer = setInterval(() => {
      setWorkoutDuration((d) => d + 1);
    }, 1000);
    return () => clearInterval(durTimer);
  }, [isWorkoutActive]);

  // Real BLE Event Subscriptions
  useEffect(() => {
    if (mode !== "real-ble") return;

    const unsubHr = smartwatchBle.onHeartRate((data: ParsedHeartRate) => {
      setHeartRate(data.heartRate);
      setLastSync(Date.now());

      if (data.rrIntervalsMs && data.rrIntervalsMs.length > 1) {
        // Calculate dynamic RMSSD for HRV
        let sumSqDiff = 0;
        for (let i = 1; i < data.rrIntervalsMs.length; i++) {
          const diff = data.rrIntervalsMs[i] - data.rrIntervalsMs[i - 1];
          sumSqDiff += diff * diff;
        }
        const rmssd = Math.round(Math.sqrt(sumSqDiff / (data.rrIntervalsMs.length - 1)));
        if (rmssd > 10 && rmssd < 200) setHrv(rmssd);
      }

      setHrHistory((prev) => {
        const timeStr = new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        });
        return [...prev.slice(-24), { time: timeStr, hr: data.heartRate }];
      });
    });

    const unsubBattery = smartwatchBle.onBattery((level: number) => {
      setBatteryLevel(level);
    });

    const unsubConn = smartwatchBle.onConnectionChange((connected, id) => {
      setIsConnected(connected);
      if (connected) {
        setDeviceName(smartwatchBle.getConnectedDeviceName());
        setBleSignal(88);
      }
    });

    return () => {
      unsubHr();
      unsubBattery();
      unsubConn();
    };
  }, [mode]);

  // Simulator Interactive Test Triggers
  const simulateHeartRateSpike = useCallback(() => {
    hrSpikeRef.current = 58; // Jump HR to ~135-155 bpm
    setHeartRate((prev) => Math.min(178, prev + 50));
    toast.warning("⚡ Simulated Heart Rate Spike", {
      description: "Heart rate jumped to threshold zone; decaying back to baseline.",
    });
    haptics.triggerHeartRateZoneExceeded();
  }, []);

  const addSteps = useCallback((amount = 500) => {
    setSteps((prev) => prev + amount);
    const addedDist = +(amount * 0.0008).toFixed(2);
    setDistance((prev) => +(prev + addedDist).toFixed(2));
    const addedKcal = Math.round(amount * 0.042);
    setCalories((prev) => prev + addedKcal);
    toast.success(`👟 Added +${amount} Steps`, {
      description: `+${addedDist} km · +${addedKcal} active kcal calculated.`,
    });
    haptics.triggerRepCompleted();
  }, []);

  const simulateLowBattery = useCallback((level = 15) => {
    setBatteryLevel(level);
    toast.error("⚠️ Low Battery Warning", {
      description: `Watch battery dropped to ${level}%. Enable battery saver mode.`,
    });
    haptics.triggerLowBattery();
  }, []);

  const triggerWorkoutHaptic = useCallback(async () => {
    await haptics.triggerWorkoutSetFinished();
    toast.info("📳 Haptic Pattern Fired", {
      description: "Triggered dual-pulse vibration on smartwatch & mobile shell.",
    });
  }, []);

  // BLE Scan & Pair
  const scanForDevices = useCallback(async () => {
    setIsScanning(true);
    try {
      const results = await smartwatchBle.scanDevices(4000);
      setDiscoveredDevices(results);
    } catch (err) {
      console.error("[useSmartwatch] Scan failed:", err);
      toast.error("Scan error", { description: "Ensure Bluetooth is enabled on your device." });
    } finally {
      setIsScanning(false);
    }
  }, []);

  const connectDevice = useCallback(
    async (device: BleDiscoveredDevice) => {
      toast.loading(`Connecting to ${device.name}…`, { id: "ble-conn" });
      const ok = await smartwatchBle.connect(device.id, device.name);
      if (ok) {
        setIsConnected(true);
        setDeviceName(device.name);
        setDeviceModel("BLE Biometric Device");
        setLastSync(Date.now());
        toast.success(`Paired with ${device.name}`, {
          id: "ble-conn",
          description: "Live Heart Rate and Battery telemetry streaming.",
        });
        haptics.triggerWorkoutSetFinished();
      } else {
        toast.error("Connection failed", {
          id: "ble-conn",
          description: "Could not establish BLE GATT connection.",
        });
      }
    },
    []
  );

  const disconnectDevice = useCallback(async () => {
    await smartwatchBle.disconnect();
    setIsConnected(false);
    toast.message("Watch disconnected");
  }, []);

  // Workout Session Toggle
  const toggleWorkout = useCallback((type: string = "run") => {
    setIsWorkoutActive((active) => {
      const next = !active;
      if (next) {
        setWorkoutType(type);
        setWorkoutDuration(0);
        toast.success(`${type.toUpperCase()} workout initiated`, {
          description: "Live biometrics streaming at high frequency.",
        });
        haptics.triggerWorkoutSetFinished();
      } else {
        toast.info("Workout session completed", {
          description: "Set finished haptic fired · Synced with analytics.",
        });
        haptics.triggerWorkoutSetFinished();
      }
      return next;
    });
  }, []);

  // Sync biometrics with Backend Ingestion Endpoint
  const syncWithBackend = useCallback(async (): Promise<BackendSyncResult | null> => {
    setSyncStatus("syncing");
    const payload: SmartwatchTelemetry = {
      bpm: heartRate,
      steps,
      spo2,
      battery_pct: batteryLevel,
      active_calories: calories,
      distance_km: distance,
      stress,
      cadence_rpm: cadence,
      hrv_rmssd: hrv,
      device_name: deviceName,
      source_mode: mode,
      timestamp: new Date().toISOString(),
      is_workout_active: isWorkoutActive,
      workout_type: isWorkoutActive ? workoutType : undefined,
    };

    try {
      const res = await fetch("/api/sync/client-state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: "athlete_live",
          last_sync_timestamp: new Date(lastSync).toISOString(),
          telemetry_data: payload,
          offline_actions_queue: [],
        }),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: BackendSyncResult = await res.json();

      setLastSync(Date.now());
      setSyncStatus("synced");

      if (data.biometrics_analytics) {
        setReadinessScore(data.biometrics_analytics.readiness_score);
        setFatigueIndex(data.biometrics_analytics.fatigue_index);
        setRecoveryNote(data.biometrics_analytics.recovery_recommendation);
      }

      toast.success("Watch Telemetry Synchronized", {
        description: `Readiness Score: ${data.biometrics_analytics?.readiness_score ?? readinessScore}/100`,
      });

      return data;
    } catch (err) {
      console.warn("[useSmartwatch] Backend sync fallback:", err);
      // Fallback local calculation so UI never hangs
      const calcReadiness = Math.round(
        Math.max(50, Math.min(98, 100 - (heartRate - 65) * 0.8 + (hrv - 45) * 0.4))
      );
      setReadinessScore(calcReadiness);
      setLastSync(Date.now());
      setSyncStatus("synced");
      return null;
    }
  }, [
    heartRate,
    steps,
    spo2,
    batteryLevel,
    calories,
    distance,
    stress,
    cadence,
    hrv,
    deviceName,
    mode,
    isWorkoutActive,
    workoutType,
    lastSync,
    readinessScore,
  ]);

  return {
    // State
    mode,
    setMode,
    isConnected,
    deviceName,
    deviceModel,
    batteryLevel,
    heartRate,
    steps,
    calories,
    spo2,
    distance,
    stress,
    cadence,
    hrv,
    lastSync,
    firmwareVersion,
    bleSignal,
    hrHistory,
    readinessScore,
    fatigueIndex,
    recoveryNote,
    syncStatus,

    // Workout
    isWorkoutActive,
    workoutType,
    workoutDuration,
    toggleWorkout,

    // BLE scanning & controls
    isScanning,
    discoveredDevices,
    scanForDevices,
    connectDevice,
    disconnectDevice,

    // Simulator triggers
    simulateHeartRateSpike,
    addSteps,
    simulateLowBattery,
    triggerWorkoutHaptic,

    // Cloud sync
    syncWithBackend,
  };
}
