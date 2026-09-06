import React, { lazy, Suspense, useEffect, useState } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { AppWrapper } from "./components/app-wrapper";
import { ProtectedRoute } from "./components/auth/protected-route";
import { AdminProtectedRoute } from "./components/admin/admin-protected-route";
import { GlobalAnnouncementBanner } from "./components/admin/global-announcement-banner";
import { AnimatePresence } from "framer-motion";
import { ErrorBoundary } from "@/components/common/error-boundary";
import { clearAppCaches, isRecoverableResourceError, markAppReady, recoverApp } from "@/utils/app-recovery";
import { BootLoader } from "@/components/common/boot-loader";
import { prefetchAllRoutes } from "@/utils/route-prefetch";
import { SEOManager } from "@/components/seo-manager";
import { AppLockGate } from "@/components/security/app-lock-gate";
import { NativeShell } from "@/components/native/native-shell";
import { MaintenanceScreen } from "@/components/common/MaintenanceScreen";
import { FloatingAiCopilotOrb } from "@/components/ai/floating-ai-copilot-orb";
import { useRemoteConfig } from "@/hooks/useRemoteConfig";
import { useAdminRole } from "@/hooks/use-admin-role";
import { FitAssistant } from "./components/fit-assistant";
import { PerfDiagnosticsPanel } from "./components/perf-diagnostics-panel";

const Loader = BootLoader;

const lazyWithRetry = <T extends React.ComponentType<any>>(importer: () => Promise<{ default: T }>) =>
  lazy(() =>
    importer()
      .then((module) => {
        markAppReady();
        return module;
      })
      .catch(async (error) => {
        if (isRecoverableResourceError(error)) {
          await clearAppCaches();

          try {
            const retryModule = await importer();
            markAppReady();
            return retryModule;
          } catch (retryError) {
            await recoverApp("lazy route import failed after retry", retryError);
            throw retryError;
          }
        }

        throw error;
      })
  );

// Lazy load pages
const Index = lazyWithRetry(() => import("./pages/Index"));
const Workouts = lazyWithRetry(() => import("./pages/workouts"));
const WorkoutDetail = lazyWithRetry(() => import("./pages/workout-detail"));
const WorkoutPlans = lazyWithRetry(() => import("./pages/workout-plans"));
const WorkoutPlanDetail = lazyWithRetry(() => import("./pages/workout-plan-detail"));
const WorkoutSession = lazyWithRetry(() => import("./pages/workout-session"));
const Community = lazyWithRetry(() => import("./pages/community"));
const ExerciseDetail = lazyWithRetry(() => import("./pages/exercise-detail"));
const Progress = lazyWithRetry(() => import("./pages/progress"));
const Profile = lazyWithRetry(() => import("./pages/profile"));
const NotFound = lazyWithRetry(() => import("./pages/NotFound"));
const Settings = lazyWithRetry(() => import("./pages/settings"));
const NotificationsPage = lazyWithRetry(() => import("./pages/notifications"));
const Privacy = lazyWithRetry(() => import("./pages/privacy"));
const Help = lazyWithRetry(() => import("./pages/help"));
const Wearables = lazyWithRetry(() => import("./pages/wearables"));
const SmartwatchSettings = lazyWithRetry(() => import("./pages/smartwatch-settings"));
const ExportData = lazyWithRetry(() => import("./pages/export-data"));
const Subscription = lazyWithRetry(() => import("./pages/subscription"));
const ChatPage = lazyWithRetry(() => import("./pages/chat"));
const AuthPage = lazyWithRetry(() => import("./components/auth/auth-page"));
const ResetPassword = lazyWithRetry(() => import("./pages/reset-password"));
const AuthCallback = lazyWithRetry(() => import("./pages/auth-callback"));
const TermsOfService = lazyWithRetry(() => import("./pages/terms-of-service"));
const PrivacyPolicy = lazyWithRetry(() => import("./pages/privacy-policy"));
const Onboarding = lazyWithRetry(() => import("./pages/onboarding"));
const ToolsPage = lazyWithRetry(() => import("./pages/tools"));
const ProgressTrackerPage = lazyWithRetry(() => import("./pages/progress-tracker"));
const NutritionPage = lazyWithRetry(() => import("./pages/nutrition"));
const VaultPage = lazyWithRetry(() => import("./pages/vault"));
const OAuthConsent = lazyWithRetry(() => import("./pages/OAuthConsent"));
const AIWorkoutGenerator = lazyWithRetry(() => import("./pages/ai-workout-generator"));
const PublicFitnessCard = lazyWithRetry(() => import("./pages/public-fitness-card"));
const AdminPage = lazyWithRetry(() => import("./pages/AdminPage"));


const P: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ErrorBoundary>
    <Suspense fallback={<Loader />}>{children}</Suspense>
  </ErrorBoundary>
);

const AppContent: React.FC = () => {
  const location = useLocation();
  const [assistantEnabled, setAssistantEnabled] = useState(false);
  const [simVersion, setSimVersion] = useState(0);
  const { isMaintenanceMode, maintenanceSettings } = useRemoteConfig();
  const { isAdmin, isSuperAdmin } = useAdminRole();

  const isSimulatingUser = typeof window !== "undefined" && sessionStorage.getItem("fitfusion_simulate_maintenance_screen") === "true";
  const isAdminRoute = location.pathname.startsWith("/admin") || location.pathname.startsWith("/auth");
  const hasBypass = typeof window !== "undefined" && sessionStorage.getItem("fitfusion_dev_admin_override") === "true";
  const isPrivileged = (isAdmin || isSuperAdmin || hasBypass) && !isSimulatingUser;
  const shouldShowMaintenance = isMaintenanceMode && !isPrivileged && !isAdminRoute;

  useEffect(() => {
    const handleSimToggle = () => setSimVersion((v) => v + 1);
    window.addEventListener("fitfusion-admin-sim-toggle", handleSimToggle);
    return () => window.removeEventListener("fitfusion-admin-sim-toggle", handleSimToggle);
  }, []);

  useEffect(() => {
    const enableAssistant = () => setAssistantEnabled(true);
    const timeout = window.setTimeout(enableAssistant, 3500);
    // Pre-warm route chunks during idle so navigations feel instant
    const prefetchTimeout = window.setTimeout(() => prefetchAllRoutes(), 5200);
    return () => {
      window.clearTimeout(timeout);
      window.clearTimeout(prefetchTimeout);
    };
  }, []);

  if (shouldShowMaintenance) {
    return (
      <MaintenanceScreen
        headline={maintenanceSettings.headline}
        message={maintenanceSettings.message}
        eta={maintenanceSettings.eta}
      />
    );
  }

  return (
    <>
      {isMaintenanceMode && isPrivileged && !isAdminRoute && (
        <div className="w-full bg-amber-500/20 border-b border-amber-500/40 text-amber-900 dark:text-amber-200 px-4 py-2 text-xs flex items-center justify-between z-50 sticky top-0 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-amber-500 animate-ping" />
            <span><strong>Maintenance Mode is ACTIVE for public users.</strong> You are logged in with Super Admin bypass.</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                sessionStorage.setItem("fitfusion_simulate_maintenance_screen", "true");
                setSimVersion((v) => v + 1);
              }}
              className="underline font-semibold hover:text-amber-500"
            >
              Simulate User View
            </button>
            <span className="text-muted-foreground">•</span>
            <a href="/admin" className="underline font-semibold hover:text-amber-500">
              Admin Hub
            </a>
          </div>
        </div>
      )}
      <SEOManager>
      <GlobalAnnouncementBanner />
      <NativeShell />
      <FloatingAiCopilotOrb />
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          {/* Public */}
          <Route path="/" element={<P><Index /></P>} />
          <Route path="/auth" element={<P><AuthPage /></P>} />
          <Route path="/reset-password" element={<P><ResetPassword /></P>} />
          <Route path="/auth/callback" element={<P><AuthCallback /></P>} />
          <Route path="/terms-of-service" element={<P><TermsOfService /></P>} />
          <Route path="/privacy-policy" element={<P><PrivacyPolicy /></P>} />
          <Route path="/onboarding" element={<P><Onboarding /></P>} />
          <Route path="/.lovable/oauth/consent" element={<P><OAuthConsent /></P>} />
          <Route path="/tools/ai-workout-generator" element={<P><AIWorkoutGenerator /></P>} />
          <Route path="/card/:userId" element={<P><PublicFitnessCard /></P>} />

          {/* Protected */}
          <Route path="/workouts" element={<ProtectedRoute><P><Workouts /></P></ProtectedRoute>} />
          <Route path="/workout-plans" element={<ProtectedRoute><P><WorkoutPlans /></P></ProtectedRoute>} />
          <Route path="/workout-plan/:id" element={<ProtectedRoute><P><WorkoutPlanDetail /></P></ProtectedRoute>} />
          <Route path="/workout-plan/:id/preview" element={<ProtectedRoute><P><WorkoutPlanDetail /></P></ProtectedRoute>} />
          <Route path="/workout-detail/:id" element={<ProtectedRoute><P><WorkoutDetail /></P></ProtectedRoute>} />
          <Route path="/workout/:id" element={<ProtectedRoute><P><WorkoutDetail /></P></ProtectedRoute>} />
          <Route path="/workout-session/:id" element={<ProtectedRoute><P><WorkoutSession /></P></ProtectedRoute>} />
          <Route path="/community" element={<ProtectedRoute><P><Community /></P></ProtectedRoute>} />
          <Route path="/exercise/:workoutId/:exerciseId" element={<ProtectedRoute><P><ExerciseDetail /></P></ProtectedRoute>} />
          <Route path="/progress" element={<ProtectedRoute><P><Progress /></P></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><P><Profile /></P></ProtectedRoute>} />
          <Route path="/chat" element={<ProtectedRoute><P><ChatPage /></P></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><P><Settings /></P></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><P><NotificationsPage /></P></ProtectedRoute>} />
          <Route path="/privacy" element={<ProtectedRoute><P><Privacy /></P></ProtectedRoute>} />
          <Route path="/help" element={<ProtectedRoute><P><Help /></P></ProtectedRoute>} />
          <Route path="/wearables" element={<ProtectedRoute><P><Wearables /></P></ProtectedRoute>} />
          <Route path="/smartwatch-settings" element={<ProtectedRoute><P><SmartwatchSettings /></P></ProtectedRoute>} />
          <Route path="/export-data" element={<ProtectedRoute><P><ExportData /></P></ProtectedRoute>} />
          <Route path="/subscription" element={<ProtectedRoute><P><Subscription /></P></ProtectedRoute>} />
          <Route path="/tools" element={<ProtectedRoute><P><ToolsPage /></P></ProtectedRoute>} />
          <Route path="/progress-tracker" element={<ProtectedRoute><P><ProgressTrackerPage /></P></ProtectedRoute>} />
          <Route path="/nutrition" element={<ProtectedRoute><P><NutritionPage /></P></ProtectedRoute>} />
          <Route path="/vault" element={<ProtectedRoute><P><VaultPage /></P></ProtectedRoute>} />

          {/* Admin Protected Routes */}
          <Route
            path="/admin"
            element={
              <AdminProtectedRoute>
                <P><AdminPage /></P>
              </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/*"
            element={
              <AdminProtectedRoute>
                <P><AdminPage /></P>
              </AdminProtectedRoute>
            }
          />

          <Route path="*" element={<P><NotFound /></P>} />
        </Routes>
      </AnimatePresence>
      {assistantEnabled && location.pathname !== "/chat" && <FitAssistant />}
      <PerfDiagnosticsPanel />
      </SEOManager>
    </>
  );
};


const App: React.FC = () => (
  <ErrorBoundary>
    <AppWrapper>
      <AppLockGate>
        <AppContent />
      </AppLockGate>
    </AppWrapper>
  </ErrorBoundary>
);

export default App;
