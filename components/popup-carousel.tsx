"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useLang, useT } from "../lib/i18n";
import { useIsMobile } from "../lib/use-is-mobile";
import { popupImageFor } from "../lib/popup-preload";

// =============================================================================
// The popup, shared by the app-open announcements and the sign-in banners.
//
// ONE COMPONENT FOR BOTH, and for one item or ten. The two features differ only in WHERE they are
// shown, which is their gates' business, not this one's — and the admin edits them side by side, so
// two near-copies would drift in exactly the details a reader notices.
//
// ⭐ RESPONSIVE BANNER FRAMING: desktop gets a wide horizontal card (~70% of the viewport, 16:9),
// phones get a 9:16 vertical card. Each banner can carry a dedicated wide image (`imageUrl`) and
// a dedicated portrait image (`imageUrlMobile`); a legacy single image stays letterboxed with
// object-contain so text near its edges is never cropped. Fixed aspect ratios stop layout shift.
//
// ⭐ PROMO-CARD LOOK, NOT A DIALOG (UIDesigns/pop_up_design.jpeg). The image fills a centred,
// rounded card edge to edge, the app stays visible behind a light frosted veil, and the only control
// is a round ✕ floating off the card's corner.
//
// ⭐ ONE DISMISSAL, HOWEVER MANY ITEMS. Several active banners are browsed by swiping or by the
// dots under the card; the ✕ closes the whole set. With a single item, every trace of the carousel
// is gone — no dots, nothing to swipe.
// =============================================================================

export type PopupPlacement = "both" | "mobile" | "desktop";

export interface PopupItem {
  id: string;
  active: boolean;
  titleEn: string;
  titleBn: string;
  bodyEn: string;
  bodyBn: string;
  imageUrl: string | null;
  imageUrlMobile?: string | null;
  placement?: PopupPlacement;
}

export interface PopupSet {
  items: PopupItem[];
  updatedAt: string;
}

/** True when this banner is allowed on the current viewport. Gates apply this before opening. */
export function popupVisibleOn(item: PopupItem, isMobile: boolean): boolean {
  const placement = item.placement || "both";
  return placement === "both" || (isMobile ? placement === "mobile" : placement === "desktop");
}

/** How far a finger must travel before it counts as a swipe rather than a tap or a scroll. */
const SWIPE_PX = 40;

export function PopupCarousel({
  items,
  onClose,
  lang: forcedLang,
  forceDevice,
}: {
  items: PopupItem[];
  onClose: () => void;
  /** Forces one edition, so the admin can preview Bangla without switching the whole console. */
  lang?: "en" | "bn";
  /** Forces the phone/desktop frame in the admin preview, regardless of the console's width. */
  forceDevice?: "mobile" | "desktop";
}) {
  const t = useT();
  const appLang = useLang();
  const liveIsMobile = useIsMobile();
  const isMobile = forceDevice ? forceDevice === "mobile" : liveIsMobile;
  const lang = forcedLang ?? (appLang === "bn" ? "bn" : "en");

  const [index, setIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, true>>({});
  const touchX = useRef<number | null>(null);
  // Portal only after mount: rendering it during SSR/hydration would mismatch the server's null.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  // Clamped rather than trusted: an item being removed under us (a refetch mid-view) must not
  // leave this pointing past the end of the list.
  const safeIndex = items.length ? Math.min(index, items.length - 1) : 0;

  // Escape closes, for desktop. The backdrop still does not — same rule as ui.tsx's Modal.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Warm the next slide while the current one is on screen, so swiping is instant.
  useEffect(() => {
    if (!mounted || items.length < 2) return;
    const next = items[((index % items.length) + items.length + 1) % items.length];
    const src = popupImageFor(next, isMobile);
    if (!src) return;
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "image";
    link.href = src;
    document.head.appendChild(link);
    return () => { link.remove(); };
  }, [index, items, isMobile, mounted]);

  // Auto-advance every 3 seconds so users don't have to swipe to see the next banner. Keyed on
  // safeIndex so a manual swipe or dot tap gets a fresh 3 seconds; paused while the page is hidden
  // so a backgrounded app doesn't cycle unseen banners.
  useEffect(() => {
    if (!mounted || items.length < 2) return;
    let timer: ReturnType<typeof setInterval> | null = null;
    const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
    const start = () => {
      stop();
      timer = setInterval(() => {
        if (document.visibilityState === "visible") {
          setIndex((i) => (i + 1) % items.length);
        }
      }, 3000);
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") start();
      else stop();
    };
    if (document.visibilityState === "visible") start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => { stop(); document.removeEventListener("visibilitychange", onVisibility); };
  }, [mounted, items.length, safeIndex]);

  if (!items.length || !mounted) return null;

  const item = items[safeIndex];
  const many = items.length > 1;

  // Fall back to the other edition rather than rendering nothing: an admin who wrote only English
  // should reach Bangla readers with English, not with an empty card.
  const title = (lang === "bn" ? item.titleBn : item.titleEn) || item.titleEn || item.titleBn;
  const body = (lang === "bn" ? item.bodyBn : item.bodyEn) || item.bodyEn || item.bodyBn;
  const src = popupImageFor(item, isMobile);
  const showImage = !!src && !failedImages[item.id];
  const hasText = !!(title || body);
  // Image-only banners have empty title/body by design. If that image is blocked by a network or
  // fails to load, an empty padded card is worse than no card at all — skip it silently.
  if (!showImage && !hasText) return null;

  // Cover only when the uploaded image was made for this orientation. A legacy single image is
  // letterboxed (contain) so text near its edges is never cut off.
  const cover = isMobile ? !!item.imageUrlMobile : !!(item.imageUrl && item.imageUrlMobile);
  const go = (next: number) => setIndex(Math.max(0, Math.min(items.length - 1, next)));

  function onTouchStart(e: React.TouchEvent) {
    touchX.current = e.touches[0]?.clientX ?? null;
  }
  function onTouchEnd(e: React.TouchEvent) {
    if (touchX.current === null) return;
    const dx = (e.changedTouches[0]?.clientX ?? 0) - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) < SWIPE_PX) return;
    go(dx < 0 ? safeIndex + 1 : safeIndex - 1);
  }

  // Portalled to <body> for the same reason as Modal: a transformed ancestor would otherwise become
  // the containing block of this fixed overlay.
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || "Bari360"}
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-surface/60 px-3 md:px-6 backdrop-blur-[3px] animate-fade-in dark:bg-scrim/75"
      style={{
        paddingTop: "calc(1.5rem + env(safe-area-inset-top))",
        paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))",
      }}
    >
      {/* Phones: a 9:16 vertical banner. Desktop: a wide horizontal banner ~70% of the screen. */}
      <div
        className="relative my-auto animate-scale-in"
        style={{
          width: isMobile
            ? "min(90vw, calc(78dvh * 9 / 16))"
            : "min(70vw, calc(80dvh * 16 / 9), 1800px)",
        }}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t("Close")}
          className="absolute -right-2 -top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-surface/90 text-heading shadow-lg ring-1 ring-line/10 backdrop-blur transition hover:bg-surface active:scale-95"
        >
          <X className="h-6 w-6" strokeWidth={2.25} />
        </button>

        {showImage ? (
          <div
            className="overflow-hidden rounded-2xl bg-surface-2 shadow-2xl ring-1 ring-line/[0.06]"
            style={{ aspectRatio: isMobile ? "9 / 16" : "16 / 9" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={item.id + (isMobile ? "-m" : "-d")}
              src={src!}
              alt={title || "Bari360"}
              loading="eager"
              decoding="async"
              ref={(el) => { if (el) el.setAttribute("fetchpriority", "high"); }}
              onError={() => setFailedImages((f) => ({ ...f, [item.id]: true }))}
              className={`block h-full w-full ${cover ? "object-cover" : "object-contain"}`}
            />
          </div>
        ) : (
          <div className="rounded-2xl bg-surface p-5 shadow-2xl ring-1 ring-line/[0.06]">
            {title && <h2 className="pr-6 text-lg font-bold leading-snug text-heading">{title}</h2>}
            {body && <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-fg">{body}</p>}
          </div>
        )}

        {/* The admin's own words are prose they typed, in the language they typed it in, and are
            not ours to rewrite — same rule as lib/notice-i18n.ts. Only our chrome is translated. */}
        {showImage && hasText && (
          <div className="mt-3 max-h-[26dvh] space-y-2 overflow-y-auto rounded-2xl bg-surface p-4 shadow-xl ring-1 ring-line/[0.06]">
            {title && <h2 className="pr-6 text-base font-bold leading-snug text-heading md:text-lg">{title}</h2>}
            {body && <p className="whitespace-pre-wrap text-sm leading-relaxed text-fg">{body}</p>}
          </div>
        )}

        {/* Real buttons, not decorative dots: on a phone they are the reliable way to jump, and a
            screen reader needs to be told which one is current. */}
        {many && (
          <div className="mt-4 flex items-center justify-center gap-1.5">
            {items.map((it, i) => (
              <button
                key={it.id}
                type="button"
                onClick={() => go(i)}
                aria-label={t("Go to {0}").replace("{0}", String(i + 1))}
                aria-current={i === safeIndex}
                className={
                  "h-2 rounded-full shadow-sm ring-1 ring-line/10 transition-all " +
                  (i === safeIndex ? "w-5 bg-primary" : "w-2 bg-surface/80 hover:bg-surface")
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
