import React from "react";
import { useRemoteConfig } from "@/hooks/useRemoteConfig";
import { Wrench, ShieldAlert, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface FeatureGateProps {
  featureId: string;
  fallback?: React.ReactNode;
  hideCompletely?: boolean;
  children: React.ReactNode;
}

export function FeatureGate({
  featureId,
  fallback,
  hideCompletely = false,
  children,
}: FeatureGateProps) {
  const { isFeatureEnabled } = useRemoteConfig();
  const enabled = isFeatureEnabled(featureId, true);

  if (enabled) {
    return <>{children}</>;
  }

  if (hideCompletely) {
    return null;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  // Default elegant liquid glass maintenance notice card
  return (
    <div className="p-6 max-w-lg mx-auto my-8">
      <Card className="border border-white/20 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl shadow-xl text-center">
        <CardHeader className="flex flex-col items-center pb-2">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 mb-2">
            <Wrench className="w-7 h-7" />
          </div>
          <CardTitle className="text-lg font-bold">Temporarily Under Maintenance</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            This module is temporarily disabled for scheduled optimization by our engineering team. Please check back shortly.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.history.back()}
            className="text-xs"
          >
            Go Back
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
