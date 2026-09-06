import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";

/**
 * FitFusion Haptics Service
 * Safely executes Capacitor native haptic feedback with Web Navigator.vibrate fallback.
 */
class HapticsService {
  private isCapacitorAvailable(): boolean {
    return typeof window !== "undefined" && typeof (window as any).Capacitor !== "undefined";
  }

  /**
   * Light impact pulse (e.g. rep completed by AI pose tracker, button tap)
   */
  async triggerRepCompleted(): Promise<void> {
    try {
      if (this.isCapacitorAvailable()) {
        await Haptics.impact({ style: ImpactStyle.Light });
      } else if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(35);
      }
    } catch {
      // Gracefully ignore unsupported environments
    }
  }

  /**
   * Medium impact pulse (e.g. timer tick, lap completion)
   */
  async triggerMediumImpact(): Promise<void> {
    try {
      if (this.isCapacitorAvailable()) {
        await Haptics.impact({ style: ImpactStyle.Medium });
      } else if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(70);
      }
    } catch {}
  }

  /**
   * Success notification buzz (e.g. workout set finished, rest timer elapsed, goal hit)
   */
  async triggerWorkoutSetFinished(): Promise<void> {
    try {
      if (this.isCapacitorAvailable()) {
        await Haptics.notification({ type: NotificationType.Success });
      } else if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate([100, 60, 150]);
      }
    } catch {}
  }

  /**
   * Warning alert pattern (e.g. target heart rate zone exceeded, low watch battery)
   */
  async triggerHeartRateZoneExceeded(): Promise<void> {
    try {
      if (this.isCapacitorAvailable()) {
        await Haptics.notification({ type: NotificationType.Warning });
      } else if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate([120, 80, 120, 80, 200]);
      }
    } catch {}
  }

  /**
   * Low battery warning vibration
   */
  async triggerLowBattery(): Promise<void> {
    try {
      if (this.isCapacitorAvailable()) {
        await Haptics.notification({ type: NotificationType.Warning });
      } else if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate([150, 100, 150]);
      }
    } catch {}
  }

  /**
   * Emergency / Critical vibration alert
   */
  async triggerCriticalAlert(): Promise<void> {
    try {
      if (this.isCapacitorAvailable()) {
        await Haptics.notification({ type: NotificationType.Error });
      } else if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate([300, 100, 300, 100, 500]);
      }
    } catch {}
  }
}

export const haptics = new HapticsService();
