"use client";

import { useEffect } from "react";
import { isNativeApp } from "../lib/platform";

// Routes we are willing to navigate to from an incoming intent. An intent is attacker-reachable —
// any app on the device can send one — so the manifest's host filter is not enough. Only paths the
// Web app actually renders are accepted; everything else is ignored.
const ALLOWED_PATHS = [
  "/", "/owner", "/tenant", "/building", "/admin", "/plans", "/help",
  "/privacy", "/terms", "/about", "/payment", "/reset-password",
];

function isAllowedPath(pathname: string): boolean {
  return ALLOWED_PATHS.some((base) =>
    base === "/" ? pathname === "/" : pathname === base || pathname.startsWith(`${base}/`),
  );
}

// =====================================================================================
// Turns an Android App Link into an in-app navigation.
//
// WHY IT IS NEEDED AT ALL. This app is a remote-URL Capacitor shell: the WebView is already
// showing www.bari360.space, so when Android hands us a deep link the app comes to the foreground
// on whatever page it was last on. The URL that caused it is delivered as an `appUrlOpen` event
// and is otherwise simply dropped — the user would be back in the app but on the wrong screen.
// This listener is what actually moves them to the linked page (payment results, a dashboard tab,
// the public plans page, and the rest of the allow-listed routes).
//
// Renders nothing. Native-only: in a browser there is no bridge and no deep link to receive.
//
// Uses @capacitor/app, already a dependency and already used this way by update-gate,
// maintenance-gate, announcement-gate and lib/use-revalidate — no new plugin, so this costs the
// APK nothing beyond the manifest entry.
// =====================================================================================

export function DeepLinkGate() {
  useEffect(() => {
    if (!isNativeApp()) return;

    let cancelled = false;
    let remove: (() => void) | undefined;

    (async () => {
      try {
        const { App } = await import("@capacitor/app");
        const handle = await App.addListener("appUrlOpen", ({ url }) => {
          if (cancelled || !url) return;
          let target: URL;
          try {
            target = new URL(url);
          } catch {
            return; // not a URL we can act on
          }

          // Only ever navigate WITHIN our own origin and to a route we actually render. The
          // manifest matches any path on www.bari360.space, but an intent is attacker-reachable —
          // any app on the device can send one — so this must not become a way to point our
          // WebView, session and all, at someone else's page.
          if (target.origin !== window.location.origin) return;
          if (!isAllowedPath(target.pathname)) return;

          const next = `${target.pathname}${target.search}${target.hash}`;
          // Already there (the link re-opened the page we are on): reload rather than no-op, so a
          // second payment attempt re-runs its effect instead of showing a stale result.
          if (next === `${window.location.pathname}${window.location.search}${window.location.hash}`) {
            window.location.reload();
            return;
          }
          if (target.pathname.startsWith("/payment")) {
            // The gateway screen we came from is a dead end to go Back to.
            window.location.replace(next);
          } else {
            window.location.assign(next);
          }
        });
        remove = () => { void handle.remove(); };
      } catch {
        /* no bridge — nothing to listen for */
      }
    })();

    return () => { cancelled = true; remove?.(); };
  }, []);

  return null;
}
