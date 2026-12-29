"use client";

import { useCallback, useEffect, useState } from "react";
import { rentMasterFetch } from "./api-service";
import type { OnboardingSummary } from "../types/api";

// Shared pending-onboarding count for the dashboard nav badge and banner. One GET per dashboard
// mount; callers can refresh after a checklist action. Fails silently to 0.
export function useOnboardingSummary() {
  const [summary, setSummary] = useState<OnboardingSummary | null>(null);
  const refresh = useCallback(async () => {
    try {
      setSummary(await rentMasterFetch<OnboardingSummary>("/api/admin/onboarding/summary"));
    } catch {
      /* telemetry-like: never break the dashboard */
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);
  return { summary, refresh };
}
