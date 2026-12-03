"use client";

import { useEffect, useState } from "react";
import { Smartphone, X, Download, ExternalLink } from "lucide-react";
import { Button } from "./ui";
import { useT } from "../lib/i18n";
import { isNativeApp } from "../lib/platform";
import { LATEST_APK_URL } from "../lib/app-config";
import { markInstallPromptDismissed, wasInstallPromptDismissed } from "../lib/popup-session";

// =============================================================================
// Mobile web -> Android app hand-off.
//
// Android App Links (www.bari360.space/.well-known/assetlinks.json + the widened manifest filter)
// open the installed app automatically when someone follows a link. This gate handles the other
// case: someone already in a mobile browser. It offers Open in app / Continue in browser /
// Download APK once per tab session.
//
// Native shell: hidden — the app cannot "open itself". Desktop: hidden — no Android app there.
// iOS: hidden — there is no iOS app. Payment return pages: hidden — a gateway redirect must not be
// interrupted by an install prompt. z-55 keeps it BELOW the login/announcement popups at z-60.
// =============================================================================

export function InstallAppGate() {
  const t = useT();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || isNativeApp()) return;
    if (!/Android/i.test(navigator.userAgent)) return;
    if (window.location.pathname.startsWith("/payment")) return;
    if (wasInstallPromptDismissed()) return;
    // Let the signed-out / announcement gates take the screen first if one of them is opening.
    const timer = window.setTimeout(() => setShow(true), 1500);
    return () => window.clearTimeout(timer);
  }, []);

  if (!show) return null;

  function dismiss() {
    markInstallPromptDismissed();
    setShow(false);
  }

  function openInApp() {
    markInstallPromptDismissed();
    const { origin, host, pathname, search, hash } = window.location;
    // intent:// is the reliable user-gesture hand-off from a browser. The browser fallback keeps
    // a device without the app on this same page rather than dumping it at the Play Store (the app
    // is not published there). The hash is carried in the fallback only; App Links followed from a
    // shared URL still deliver the fragment to DeepLinkGate intact.
    const fallback = `${origin}${pathname}${search}${hash}`;
    window.location.href =
      `intent://${host}${pathname}${search}#Intent;scheme=https;package=com.rentmaster.app;` +
      `S.browser_fallback_url=${encodeURIComponent(fallback)};end`;
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-[55] p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] animate-fade-in">
      <div className="mx-auto max-w-md rounded-2xl border border-line/[0.08] bg-surface/95 p-4 shadow-2xl backdrop-blur">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-primary/10 p-2 text-primary">
            <Smartphone className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold text-heading">{t("Open Bari360 as an app")}</h3>
            <p className="mt-0.5 text-xs text-subtle">
              {t("Install the app for a faster experience, or keep using this browser.")}
            </p>
          </div>
          <button type="button" onClick={dismiss} aria-label={t("Close")}
            className="rounded-lg p-1 text-subtle transition hover:bg-overlay/[0.06] hover:text-fg">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" icon={ExternalLink} onClick={openInApp}>{t("Open in app")}</Button>
          <Button size="sm" variant="secondary" onClick={dismiss}>{t("Continue in browser")}</Button>
          <a href={LATEST_APK_URL}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-line/[0.12] bg-overlay/[0.06] px-3 py-1.5 text-xs font-semibold text-fg transition hover:bg-overlay/[0.1]">
            <Download className="h-3.5 w-3.5" />
            {t("Download app")}
          </a>
        </div>
      </div>
    </div>
  );
}
