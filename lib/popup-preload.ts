// =============================================================================
// EARLY POPUP LOADING — kill the hydration -> API -> image waterfall.
//
// A popup banner used to appear seconds after the login form: React had to hydrate,
// the gate's useEffect issued a fetch, the JSON came back, PopupCarousel mounted, and
// only THEN did <img> open a cold connection to Supabase Storage (up to 8 MB).
//
// POPUP_EARLY_BOOTSTRAP is injected into <head> by app/layout.tsx. It starts the
// active-banner JSON request before hydration and, the moment the JSON lands, injects
// <link rel="preconnect"> + <link rel="preload" as="image" fetchpriority="high"> for
// the first banner that applies to this viewport. The gates then consume the SAME
// in-flight promise via getEarlyPopupSet() instead of issuing a second request.
//
// `no-store` is preserved: admin Show/Hide changes still take effect on every open.
// =============================================================================

import { BACKEND_API_BASE } from "./api-service";

export const POPUP_ENDPOINTS = {
  login: "/api/app/login-popup",
  announcement: "/api/app/announcement",
} as const;

export interface EarlyPopupItem {
  id: string;
  active: boolean;
  imageUrl?: string | null;
  imageUrlMobile?: string | null;
  placement?: "both" | "mobile" | "desktop";
}

export interface EarlyPopupSet {
  items: EarlyPopupItem[];
  updatedAt: string;
}

type EarlyStore = Record<string, Promise<EarlyPopupSet | null>>;

const STORE_KEY = "__BARI360_POPUP_EARLY__";

function store(): EarlyStore {
  if (typeof window === "undefined") return {};
  const w = window as unknown as Record<string, unknown>;
  if (!w[STORE_KEY]) w[STORE_KEY] = {};
  return w[STORE_KEY] as EarlyStore;
}

/** Pick the image a given viewport will actually render. */
export function popupImageFor(item: EarlyPopupItem, isMobile: boolean): string | null {
  const url = isMobile
    ? item.imageUrlMobile || item.imageUrl
    : item.imageUrl || item.imageUrlMobile;
  return url && /^https:\/\//i.test(url) ? url : null;
}

/** True when this item may appear on the current viewport. */
export function popupVisibleOn(item: EarlyPopupItem, isMobile: boolean): boolean {
  const placement = item.placement || "both";
  return placement === "both" || (isMobile ? placement === "mobile" : placement === "desktop");
}

/** The promise started by the head bootstrap, or null if the bootstrap did not run. */
export function getEarlyPopupSet(path: string): Promise<EarlyPopupSet | null> | null {
  return store()[path] || null;
}

/** A fresh, uncached read — used when the native app returns from the background. */
export async function fetchPopupSet(path: string): Promise<EarlyPopupSet | null> {
  try {
    const res = await fetch(`${BACKEND_API_BASE}${path}`, { cache: "no-store" });
    if (!res.ok) return null;
    const json = await res.json();
    const data = json?.data as EarlyPopupSet | undefined;
    return data && Array.isArray(data.items) ? data : null;
  } catch {
    return null;
  }
}

/**
 * Injected verbatim into <head>. Deliberately plain ES5-ish JS: it runs before any bundle,
 * in older Android WebViews, and touches nothing but document.head and fetch.
 */
export const POPUP_EARLY_BOOTSTRAP = `(function(){
  try {
    var base = ${JSON.stringify(BACKEND_API_BASE)};
    var store = {};
    window.__BARI360_POPUP_EARLY__ = store;
    var isMobile = !!(window.matchMedia && window.matchMedia('(max-width: 1023px)').matches);
    var preconnected = {};
    function ensurePreconnect(url) {
      try {
        var origin = new URL(url).origin;
        if (preconnected[origin]) return;
        preconnected[origin] = true;
        var pc = document.createElement('link');
        pc.rel = 'preconnect'; pc.href = origin; pc.crossOrigin = '';
        document.head.appendChild(pc);
      } catch (e) {}
    }
    function preloadFirst(data) {
      if (!data || !Array.isArray(data.items)) return;
      for (var i = 0; i < data.items.length; i++) {
        var it = data.items[i];
        if (!it || !it.active) continue;
        var p = it.placement || 'both';
        if (p !== 'both' && p !== (isMobile ? 'mobile' : 'desktop')) continue;
        var url = isMobile ? (it.imageUrlMobile || it.imageUrl) : (it.imageUrl || it.imageUrlMobile);
        if (!url || !/^https:\\/\\//i.test(url)) continue;
        ensurePreconnect(url);
        var link = document.createElement('link');
        link.rel = 'preload'; link.as = 'image';
        link.setAttribute('fetchpriority', 'high');
        link.href = url;
        document.head.appendChild(link);
        break;
      }
    }
    function start(path) {
      store[path] = fetch(base + path, { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          var data = j && j.data;
          preloadFirst(data);
          return data && Array.isArray(data.items) ? data : null;
        })
        .catch(function () { return null; });
    }
    start('${POPUP_ENDPOINTS.announcement}');
    // The login banner never applies once signed in; only the landing page starts it.
    if (window.location.pathname === '/') start('${POPUP_ENDPOINTS.login}');
  } catch (e) {}
})();`;
