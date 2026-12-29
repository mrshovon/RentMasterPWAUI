"use client";

import { useState } from "react";
import { ArrowRight, ClipboardList, X } from "lucide-react";
import { useT } from "../lib/i18n";
import type { OnboardingSummary } from "../types/api";

// =============================================================================
// ONBOARDING PENDING BANNER — visible above BOTH dashboards.
//
// A clickable action card, not a text link: tapping anywhere switches the dashboard
// tab directly via useTabState (onNavigate), with hover/active elevation and a clear
// trailing "Open" cue. Dismiss is a separate control so it never triggers navigation.
// =============================================================================

export function OnboardingPendingBanner({
  role, summary, onNavigate,
}: {
  role: "owner" | "tenant";
  summary: OnboardingSummary | null;
  onNavigate: (key: string) => void;
}) {
  const t = useT();
  const [dismissed, setDismissed] = useState(false);

  const pending = summary?.pendingCount || 0;
  const deletes = role === "owner" ? (summary?.deleteRequests || 0) : 0;
  if (dismissed || (!pending && !deletes)) return null;

  const message = role === "tenant"
    ? t("You have {0} onboarding document(s) to submit or re-submit.")
      .replace("{0}", String(pending))
    : t("You have {0} onboarding item(s) awaiting confirmation and {1} deletion request(s).")
      .replace("{0}", String(pending)).replace("{1}", String(deletes));

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onNavigate("onboarding")}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onNavigate("onboarding"); }
      }}
      className="group flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-warning/40 bg-warning/10 px-4 py-3.5 text-sm text-heading shadow-sm transition hover:-translate-y-0.5 hover:border-warning/70 hover:bg-warning/15 hover:shadow-md active:translate-y-0"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-warning/20 text-warning">
        <ClipboardList className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-bold">{t("Onboarding documents need attention")}</p>
        <p className="mt-0.5 text-xs text-muted">{message}</p>
      </div>
      <span className="hidden shrink-0 items-center gap-1 rounded-xl bg-warning/20 px-3 py-1.5 text-xs font-bold text-warning sm:inline-flex">
        {t("Open")} <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
      </span>
      <button type="button" onClick={(e) => { e.stopPropagation(); setDismissed(true); }}
        className="rounded-lg p-1.5 text-muted transition hover:bg-overlay/[0.08] hover:text-fg"
        aria-label={t("Hide")}>
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
