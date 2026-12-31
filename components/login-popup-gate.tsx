"use client";

import { useEffect, useState } from "react";
import { PopupCarousel, popupVisibleOn, type PopupSet } from "./popup-carousel";
import { getStoredSession } from "../lib/api-service";
import { useIsMobile } from "../lib/use-is-mobile";
import { markPopupShown, popupVersion, wasPopupShown } from "../lib/popup-session";
import { fetchPopupSet, getEarlyPopupSet, POPUP_ENDPOINTS } from "../lib/popup-preload";

// =============================================================================
// Login banners — mounted at the app root, shown on the signed-out login screen.
//
// A SIBLING of AnnouncementGate, not a flag on it. The two are opposites in the one way that
// matters: the announcement requires a session and skips "/" outright, while this one exists only
// where there is no session. One row whose audience depends on a boolean is how the wrong message
// reaches the wrong people.
//
// Each banner chooses its own viewport via `placement` (Both / Mobile only / Desktop only), so
// wide horizontal banners can run on desktop and 9:16 vertical ones on phones. The head bootstrap
// in app/layout.tsx starts the read and image preload before hydration; this gate reuses it.
// Deliberately NOT remembered once dismissed: they show every time the login page is opened.
// =============================================================================

export function LoginPopupGate() {
  const [set, setSet] = useState<PopupSet | null>(null);
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();

  // Read once per page load. The login page is a page load by definition — there is no in-app
  // navigation to it — so there is nothing to re-check on, unlike the announcement gate.
  useEffect(() => {
    let cancelled = false;

    // Only the signed-out login screen. Checked before using the early read so every other page in
    // the app costs nothing at all.
    const path = typeof window !== "undefined" ? window.location.pathname : "";
    if (path !== "/") return;
    // Someone with a session is mid-redirect to their dashboard; a popup would flash and vanish.
    if (getStoredSession()) return;

    const url = POPUP_ENDPOINTS.login;
    (async () => {
      try {
        const next = (await (getEarlyPopupSet(url) || fetchPopupSet(url))) as PopupSet | null;
        if (cancelled || !next?.items?.length) return;

        // Only open when at least one active banner targets this viewport. Render-time filtering
        // below then keeps it right if the window is resized or the device is rotated.
        const isMobileNow = window.matchMedia?.("(max-width: 1023px)").matches ?? false;
        const visible = next.items.filter((i) => popupVisibleOn(i, isMobileNow));
        if (!visible.length) return;
        const version = popupVersion(next);
        if (wasPopupShown("login", version)) return;
        setSet(next);
        markPopupShown("login", version);
        setOpen(true);
      } catch (err) {
        console.warn(`[login-popup] could not reach ${url} (CORS or network?) — showing nothing.`, err);
      }
    })();

    return () => { cancelled = true; };
  }, []);

  const visibleItems = (set?.items || []).filter((i) => popupVisibleOn(i, isMobile));
  if (!open || !visibleItems.length) return null;

  return <PopupCarousel items={visibleItems} onClose={() => setOpen(false)} />;
}
