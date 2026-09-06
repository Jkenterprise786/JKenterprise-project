import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useTransform,
  MotionValue,
  useSpring,
  useReducedMotion,
} from "framer-motion";
import {
  Home,
  Dumbbell,
  BarChart3,
  User,
  MessageCircle,
  Plus,
  Settings,
  Trophy,
  Shield,
  Brain,
  Bell,
  Mic,
  Calculator,
  Apple,
  TrendingUp,
  FolderLock,
  Sparkles,
  Zap,
  Search,
  Play,
  Flame,
  Target,
  LogOut,
  CreditCard,
  Lock,
  X,
  Timer,
  Activity,
  Leaf,
  Download,
  LayoutGrid,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { MobileAIAssistant } from "@/components/mobile/mobile-ai-assistant";
import { MobileSecurityCenter } from "@/components/mobile/mobile-security-center";
import { FitnessFusionLogo } from "@/components/fitness-fusion-logo";
import { prefetchRoute } from "@/utils/route-prefetch";
import { PwaInstallDialog } from "@/components/pwa/pwa-install-dialog";

/* ------------------------------------------------------------------ */
/*  Utilities                                                          */
/* ------------------------------------------------------------------ */

/** Very subtle haptic feedback (Android only, silently ignored elsewhere). */
const haptic = (ms = 10) => {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(ms);
    }
  } catch {
    /* noop */
  }
};

/** Detect coarse pointer (mobile / touch) once — used to skip mouse tracking. */
const useIsTouchDevice = () => {
  const [touch, setTouch] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(pointer: coarse)");
    setTouch(mq.matches);
    const handler = (e: MediaQueryListEvent) => setTouch(e.matches);
    mq.addEventListener?.("change", handler);
    return () => mq.removeEventListener?.("change", handler);
  }, []);
  return touch;
};

/** Track document visibility so we can pause idle animations. */
const useDocumentVisible = () => {
  const [visible, setVisible] = useState(
    typeof document === "undefined" ? true : !document.hidden,
  );
  useEffect(() => {
    const handler = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", handler);
    return () => document.removeEventListener("visibilitychange", handler);
  }, []);
  return visible;
};

/* ------------------------------------------------------------------ */
/*  Nav data                                                           */
/* ------------------------------------------------------------------ */

interface NavItem {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  activeGradient: string;
  accentColor: string;
  idleBg: string;
  idleBorder: string;
  idleIconColor: string;
  idleGlow: string;
  glowColor: string;
  iconGlow: string;
}

const NAV_ITEMS: readonly NavItem[] = [
  {
    href: "/",
    icon: Home,
    label: "Home",
    activeGradient: "from-blue-600 via-sky-500 to-cyan-400",
    accentColor: "210 100% 56%",
    idleBg: "bg-sky-500/10 dark:bg-sky-500/15",
    idleBorder: "border-sky-500/30 dark:border-sky-400/25",
    idleIconColor: "text-sky-600 dark:text-sky-400",
    idleGlow: "shadow-[0_2px_8px_rgba(14,165,233,0.15)]",
    glowColor: "rgba(14, 165, 233, 0.45)",
    iconGlow: "drop-shadow-[0_1px_4px_rgba(14,165,233,0.4)]",
  },
  {
    href: "/workouts",
    icon: Dumbbell,
    label: "Workouts",
    activeGradient: "from-orange-600 via-amber-500 to-red-500",
    accentColor: "24 95% 53%",
    idleBg: "bg-orange-500/10 dark:bg-orange-500/15",
    idleBorder: "border-orange-500/30 dark:border-orange-400/25",
    idleIconColor: "text-orange-600 dark:text-amber-400",
    idleGlow: "shadow-[0_2px_8px_rgba(249,115,22,0.15)]",
    glowColor: "rgba(249, 115, 22, 0.45)",
    iconGlow: "drop-shadow-[0_1px_4px_rgba(249,115,22,0.4)]",
  },
  {
    href: "/progress",
    icon: BarChart3,
    label: "Progress",
    activeGradient: "from-emerald-600 via-teal-500 to-green-400",
    accentColor: "160 84% 39%",
    idleBg: "bg-emerald-500/10 dark:bg-emerald-500/15",
    idleBorder: "border-emerald-500/30 dark:border-emerald-400/25",
    idleIconColor: "text-emerald-600 dark:text-emerald-400",
    idleGlow: "shadow-[0_2px_8px_rgba(16,185,129,0.15)]",
    glowColor: "rgba(16, 185, 129, 0.45)",
    iconGlow: "drop-shadow-[0_1px_4px_rgba(16,185,129,0.4)]",
  },
  {
    href: "/chat",
    icon: MessageCircle,
    label: "Chat",
    activeGradient: "from-purple-600 via-violet-500 to-pink-500",
    accentColor: "271 91% 65%",
    idleBg: "bg-purple-500/10 dark:bg-purple-500/15",
    idleBorder: "border-purple-500/30 dark:border-purple-400/25",
    idleIconColor: "text-purple-600 dark:text-pink-400",
    idleGlow: "shadow-[0_2px_8px_rgba(168,85,247,0.15)]",
    glowColor: "rgba(168, 85, 247, 0.45)",
    iconGlow: "drop-shadow-[0_1px_4px_rgba(168,85,247,0.4)]",
  },
  {
    href: "/profile",
    icon: User,
    label: "Profile",
    activeGradient: "from-indigo-600 via-violet-500 to-blue-500",
    accentColor: "239 84% 67%",
    idleBg: "bg-indigo-500/10 dark:bg-indigo-500/15",
    idleBorder: "border-indigo-500/30 dark:border-indigo-400/25",
    idleIconColor: "text-indigo-600 dark:text-indigo-400",
    idleGlow: "shadow-[0_2px_8px_rgba(99,102,241,0.15)]",
    glowColor: "rgba(99, 102, 241, 0.45)",
    iconGlow: "drop-shadow-[0_1px_4px_rgba(99,102,241,0.4)]",
  },
];

const ADDITIONAL_ITEMS = [
  { href: "/nutrition", icon: Apple, label: "Nutrition", color: "from-emerald-500 to-lime-600", iconColor: "text-emerald-500 dark:text-emerald-400", tileBg: "bg-emerald-500/10 border-emerald-500/25 hover:border-emerald-500/40" },
  { href: "/progress-tracker", icon: TrendingUp, label: "Tracker", color: "from-indigo-500 to-violet-600", iconColor: "text-indigo-500 dark:text-indigo-400", tileBg: "bg-indigo-500/10 border-indigo-500/25 hover:border-indigo-500/40" },
  { href: "/tools", icon: Calculator, label: "Tools", color: "from-cyan-500 to-blue-600", iconColor: "text-cyan-500 dark:text-cyan-400", tileBg: "bg-cyan-500/10 border-cyan-500/25 hover:border-cyan-500/40" },
  { href: "/vault", icon: FolderLock, label: "Vault", color: "from-amber-500 to-orange-600", iconColor: "text-amber-500 dark:text-amber-400", tileBg: "bg-amber-500/10 border-amber-500/25 hover:border-amber-500/40" },
  { href: "/subscription", icon: Trophy, label: "Premium", color: "from-yellow-500 to-amber-600", iconColor: "text-yellow-500 dark:text-yellow-400", tileBg: "bg-yellow-500/10 border-yellow-500/25 hover:border-yellow-500/40" },
  { href: "/settings", icon: Settings, label: "Settings", color: "from-slate-500 to-zinc-600", iconColor: "text-slate-500 dark:text-slate-400", tileBg: "bg-slate-500/10 border-slate-500/25 hover:border-slate-500/40" },
] as const;

/** Long-press context menus per route. */
const LONG_PRESS_MENUS: Record<string, { label: string; icon: React.ComponentType<{ className?: string }>; color?: string; to?: string; run?: () => void }[]> = {
  "/": [
    { label: "Daily Summary", icon: Sparkles, color: "text-sky-500 bg-sky-500/10 border border-sky-500/20", to: "/progress" },
    { label: "Quick Workout", icon: Flame, color: "text-orange-500 bg-orange-500/10 border border-orange-500/20", to: "/workouts?mode=quick" },
    { label: "AI Coach", icon: Brain, color: "text-purple-500 bg-purple-500/10 border border-purple-500/20", to: "/chat?coach=1" },
  ],
  "/workouts": [
    { label: "Quick Workout", icon: Play, color: "text-orange-500 bg-orange-500/10 border border-orange-500/20", to: "/workouts?mode=quick" },
    { label: "HIIT Session", icon: Flame, color: "text-red-500 bg-red-500/10 border border-red-500/20", to: "/workouts?type=hiit" },
    { label: "Strength Training", icon: Dumbbell, color: "text-amber-500 bg-amber-500/10 border border-amber-500/20", to: "/workouts?type=strength" },
    { label: "Yoga Flow", icon: Leaf, color: "text-emerald-500 bg-emerald-500/10 border border-emerald-500/20", to: "/workouts?type=yoga" },
    { label: "Recovery Stretch", icon: Activity, color: "text-cyan-500 bg-cyan-500/10 border border-cyan-500/20", to: "/workouts?type=stretch" },
  ],
  "/progress": [
    { label: "Workout History", icon: TrendingUp, color: "text-emerald-500 bg-emerald-500/10 border border-emerald-500/20", to: "/progress-tracker" },
    { label: "Fitness Goals", icon: Target, color: "text-teal-500 bg-teal-500/10 border border-teal-500/20", to: "/progress" },
    { label: "Nutrition Log", icon: Apple, color: "text-lime-500 bg-lime-500/10 border border-lime-500/20", to: "/nutrition" },
  ],
  "/chat": [
    { label: "New Consultation", icon: MessageCircle, color: "text-purple-500 bg-purple-500/10 border border-purple-500/20", to: "/chat?new=1" },
    { label: "AI Fitness Coach", icon: Brain, color: "text-pink-500 bg-pink-500/10 border border-pink-500/20", to: "/chat?coach=1" },
    { label: "Alerts & Updates", icon: Bell, color: "text-indigo-500 bg-indigo-500/10 border border-indigo-500/20", to: "/notifications" },
  ],
  "/profile": [
    { label: "Account Settings", icon: Settings, color: "text-slate-500 bg-slate-500/10 border border-slate-500/20", to: "/settings" },
    { label: "VIP Subscription", icon: Trophy, color: "text-amber-500 bg-amber-500/10 border border-amber-500/20", to: "/subscription" },
    { label: "Privacy Vault", icon: Lock, color: "text-blue-500 bg-blue-500/10 border border-blue-500/20", to: "/vault" },
  ],
};

/* ------------------------------------------------------------------ */
/*  DockIcon — memoized + colorful + smooth spring animation           */
/* ------------------------------------------------------------------ */

interface DockIconProps {
  mouseX: MotionValue<number>;
  item: NavItem;
  isActive: boolean;
  enableMagnify: boolean;
  onLongPress?: (item: NavItem, rect: DOMRect) => void;
  progress?: number; // 0..100 optional ring
}

const DockIcon = memo(function DockIcon({
  mouseX,
  item,
  isActive,
  enableMagnify,
  onLongPress,
  progress,
}: DockIconProps) {
  const ref = useRef<HTMLAnchorElement>(null);
  const pressTimer = useRef<number | null>(null);
  const longPressed = useRef(false);

  // Magnification (desktop only) — cheap: transform + spring
  const distance = useTransform(mouseX, (val) => {
    if (!enableMagnify || val === Infinity) return 0;
    const b = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
    return val - b.x - b.width / 2;
  });
  const sizeRaw = useTransform(distance, [-120, 0, 120], [40, enableMagnify ? 58 : 42, 40]);
  const liftRaw = useTransform(distance, [-120, 0, 120], [0, enableMagnify ? -8 : 0, 0]);
  const sizePx = useSpring(sizeRaw, { mass: 0.1, stiffness: 200, damping: 15 });
  const lift = useSpring(liftRaw, { mass: 0.1, stiffness: 200, damping: 15 });

  const startLongPress = useCallback(() => {
    if (!onLongPress) return;
    longPressed.current = false;
    pressTimer.current = window.setTimeout(() => {
      longPressed.current = true;
      haptic(15);
      const rect = ref.current?.getBoundingClientRect();
      if (rect) onLongPress(item, rect);
    }, 450);
  }, [item, onLongPress]);

  const cancelLongPress = useCallback(() => {
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
  }, []);

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (longPressed.current) {
        e.preventDefault();
        longPressed.current = false;
        return;
      }
      haptic(8);
    },
    [],
  );

  const Icon = item.icon;
  const showRing = typeof progress === "number" && progress > 0 && item.href === "/workouts";

  return (
    <Link
      ref={ref}
      to={item.href}
      onMouseEnter={() => prefetchRoute(item.href)}
      onTouchStart={() => {
        prefetchRoute(item.href);
        startLongPress();
      }}
      onTouchEnd={cancelLongPress}
      onTouchMove={cancelLongPress}
      onTouchCancel={cancelLongPress}
      onMouseDown={startLongPress}
      onMouseUp={cancelLongPress}
      onMouseLeave={cancelLongPress}
      onClick={handleClick}
      className="flex flex-col items-center justify-end gap-0.5 flex-1 min-w-0 basis-0 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 rounded-2xl group"
      aria-label={item.label}
      aria-current={isActive ? "page" : undefined}
    >
      <motion.div
        style={{ width: sizePx, height: sizePx, y: lift, willChange: "transform" }}
        whileTap={{ scale: 0.82 }}
        className={cn(
          "relative flex items-center justify-center rounded-2xl border transition-all duration-200 overflow-hidden",
          isActive
            ? "border-white/70 shadow-[0_4px_22px_rgba(0,0,0,0.25),inset_0_1.5px_2.5px_rgba(255,255,255,0.85)]"
            : "bg-white/[0.14] dark:bg-white/[0.06] backdrop-blur-2xl border-white/50 dark:border-white/25 shadow-[inset_0_1.5px_2px_rgba(255,255,255,0.7),0_2px_8px_rgba(0,0,0,0.06)] hover:bg-white/[0.25] dark:hover:bg-white/[0.12] hover:border-white/65",
        )}
      >
        {/* Workout progress ring (SVG, no continuous animation) */}
        {showRing && (
          <svg
            className="absolute inset-0 -rotate-90 pointer-events-none"
            viewBox="0 0 44 44"
            aria-hidden="true"
          >
            <circle cx="22" cy="22" r="19" fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="2.5" />
            <motion.circle
              cx="22"
              cy="22"
              r="19"
              fill="none"
              stroke="url(#dockRing)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 19}
              initial={{ strokeDashoffset: 2 * Math.PI * 19 }}
              animate={{ strokeDashoffset: 2 * Math.PI * 19 * (1 - progress! / 100) }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            />
            <defs>
              <linearGradient id="dockRing" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#f97316" />
                <stop offset="100%" stopColor="#ef4444" />
              </linearGradient>
            </defs>
          </svg>
        )}

        {isActive ? (
          <>
            <motion.div
              layoutId="dock-active-capsule"
              className={cn("absolute inset-0 bg-gradient-to-br", item.activeGradient)}
              transition={{ type: "spring", stiffness: 420, damping: 30 }}
            />
            {/* Top specular highlight line for glass depth */}
            <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 to-transparent rounded-t-2xl pointer-events-none" />
            {/* Diffused colorful neon glow */}
            <motion.div
              layoutId="dock-active-glow"
              className="absolute -inset-2 rounded-3xl blur-lg pointer-events-none"
              style={{ backgroundColor: item.glowColor }}
              transition={{ type: "spring", stiffness: 420, damping: 30 }}
            />
            <motion.div
              animate={{ scale: [0.85, 1.15, 1], y: [0, -2, 0] }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="relative z-10 flex items-center justify-center"
            >
              <Icon className="h-5 w-5 text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]" />
            </motion.div>
            <motion.span
              layoutId="dock-active-dot"
              className="absolute -bottom-1 w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.95)]"
              transition={{ type: "spring", stiffness: 450, damping: 28 }}
            />
          </>
        ) : (
          <motion.div
            whileHover={{ scale: 1.12, rotate: [0, -6, 6, 0] }}
            transition={{ duration: 0.3 }}
            className="relative z-10 flex items-center justify-center"
          >
            <Icon className={cn("h-5 w-5 transition-transform duration-200", item.idleIconColor, item.iconGlow)} />
          </motion.div>
        )}
      </motion.div>
      <span
        className={cn(
          "text-[9.5px] tracking-tight max-w-full truncate leading-none transition-colors duration-200",
          isActive
            ? "font-bold text-foreground drop-shadow-sm"
            : "font-medium text-muted-foreground/80 group-hover:text-foreground",
        )}
      >
        {item.label}
      </span>
    </Link>
  );
});

/* ------------------------------------------------------------------ */
/*  Main component                                                     */
/* ------------------------------------------------------------------ */

const SUGGESTIONS = [
  { icon: "💪", text: "Continue today's workout" },
  { icon: "🔥", text: "Streak: keep the momentum going" },
  { icon: "🥗", text: "Log your next meal" },
  { icon: "🤖", text: "AI has a new recommendation" },
];

export function MobileNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const isTouch = useIsTouchDevice();
  const reduceMotion = useReducedMotion();
  const pageVisible = useDocumentVisible();

  const [showMore, setShowMore] = useState(false);
  const [showAIAssistant, setShowAIAssistant] = useState(false);
  const [showSecurity, setShowSecurity] = useState(false);
  const [showQuickLaunch, setShowQuickLaunch] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showInstall, setShowInstall] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [longPressMenu, setLongPressMenu] = useState<{
    item: NavItem;
    rect: DOMRect;
  } | null>(null);

  // Dynamic state: notifications & AI new badge
  const [notifications, setNotifications] = useState(0);
  const [notificationType, setNotificationType] = useState<
    "message" | "workout" | "goal" | "ai" | null
  >(null);
  const [showAiNew, setShowAiNew] = useState(true);

  // Workout progress ring — reads from localStorage; refreshes on focus/route change
  const [workoutProgress, setWorkoutProgress] = useState(0);

  // Scroll morph (Apple-style dock compact on scroll down)
  const [compact, setCompact] = useState(false);

  // Force hidden state (e.g., when mobile settings menu drawer is opened)
  const [dockHidden, setDockHidden] = useState(false);

  useEffect(() => {
    const handleDockToggle = (e: Event) => {
      const customEvent = e as CustomEvent<{ hide?: boolean }>;
      setDockHidden(Boolean(customEvent.detail?.hide));
    };
    window.addEventListener("fitfusion-hide-dock", handleDockToggle);
    return () => {
      window.removeEventListener("fitfusion-hide-dock", handleDockToggle);
    };
  }, []);

  // Context-aware suggestion
  const [suggestionIdx, setSuggestionIdx] = useState<number | null>(null);

  const mouseX = useMotionValue(Infinity);
  const enableMagnify = !isTouch && !reduceMotion;

  /* -------- Hydrate persisted flags -------- */
  useEffect(() => {
    try {
      setShowAiNew(localStorage.getItem("nav.ai.opened") !== "1");
      const raw = localStorage.getItem("nav.notifications");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.count === "number") setNotifications(parsed.count);
        if (parsed.type) setNotificationType(parsed.type);
      }
      const wp = Number(localStorage.getItem("workout.progress") || 0);
      if (!Number.isNaN(wp)) setWorkoutProgress(Math.max(0, Math.min(100, wp)));
    } catch {
      /* ignore */
    }
  }, [location.pathname]);

  /* -------- Ambient pulse on center logo (paused when hidden / reduced motion) -------- */
  const [pulse, setPulse] = useState(false);
  useEffect(() => {
    if (!pageVisible || reduceMotion) return;
    const id = window.setInterval(() => {
      setPulse(true);
      window.setTimeout(() => setPulse(false), 1200);
    }, 12000);
    return () => window.clearInterval(id);
  }, [pageVisible, reduceMotion]);

  /* -------- Apple-style scroll morph -------- */
  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;
    let currentCompact = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const y = window.scrollY;
        const goingDown = y > lastY + 4 && y > 60;
        const goingUp = y < lastY - 4;
        if (goingDown && !currentCompact) {
          currentCompact = true;
          setCompact(true);
        } else if (goingUp && currentCompact) {
          currentCompact = false;
          setCompact(false);
        }
        lastY = y;
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* -------- Context-aware suggestion (visible once per session, auto-hide) -------- */
  useEffect(() => {
    if (reduceMotion) return;
    const seen = sessionStorage.getItem("nav.suggested");
    if (seen) return;
    const showTimer = window.setTimeout(() => {
      setSuggestionIdx(Math.floor(Math.random() * SUGGESTIONS.length));
      sessionStorage.setItem("nav.suggested", "1");
      window.setTimeout(() => setSuggestionIdx(null), 5000);
    }, 3500);
    return () => window.clearTimeout(showTimer);
  }, [reduceMotion]);

  /* -------- Horizontal swipe navigation between main tabs -------- */
  useEffect(() => {
    if (!isTouch) return;
    let sx = 0;
    let sy = 0;
    let sTime = 0;
    const routes = NAV_ITEMS.map((i) => i.href);

    const start = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      sTime = Date.now();
    };
    const end = (e: TouchEvent) => {
      if (!sTime) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - sx;
      const dy = t.clientY - sy;
      const dt = Date.now() - sTime;
      sTime = 0;
      // Horizontal, quick, not vertical scroll
      if (dt > 500) return;
      if (Math.abs(dx) < 80 || Math.abs(dy) > 60) return;
      // Ignore swipes that start on interactive scroll-x elements
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-no-swipe], input, textarea, [contenteditable='true']")) return;

      const idx = routes.indexOf(location.pathname);
      if (idx === -1) return;
      const next = dx < 0 ? idx + 1 : idx - 1;
      if (next < 0 || next >= routes.length) return;
      haptic(10);
      navigate(routes[next]);
    };

    window.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchend", end, { passive: true });
    return () => {
      window.removeEventListener("touchstart", start);
      window.removeEventListener("touchend", end);
    };
  }, [isTouch, location.pathname, navigate]);

  /* -------- Dynamic accent color per page -------- */
  const activeItem = useMemo(
    () => NAV_ITEMS.find((i) => i.href === location.pathname) ?? NAV_ITEMS[0],
    [location.pathname],
  );

  /* -------- Memoized handlers / arrays -------- */
  const openAI = useCallback(() => {
    setShowQuickLaunch(false);
    setShowAIAssistant(true);
    if (showAiNew) {
      try {
        localStorage.setItem("nav.ai.opened", "1");
      } catch {}
      setShowAiNew(false);
    }
  }, [showAiNew]);

  const openVoice = useCallback(() => {
    setShowQuickLaunch(false);
    haptic(10);
    const SR =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SR) {
      // Fallback — open AI assistant with mic hint
      setShowAIAssistant(true);
      return;
    }
    try {
      const rec = new SR();
      rec.lang = "en-US";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev: any) => {
        const q = ev.results[0][0].transcript;
        setSearchQuery(q);
        setShowSearch(true);
      };
      rec.onerror = () => setShowAIAssistant(true);
      rec.start();
    } catch {
      setShowAIAssistant(true);
    }
  }, []);

  const quickActions = useMemo(
    () => [
      {
        id: "ai-assistant",
        icon: Brain,
        label: "AI Coach",
        action: openAI,
        badge: showAiNew ? "NEW" : null,
        gradient: "from-violet-500 via-purple-600 to-fuchsia-500",
        tileBg: "bg-gradient-to-br from-violet-500/15 via-purple-500/10 to-transparent border-violet-500/30 hover:border-violet-500/50",
        iconColor: "text-white",
        glow: "shadow-violet-500/30",
      },
      {
        id: "security",
        icon: Shield,
        label: "Security",
        action: () => {
          setShowQuickLaunch(false);
          setShowSecurity(true);
        },
        badge: "SHIELD",
        gradient: "from-emerald-500 via-teal-600 to-cyan-500",
        tileBg: "bg-gradient-to-br from-emerald-500/15 via-teal-500/10 to-transparent border-emerald-500/30 hover:border-emerald-500/50",
        iconColor: "text-white",
        glow: "shadow-emerald-500/30",
      },
      {
        id: "voice",
        icon: Mic,
        label: "Voice",
        action: openVoice,
        badge: "AI",
        gradient: "from-amber-500 via-orange-500 to-red-500",
        tileBg: "bg-gradient-to-br from-amber-500/15 via-orange-500/10 to-transparent border-amber-500/30 hover:border-amber-500/50",
        iconColor: "text-white",
        glow: "shadow-amber-500/30",
      },
      {
        id: "quick-workout",
        icon: Flame,
        label: "Workout",
        action: () => {
          setShowQuickLaunch(false);
          navigate("/workouts?quick=true");
        },
        badge: "FAST",
        gradient: "from-rose-500 via-red-500 to-orange-500",
        tileBg: "bg-gradient-to-br from-rose-500/15 via-red-500/10 to-transparent border-rose-500/30 hover:border-rose-500/50",
        iconColor: "text-white",
        glow: "shadow-rose-500/30",
      },
      {
        id: "search",
        icon: Search,
        label: "Search",
        action: () => {
          setShowQuickLaunch(false);
          setShowSearch(true);
        },
        badge: null,
        gradient: "from-sky-500 via-blue-600 to-indigo-600",
        tileBg: "bg-gradient-to-br from-sky-500/15 via-blue-500/10 to-transparent border-sky-500/30 hover:border-sky-500/50",
        iconColor: "text-white",
        glow: "shadow-sky-500/30",
      },
      {
        id: "notifications",
        icon: Bell,
        label: "Alerts",
        action: () => {
          setShowQuickLaunch(false);
          navigate("/notifications");
        },
        badge: notifications > 0 ? String(notifications) : null,
        gradient: "from-pink-500 via-fuchsia-600 to-purple-600",
        tileBg: "bg-gradient-to-br from-pink-500/15 via-purple-500/10 to-transparent border-pink-500/30 hover:border-pink-500/50",
        iconColor: "text-white",
        glow: "shadow-pink-500/30",
      },
    ],
    [openAI, openVoice, navigate, notifications, showAiNew],
  );

  const moreActions = useMemo(
    () => [
      {
        id: "ai-assistant",
        icon: Brain,
        label: "AI Coach",
        action: () => {
          setShowMore(false);
          openAI();
        },
        badge: showAiNew ? "NEW" : null,
        gradient: "from-violet-500 via-purple-600 to-fuchsia-500",
        tileBg: "bg-gradient-to-br from-violet-500/15 via-purple-500/10 to-transparent border-violet-500/30 hover:border-violet-500/50",
        glow: "shadow-violet-500/25",
        subtitle: "Personal trainer AI",
      },
      {
        id: "security",
        icon: Shield,
        label: "Security Center",
        action: () => {
          setShowMore(false);
          setShowSecurity(true);
        },
        badge: "SHIELD",
        gradient: "from-emerald-500 via-teal-600 to-cyan-500",
        tileBg: "bg-gradient-to-br from-emerald-500/15 via-teal-500/10 to-transparent border-emerald-500/30 hover:border-emerald-500/50",
        glow: "shadow-emerald-500/25",
        subtitle: "Biometrics & Privacy",
      },
      {
        id: "voice",
        icon: Mic,
        label: "Voice Commands",
        action: () => {
          setShowMore(false);
          openVoice();
        },
        badge: "VOICE",
        gradient: "from-amber-500 via-orange-500 to-red-500",
        tileBg: "bg-gradient-to-br from-amber-500/15 via-orange-500/10 to-transparent border-amber-500/30 hover:border-amber-500/50",
        glow: "shadow-amber-500/25",
        subtitle: "Hands-free fitness",
      },
      {
        id: "quick-workout",
        icon: Flame,
        label: "Quick Workout",
        action: () => {
          setShowMore(false);
          navigate("/workouts?quick=true");
        },
        badge: "FAST",
        gradient: "from-rose-500 via-red-500 to-orange-500",
        tileBg: "bg-gradient-to-br from-rose-500/15 via-red-500/10 to-transparent border-rose-500/30 hover:border-rose-500/50",
        glow: "shadow-rose-500/25",
        subtitle: "Express session",
      },
      {
        id: "install-app",
        icon: Download,
        label: "Install App",
        action: () => {
          setShowMore(false);
          setShowInstall(true);
        },
        badge: "PWA",
        gradient: "from-sky-500 via-blue-600 to-indigo-600",
        tileBg: "bg-gradient-to-br from-sky-500/15 via-blue-500/10 to-transparent border-sky-500/30 hover:border-sky-500/50",
        glow: "shadow-sky-500/25",
        subtitle: "Add to home screen",
      },
      {
        id: "notifications",
        icon: Bell,
        label: "Notifications",
        action: () => {
          setShowMore(false);
          navigate("/notifications");
        },
        badge: notifications > 0 ? String(notifications) : null,
        gradient: "from-pink-500 via-fuchsia-600 to-purple-600",
        tileBg: "bg-gradient-to-br from-pink-500/15 via-purple-500/10 to-transparent border-pink-500/30 hover:border-pink-500/50",
        glow: "shadow-pink-500/25",
        subtitle: "Alerts & Insights",
      },
    ],
    [openAI, openVoice, navigate, notifications, showAiNew],
  );

  const isMoreActive = useMemo(() => {
    return [
      "/settings",
      "/tools",
      "/vault",
      "/subscription",
      "/nutrition",
      "/progress-tracker",
      "/help",
      "/wearables",
      "/export-data",
    ].includes(location.pathname);
  }, [location.pathname]);

  const [leftItems, rightItems] = useMemo(
    () => [NAV_ITEMS.slice(0, 2), NAV_ITEMS.slice(2)] as const,
    [],
  );

  const handleLongPress = useCallback((item: NavItem, rect: DOMRect) => {
    if (!LONG_PRESS_MENUS[item.href]) return;
    setLongPressMenu({ item, rect });
  }, []);

  const notificationIcon = useMemo(() => {
    switch (notificationType) {
      case "workout": return Timer;
      case "goal": return Target;
      case "ai": return Sparkles;
      default: return Bell;
    }
  }, [notificationType]);

  /* ---------------------------------------------------------------- */
  return (
    <>
      {/* Context-aware suggestion above navbar */}
      <AnimatePresence>
        {suggestionIdx !== null && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ type: "spring", stiffness: 320, damping: 24 }}
            className="fixed left-1/2 -translate-x-1/2 bottom-24 z-40 px-3 py-1.5 rounded-full border border-white/20 bg-card/85 backdrop-blur-xl text-xs font-medium text-foreground shadow-lg flex items-center gap-1.5 pointer-events-none"
            role="status"
            aria-live="polite"
          >
            <span aria-hidden>{SUGGESTIONS[suggestionIdx].icon}</span>
            {SUGGESTIONS[suggestionIdx].text}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.nav
        initial={{ y: 100, opacity: 0 }}
        animate={{
          y: dockHidden ? 140 : 0,
          opacity: dockHidden ? 0 : 1,
          scale: dockHidden ? 0.9 : compact ? 0.94 : 1,
        }}
        transition={{ duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
        className={cn(
          "fixed bottom-0 left-0 right-0 z-50 mobile-nav-safe pointer-events-none transition-all duration-300",
          dockHidden && "pointer-events-none invisible"
        )}
        style={
          {
            // dynamic accent CSS variable — safe fallback
            ["--nav-accent" as any]: activeItem?.accentColor ?? "217 91% 60%",
          } as React.CSSProperties
        }
      >
        <div className="flex justify-center px-2 pb-3 pointer-events-none">
          <motion.div
            onMouseMove={enableMagnify ? (e) => mouseX.set(e.pageX) : undefined}
            onMouseLeave={enableMagnify ? () => mouseX.set(Infinity) : undefined}
            animate={{
              opacity: compact ? 0.88 : 1,
            }}
            transition={{ duration: 0.25 }}
            className={cn(
              "pointer-events-auto relative flex items-end gap-0.5 sm:gap-1 px-1.5 sm:px-2.5 pt-3.5 pb-2 rounded-3xl border border-white/60 dark:border-white/25 shadow-[0_20px_50px_rgba(0,0,0,0.28),inset_0_1.5px_2px_0_rgba(255,255,255,0.85),inset_0_-1px_2px_0_rgba(0,0,0,0.12),inset_1px_0_1px_0_rgba(255,255,255,0.35),inset_-1px_0_1px_0_rgba(255,255,255,0.35)] transition-all duration-300 w-full max-w-[460px] overflow-hidden",
              compact
                ? "backdrop-blur-[28px] backdrop-saturate-[200%] bg-white/[0.08] dark:bg-black/[0.14]"
                : "backdrop-blur-[36px] backdrop-saturate-[220%] bg-white/[0.12] dark:bg-black/[0.18]",
            )}
            style={{
              backgroundImage:
                "linear-gradient(135deg, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0.05) 38%, rgba(255, 255, 255, 0.01) 70%, rgba(255, 255, 255, 0.15) 100%)",
            }}
          >
            {/* Ambient liquid glass refraction glow behind the dock */}
            <div className="absolute -inset-2 rounded-[32px] bg-gradient-to-r from-violet-500/15 via-cyan-500/15 to-pink-500/15 blur-2xl opacity-80 pointer-events-none -z-10" />

            {/* Pristine Crystal Top Rim & Caustic Highlights */}
            <div className="absolute inset-x-3 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/95 to-transparent pointer-events-none z-20" />
            <div className="absolute inset-x-8 top-[1.5px] h-[3px] bg-gradient-to-r from-cyan-300/20 via-white/40 to-pink-300/20 blur-[1px] pointer-events-none z-20" />
            <div className="absolute inset-x-12 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none z-20" />
            {/* Ambient liquid floor caustic reflection */}
            <div className="absolute inset-x-10 -bottom-1 h-3 bg-white/20 dark:bg-white/10 blur-lg rounded-full pointer-events-none" />

            {leftItems.map((item) => (
              <DockIcon
                key={item.href}
                mouseX={mouseX}
                item={item}
                isActive={location.pathname === item.href}
                enableMagnify={enableMagnify}
                onLongPress={handleLongPress}
                progress={item.href === "/workouts" ? workoutProgress : undefined}
              />
            ))}

            {/* CENTER LOGO — Supercharged Action Hub Trigger */}
            <div className="flex flex-col items-center justify-end gap-0.5 flex-none w-12 min-w-0 mx-0.5">
              <motion.button
                onClick={() => {
                  haptic(14);
                  setShowQuickLaunch(true);
                }}
                whileTap={{ scale: 0.85 }}
                whileHover={{ scale: 1.1, y: -2 }}
                animate={pulse ? { scale: [1, 1.14, 1] } : { scale: 1 }}
                transition={{ duration: 1.2 }}
                className="relative -mt-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 rounded-full group"
                aria-label="Open quick launch menu"
                aria-expanded={showQuickLaunch}
              >
                {/* Rotating conic rainbow glow */}
                <motion.div
                  className="absolute -inset-1.5 rounded-full opacity-80 blur-md pointer-events-none"
                  style={{
                    background:
                      "conic-gradient(from 0deg, #3b82f6, #06b6d4, #10b981, #f59e0b, #ef4444, #a855f7, #3b82f6)",
                    willChange: "transform",
                  }}
                  animate={pageVisible && !reduceMotion ? { rotate: 360 } : { rotate: 0 }}
                  transition={{ duration: 6, repeat: pageVisible && !reduceMotion ? Infinity : 0, ease: "linear" }}
                />
                {/* Outer Glass Bezel */}
                <div className="relative rounded-full p-[2.5px] bg-gradient-to-br from-white/60 via-white/20 to-white/5 shadow-xl shadow-primary/35">
                  <div className="rounded-full bg-slate-950/80 backdrop-blur-xl p-1 border border-white/25">
                    <FitnessFusionLogo size="sm" variant="minimal" animated={pageVisible && !reduceMotion} />
                  </div>
                </div>
                {/* Orbiting Starlet */}
                {pageVisible && !reduceMotion && (
                  <motion.span
                    className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1.5 pointer-events-none"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 4.5, repeat: Infinity, ease: "linear" }}
                    style={{ transformOrigin: "50% 27px", willChange: "transform" }}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-300 drop-shadow-[0_0_8px_rgba(252,211,77,0.95)]" />
                  </motion.span>
                )}
              </motion.button>
              <span className="text-[9px] font-extrabold tracking-wider bg-gradient-to-r from-blue-500 via-indigo-500 to-fuchsia-500 bg-clip-text text-transparent leading-none">
                FITX
              </span>
            </div>

            {rightItems.map((item) => (
              <DockIcon
                key={item.href}
                mouseX={mouseX}
                item={item}
                isActive={location.pathname === item.href}
                enableMagnify={enableMagnify}
                onLongPress={handleLongPress}
              />
            ))}

            {/* More Button with Colorful Glass Icon & Smart Badge */}
            <button
              onClick={() => {
                haptic(10);
                setShowMore(true);
              }}
              className="flex flex-col items-center justify-end gap-0.5 flex-1 min-w-0 basis-0 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 rounded-2xl group"
              aria-label="More options"
            >
              <motion.div
                whileTap={{ scale: 0.82 }}
                whileHover={{ scale: 1.08 }}
                className={cn(
                  "relative flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border transition-all duration-200 overflow-hidden",
                  isMoreActive || showMore
                    ? "border-white/70 shadow-[0_4px_22px_rgba(244,63,94,0.35),inset_0_1.5px_2.5px_rgba(255,255,255,0.85)]"
                    : "bg-white/[0.14] dark:bg-white/[0.06] backdrop-blur-2xl border-white/50 dark:border-white/25 shadow-[inset_0_1.5px_2px_rgba(255,255,255,0.7),0_2px_8px_rgba(0,0,0,0.06)] hover:bg-white/[0.25] dark:hover:bg-white/[0.12] hover:border-white/65",
                )}
              >
                {isMoreActive || showMore ? (
                  <>
                    <motion.div
                      layoutId="dock-active-capsule"
                      className="absolute inset-0 bg-gradient-to-br from-rose-500 via-pink-500 to-red-500"
                      transition={{ type: "spring", stiffness: 420, damping: 30 }}
                    />
                    <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 to-transparent rounded-t-2xl pointer-events-none" />
                    <motion.div
                      animate={{ rotate: showMore ? 90 : 0 }}
                      transition={{ duration: 0.25 }}
                      className="relative z-10 flex items-center justify-center"
                    >
                      <LayoutGrid className="h-5 w-5 text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]" />
                    </motion.div>
                    <motion.span
                      layoutId="dock-active-dot"
                      className="absolute -bottom-1 w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.95)]"
                    />
                  </>
                ) : (
                  <motion.div
                    whileHover={{ rotate: 90 }}
                    transition={{ type: "spring", stiffness: 300 }}
                    className="relative z-10 flex items-center justify-center"
                  >
                    <LayoutGrid className="h-5 w-5 text-rose-600 dark:text-rose-400 drop-shadow-[0_1px_4px_rgba(244,63,94,0.4)]" />
                  </motion.div>
                )}

                {notifications > 0 && (
                  <SmartNotificationBadge
                    count={notifications}
                    Icon={notificationIcon}
                  />
                )}
              </motion.div>
              <span
                className={cn(
                  "text-[9.5px] tracking-tight max-w-full truncate leading-none transition-colors duration-200",
                  isMoreActive || showMore
                    ? "font-bold text-foreground drop-shadow-sm"
                    : "font-medium text-muted-foreground/80 group-hover:text-foreground",
                )}
              >
                More
              </span>
            </button>
          </motion.div>
        </div>
      </motion.nav>

      {/* -------- Long-press floating context menu -------- */}
      <AnimatePresence>
        {longPressMenu && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[75] bg-background/50 backdrop-blur-sm"
            onClick={() => setLongPressMenu(null)}
          >
            <motion.div
              initial={{ scale: 0.6, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.7, opacity: 0, y: 12 }}
              transition={{ type: "spring", stiffness: 400, damping: 26 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                position: "absolute",
                left: Math.min(
                  Math.max(12, longPressMenu.rect.left + longPressMenu.rect.width / 2 - 110),
                  window.innerWidth - 232,
                ),
                bottom: window.innerHeight - longPressMenu.rect.top + 8,
                width: 220,
              }}
              className="rounded-2xl border border-white/20 bg-card/95 backdrop-blur-2xl shadow-2xl p-1.5"
              role="menu"
            >
              {LONG_PRESS_MENUS[longPressMenu.item.href]?.map((entry) => {
                const EntryIcon = entry.icon;
                return (
                  <button
                    key={entry.label}
                    onClick={() => {
                      haptic(10);
                      setLongPressMenu(null);
                      if (entry.to) navigate(entry.to);
                      entry.run?.();
                    }}
                    role="menuitem"
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-muted/60 active:bg-muted transition-colors text-left"
                  >
                    <div className="p-1.5 rounded-lg bg-primary/10">
                      <EntryIcon className="h-4 w-4 text-primary" />
                    </div>
                    <span className="text-sm font-medium text-foreground">
                      {entry.label}
                    </span>
                  </button>
                );
              })}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* -------- Quick Launch — Apple Vision Pro-style outward burst -------- */}
      <AnimatePresence>
        {showQuickLaunch && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] bg-background/70 backdrop-blur-md flex items-end justify-center pb-32"
            onClick={() => setShowQuickLaunch(false)}
          >
            <motion.div
              initial={{ scale: 0.4, opacity: 0, y: 40 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.4, opacity: 0, y: 40 }}
              transition={{ type: "spring", stiffness: 320, damping: 24 }}
              className="relative rounded-3xl border border-white/20 bg-card/90 backdrop-blur-2xl p-6 shadow-2xl mx-4 w-full max-w-sm"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-label="Quick launch"
            >
              <div className="flex items-center justify-center mb-4">
                <FitnessFusionLogo size="md" variant="glass" animated={!reduceMotion} />
              </div>
              <h3 className="text-center text-sm font-semibold text-foreground mb-4">
                Quick Launch
              </h3>
              <div className="grid grid-cols-3 gap-3">
                {quickActions.map((action, i) => {
                  // Radial outward burst from center
                  const cols = 3;
                  const col = i % cols;
                  const row = Math.floor(i / cols);
                  const fromX = (col - 1) * -40;
                  const fromY = (row - 0.5) * -40;
                  return (
                    <motion.button
                      key={action.id}
                      initial={{ scale: 0, opacity: 0, x: fromX, y: fromY }}
                      animate={{ scale: 1, opacity: 1, x: 0, y: 0 }}
                      transition={{
                        delay: i * 0.04,
                        type: "spring",
                        stiffness: 420,
                        damping: 22,
                      }}
                      whileHover={{ scale: 1.05, y: -2 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={() => {
                        haptic(10);
                        action.action();
                      }}
                      className={cn(
                        "relative flex flex-col items-center justify-center p-3 rounded-2xl border transition-all duration-200 min-h-[72px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 group",
                        action.tileBg,
                      )}
                    >
                      {action.badge && (
                        <Badge className="absolute -top-1.5 -right-1.5 text-[8.5px] font-bold px-1.5 py-0 h-4 bg-gradient-to-r from-primary to-accent text-white border-0 shadow-sm">
                          {action.badge}
                        </Badge>
                      )}
                      <div
                        className={cn(
                          "p-2.5 rounded-xl bg-gradient-to-br shadow-md mb-1.5 flex items-center justify-center transition-transform duration-200 group-hover:scale-110",
                          action.gradient,
                          action.glow,
                        )}
                      >
                        <action.icon className="h-4 w-4 text-white drop-shadow-sm" />
                      </div>
                      <span className="text-[10.5px] font-semibold text-foreground tracking-tight">
                        {action.label}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
              <div className="mt-4 flex items-center justify-center gap-1.5 text-[10.5px] font-medium text-muted-foreground">
                <Zap className="h-3 w-3 text-amber-400 animate-pulse" />
                Tap anywhere outside to dismiss
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* -------- Search Overlay -------- */}
      <AnimatePresence>
        {showSearch && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-background/80 backdrop-blur-xl flex items-start justify-center pt-24 px-4"
            onClick={() => setShowSearch(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: -20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: -20, opacity: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 26 }}
              className="w-full max-w-md rounded-3xl border border-white/20 bg-card/95 backdrop-blur-2xl shadow-2xl p-4"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-label="Search FitFusion"
            >
              <div className="flex items-center gap-2">
                <Search className="h-4 w-4 text-muted-foreground" />
                <Input
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search workouts, meals, tools…"
                  className="flex-1 bg-transparent border-0 focus-visible:ring-0"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && searchQuery.trim()) {
                      setShowSearch(false);
                      navigate(`/workouts?q=${encodeURIComponent(searchQuery.trim())}`);
                    }
                  }}
                />
                <button
                  onClick={() => setShowSearch(false)}
                  className="p-1 rounded-lg hover:bg-muted/60"
                  aria-label="Close search"
                >
                  <X className="h-4 w-4 text-muted-foreground" />
                </button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {[
                  { label: "Workouts", to: "/workouts", icon: Dumbbell, color: "text-orange-500 bg-orange-500/10" },
                  { label: "Nutrition", to: "/nutrition", icon: Apple, color: "text-emerald-500 bg-emerald-500/10" },
                  { label: "Progress", to: "/progress", icon: BarChart3, color: "text-green-500 bg-green-500/10" },
                  { label: "Vault", to: "/vault", icon: FolderLock, color: "text-amber-500 bg-amber-500/10" },
                ].map((s) => (
                  <button
                    key={s.to}
                    onClick={() => {
                      setShowSearch(false);
                      navigate(s.to);
                    }}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl bg-muted/40 hover:bg-muted/60 transition-colors text-left"
                  >
                    <div className={cn("p-1.5 rounded-lg", s.color)}>
                      <s.icon className="h-4 w-4" />
                    </div>
                    <span className="text-sm font-medium text-foreground">
                      {s.label}
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* -------- More Menu Drawer -------- */}
      <AnimatePresence>
        {showMore && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-background/60 backdrop-blur-sm"
            onClick={() => setShowMore(false)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 400 }}
              className="absolute bottom-0 left-0 right-0 rounded-t-[32px] border-t border-white/20 bg-card/95 backdrop-blur-2xl p-6 pb-8 shadow-2xl max-h-[85vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-label="More options"
            >
              <div className="w-12 h-1.5 bg-muted-foreground/25 rounded-full mx-auto mb-5" />
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="text-lg font-bold text-foreground">
                    More Features & Services
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Explore tools, security, intelligence and account
                  </p>
                </div>
                <button
                  onClick={() => setShowMore(false)}
                  className="p-1.5 rounded-xl bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Fast action feature tiles */}
              <div className="grid grid-cols-2 gap-2.5 mb-5">
                {moreActions.map((action) => (
                  <motion.button
                    key={action.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      haptic(8);
                      action.action();
                    }}
                    className={cn(
                      "relative flex items-center gap-3 p-3 rounded-2xl border transition-all duration-200 text-left group",
                      action.tileBg,
                    )}
                  >
                    {action.badge && (
                      <Badge className="absolute -top-1.5 -right-1 text-[8px] font-bold px-1.5 py-0 h-4 bg-primary text-primary-foreground border-0 shadow-sm">
                        {action.badge}
                      </Badge>
                    )}
                    <div
                      className={cn(
                        "p-2.5 rounded-xl bg-gradient-to-br shadow-md flex-shrink-0 transition-transform duration-200 group-hover:scale-110",
                        action.gradient,
                        action.glow,
                      )}
                    >
                      <action.icon className="h-4 w-4 text-white" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-foreground truncate">
                        {action.label}
                      </div>
                      <div className="text-[10px] text-muted-foreground truncate">
                        {action.subtitle}
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>

              {/* Additional navigation destinations */}
              <div className="mb-6">
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 mb-2 px-1">
                  Apps & Utilities
                </h4>
                <div className="grid grid-cols-3 gap-2.5">
                  {ADDITIONAL_ITEMS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        to={item.href}
                        onClick={() => setShowMore(false)}
                        onMouseEnter={() => prefetchRoute(item.href)}
                        onTouchStart={() => prefetchRoute(item.href)}
                      >
                        <motion.div
                          whileHover={{ scale: 1.04, y: -2 }}
                          whileTap={{ scale: 0.95 }}
                          className={cn(
                            "flex flex-col items-center justify-center p-3 rounded-2xl border transition-all duration-200 min-h-[76px]",
                            item.tileBg,
                          )}
                        >
                          <div
                            className={cn(
                              "p-2 rounded-xl bg-gradient-to-br shadow-sm mb-1.5 flex items-center justify-center",
                              item.color,
                            )}
                          >
                            <Icon className="h-4 w-4 text-white" />
                          </div>
                          <span className="text-[11px] font-semibold text-foreground tracking-tight">
                            {item.label}
                          </span>
                        </motion.div>
                      </Link>
                    );
                  })}
                </div>
              </div>

              <Button
                onClick={() => setShowMore(false)}
                variant="outline"
                className="w-full rounded-2xl h-11 border-white/20 bg-muted/30 hover:bg-muted/60 text-foreground font-semibold"
              >
                Close Menu
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <MobileAIAssistant
        isOpen={showAIAssistant}
        onClose={() => setShowAIAssistant(false)}
      />
      <MobileSecurityCenter
        isOpen={showSecurity}
        onClose={() => setShowSecurity(false)}
      />
      <PwaInstallDialog open={showInstall} onOpenChange={setShowInstall} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Smart notification badge — animated appearance                     */
/* ------------------------------------------------------------------ */

const SmartNotificationBadge = memo(function SmartNotificationBadge({
  count,
  Icon,
}: {
  count: number;
  Icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 500, damping: 22 }}
      className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-gradient-to-br from-red-500 to-pink-500 border border-white/40 flex items-center justify-center shadow-lg shadow-red-500/40"
      aria-label={`${count} notifications`}
    >
      {count > 1 ? (
        <span className="text-[9px] font-bold text-white leading-none">
          {count > 9 ? "9+" : count}
        </span>
      ) : (
        <Icon className="h-2.5 w-2.5 text-white" />
      )}
    </motion.div>
  );
});

export default MobileNav;
