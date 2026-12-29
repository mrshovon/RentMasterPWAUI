"use client";

import { useState } from "react";
import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { useT } from "../lib/i18n";
import type { OnboardingSummary } from "../types/api";

// =============================================================================
// ONBOARDING PENDING BANNER — visible above BOTH dashboards.
//
// Driven by the same /api/admin/onboarding/summary count used for the nav badge, so
// owners and tenants immediately see that onboarding documents need attention.
// =============================================================================

export function OnboardingPendingBanner({
  role, summary,
}: {
  role: "owner" | "tenant";
  summary: OnboardingSummary | null;
}) {
  const t = useT();
  const [dismissed, setDismissed] = useState(false);

  const pending = summary?.pendingCount || 0;
  const deletes = role === "owner" ? (summary?.deleteRequests || 0) : 0;
  if (dismissed || (!pending && !deletes)) return null;

  const href = role === "owner" ? "/owner#onboarding" : "/tenant#onboarding";
  const message = role === "tenant"
    ? t("You have {0} onboarding document(s) to submit or re-submit. Tap to open them.")
      .replace("{0}", String(pending))
    : t("You have {0} onboarding item(s) awaiting confirmation and {1} deletion request(s). Tap to open them.")
      .replace("{0}", String(pending)).replace("{1}", String(deletes));

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-heading">
      <ClipboardList className="h-5 w-5 shrink-0 text-warning" />
      <Link href={href} className="min-w-0 flex-1 font-semibold transition hover:underline">
        {message}
      </Link>
      <button type="button" onClick={() => setDismissed(true)}
        className="rounded-lg px-2 py-1 text-xs text-muted transition hover:bg-overlay/[0.06]"
        aria-label={t("Hide")}>
        ✕
      </button>
    </div>
  );
}
