"use client";

import { ReactNode, ButtonHTMLAttributes, InputHTMLAttributes, TextareaHTMLAttributes, SelectHTMLAttributes, useState, type CSSProperties, type ComponentType, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { X, Loader2, Search, Eye, EyeOff, ChevronDown, ChevronRight, Crown, type LucideIcon } from "lucide-react";
import { cn } from "../lib/cn";
import { useT } from "../lib/i18n";
import { validateEmail, validatePhone, MAX_EMAIL_LEN } from "../lib/validate";
// Safe direction: lib/api-service.ts imports no component, so this cannot cycle.
import { getStoredSession } from "../lib/api-service";

// NOTE ON TRANSLATION: the primitives below take their text as plain string props, so they
// translate it themselves. That is what makes the dashboards translatable without editing every
// PageHeader/Field/EmptyState call — pages keep passing English, which doubles as the lookup key.
// Strings with no dictionary entry (all of the admin console) render unchanged.
//
// That boundary now also covers PLACEHOLDERS, BUTTON LABELS and BADGE TEXT, which it did not
// before — and that gap was most of the reason the app still showed English after switching to
// Bangla. Roughly 40 placeholders and 60 button labels were plain JSX that never reached `t()`,
// spread across three files of 3,000+ lines each. Translating them here instead of at every call
// site fixes them all at once AND keeps them fixed: a new `<Button>Save</Button>` written next
// year is translated without anyone remembering to wrap it.
//
// Only STRING children are translated (see `translateChildren`). A button containing an element
// is passed through untouched, since there is no string to look up.

/**
 * Translate a component's children when — and only when — they are a bare string.
 *
 * `<Button>Add property</Button>` is a string and becomes "সম্পত্তি যোগ করুন".
 * `<Button><Icon /> {count} left</Button>` is an array and is left exactly as written: the pieces
 * are not a lookup key, and joining them would produce a key that no dictionary entry could ever
 * match. Those few cases stay the caller's job.
 */
function useTranslatedChildren(children: ReactNode): ReactNode {
  const t = useT();
  return typeof children === "string" ? t(children) : children;
}

/** Placeholder/aria-label translation for the raw input primitives. */
function useTranslatedInputProps<T extends { placeholder?: string; "aria-label"?: string }>(props: T): T {
  const t = useT();
  const next: any = { ...props };
  if (typeof props.placeholder === "string") next.placeholder = t(props.placeholder);
  if (typeof props["aria-label"] === "string") next["aria-label"] = t(props["aria-label"]);
  return next;
}

// -----------------------------------------------------------------------------
// Spinner
// -----------------------------------------------------------------------------
export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("h-4 w-4 animate-spin", className)} />;
}

// -----------------------------------------------------------------------------
// ContactIcon — the customer-service brand glyph, for "Contact us" actions.
// -----------------------------------------------------------------------------
// A PNG rather than a lucide icon, so it goes through a CSS mask (see .mask-icon in
// globals.css): the source is a black glyph on transparency, and masking paints it in the
// CURRENT text colour. That means one asset works on a primary button in both themes — white
// in light mode, dark ink in dark mode, where --btn-ink is near-black on bright teal. A plain
// <img> would be stuck at one colour and clash with the label beside it.
//
// Shaped like a lucide icon (a component taking className) so it drops into Button's `icon`.
// The folder is `brandImages` with a capital I — Vercel's filesystem is case-sensitive.
export function ContactIcon({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("mask-icon shrink-0 bg-current", className ?? "h-4 w-4")}
      style={{ "--mask-src": "url(/brandImages/customer-service.png)" } as CSSProperties}
    />
  );
}

// -----------------------------------------------------------------------------
// AndroidIcon — the robot, for the download-the-app control.
// -----------------------------------------------------------------------------
// The only hand-written <svg> in the codebase, and it earns the exception twice over. lucide has
// no Android glyph at all (its `Bot` is a square-headed robot that reads as "chatbot"), and the
// CSS-mask trick ContactIcon uses above cannot help: a mask paints everything in currentColor, so
// the one thing being asked for here — Android's OWN green, not the colour of the text beside it —
// is exactly what it cannot do. Same reason Wordmark ships two images instead of one mask.
//
// `fill="currentColor"` rather than a baked-in hex, so the colour still comes from a token and the
// call site decides it (text-android). See --android in globals.css for why that token is defined
// per theme instead of once.
//
// ⚠️ The Android robot is Google's mark, reproduced under CC BY 3.0, and it is used here only to
// label a link that genuinely downloads an Android app — not as our own branding. If it ever ends
// up somewhere that implies Android endorses Bari360, that is a trademark problem, not a CSS one.
export function AndroidIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
      focusable="false"
      className={cn("shrink-0", className ?? "h-4 w-4")}
    >
      {/* The head: a half-disc with two antennae, and two eyes knocked out of it. evenodd is what
          makes the eyes HOLES rather than same-coloured discs — with the default nonzero rule the
          eye subpaths would merge into the body and the robot would be blind. Holes also mean the
          eyes show whatever is behind the glyph, so it works on any surface in either theme. */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M17.523 15.3414c-.5511 0-.9993-.4486-.9993-.9997s.4482-.9993.9993-.9993c.5511 0 .9993.4482.9993.9993.0001.5511-.4482.9997-.9993.9997m-11.046 0c-.5511 0-.9993-.4486-.9993-.9997s.4482-.9993.9993-.9993c.5511 0 .9993.4482.9993.9993 0 .5511-.4483.9997-.9993.9997m11.4045-6.02l1.9973-3.4592a.416.416 0 00-.1521-.5676.416.416 0 00-.5676.1521l-2.0223 3.503C15.5902 8.2439 13.8533 7.8508 12 7.8508s-3.5902.3931-5.1367 1.0989L4.841 5.4467a.4161.4161 0 00-.5677-.1521.4157.4157 0 00-.1521.5676l1.9973 3.4592C2.6889 11.1867.3432 14.6589 0 18.761h24c-.3435-4.1021-2.6892-7.5743-6.1185-9.4396"
      />
    </svg>
  );
}

// -----------------------------------------------------------------------------
// Wordmark — the full "bari36 + house" lock-up, for headers.
// -----------------------------------------------------------------------------
// Replaces the mark + a separate "Bari360" text node that four screens used to assemble by
// hand. The artwork carries the name, so callers no longer render the word themselves.
//
// TWO images rather than one recoloured asset: the lock-up is two-coloured (brand-ink text,
// brand-red house), so the CSS-mask trick ContactIcon uses cannot work — a mask paints
// everything in a single currentColor and the house would stop being red. The ink half is
// near-black and would vanish on the dark theme, hence the dark variant. Tailwind's dark:
// variant is wired to [data-theme="dark"] (tailwind.config.js), so the swap is pure CSS: no
// JS, no theme hook, and no flash of the wrong one before hydration.
//
// Both files are generated by scripts/gen-icons.mjs from brandImages/logo_new_2.png — do not
// point this at the source artwork, which is frozen at today's hexes instead of following
// brand.config.json.
//
// Sized by HEIGHT only (e.g. "h-8"); the width follows the 2.4:1 aspect ratio.
//
// The pair is wrapped in ONE span rather than returned as a fragment. Every caller drops this
// into a flex container, and two bare children would both count as flex items: the sidebar's
// justify-between would space four children instead of three, and align-items:stretch would
// blow each <img> out to the container's full width — object-contain then centres the artwork
// inside that, so a left-aligned lock-up silently renders centred. One inline-flex child with
// the height on it, and the images filling it, behaves like the single <img> it replaced.
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center", className ?? "h-8")}>
      <img src="/logo-wordmark.png" alt="Bari360" className="h-full w-auto object-contain dark:hidden" />
      <img src="/logo-wordmark-dark.png" alt="Bari360" className="hidden h-full w-auto object-contain dark:block" />
    </span>
  );
}

/**
 * The lock-up as a way home, for the PUBLIC pages.
 *
 * Inside DashboardShell the equivalent is a plain button calling onNavigate: there, home is a
 * hash tab that is already mounted, and a link would be a full page load to reach it. Out here it
 * is a real navigation, so this is a real anchor.
 *
 * href is the login screen, which is the honest answer with JS off and the right thing to open in
 * a new tab — app/page.tsx already bounces an already-signed-in visitor on to their own console,
 * so that route still lands correctly, just via one extra hop. The handler skips the hop when it
 * can read the session itself.
 *
 * The session is read IN THE HANDLER, never during render: getStoredSession() returns null on the
 * server, so reading it while rendering would desynchronise the first paint from the server HTML.
 * A click can only happen after hydration, which is what makes this need no effect and no
 * loading state.
 *
 * The <a> becomes the flex item in place of Wordmark's span, so it repeats that span's layout
 * classes — see the note above about what happens to this lock-up in a flex row without them.
 */
export function WordmarkLink({ className }: { className?: string }) {
  const t = useT();

  function go(e: MouseEvent<HTMLAnchorElement>) {
    // Ctrl/cmd/shift-click and middle-click mean open-elsewhere. Leave them to the browser; they
    // land on the login screen, which forwards a signed-in visitor anyway.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const role = getStoredSession()?.role;
    if (!role) return;
    e.preventDefault();
    // The stored role IS the dashboard route segment — see StoredSession in lib/api-service.ts.
    // assign, not replace: this is ordinary navigation and the back button should still work.
    window.location.assign(`/${role}`);
  }

  return (
    <a
      href="/"
      onClick={go}
      aria-label={t("Go to home")}
      title={t("Go to home")}
      className={cn("inline-flex shrink-0 items-center rounded-lg transition active:scale-95", className ?? "h-8")}
    >
      {/* No className here: the anchor above already carries the height, and passing it twice
          would nest two sized boxes. */}
      <Wordmark className="h-full" />
    </a>
  );
}

export function FullScreenLoader({ label, sub }: { label: string; sub?: string }) {
  const t = useT();
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg">
      <div className="flex flex-col items-center gap-3 text-center animate-fade-in">
        <Spinner className="h-7 w-7 text-primary" />
        <div className="text-lg font-semibold text-fg">{t(label)}</div>
        {sub && <div className="text-xs font-mono text-subtle">{t(sub)}</div>}
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// Search input
// -----------------------------------------------------------------------------
export function SearchInput({
  value,
  onChange,
  placeholder = "Search…",
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const t = useT();
  return (
    <div className={cn("relative w-full sm:max-w-xs", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t(placeholder)}
        className="field-input pl-9 pr-8"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-subtle transition hover:text-fg"
          aria-label={t("Clear search")}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

// -----------------------------------------------------------------------------
// Button
// -----------------------------------------------------------------------------
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "success";
  size?: "sm" | "md";
  loading?: boolean;
  /** A lucide icon, or anything else that renders from a className — e.g. ContactIcon. */
  icon?: LucideIcon | ComponentType<{ className?: string }>;
};

export function Button({
  variant = "primary",
  size = "md",
  loading,
  icon: Icon,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const label = useTranslatedChildren(children);
  const variants = {
    primary:
      "bg-primary hover:bg-primary/90 text-btn-ink shadow-lg shadow-primary/20 border border-primary/40",
    secondary:
      "bg-overlay/[0.06] hover:bg-overlay/[0.1] text-fg border border-line/[0.12]",
    ghost: "bg-transparent hover:bg-overlay/[0.06] text-muted",
    danger:
      "bg-danger hover:bg-danger/90 text-btn-ink shadow-lg shadow-danger/20 border border-danger/40",
    success:
      "bg-success hover:bg-success/90 text-btn-ink shadow-lg shadow-success/20 border border-success/40",
  };
  const sizes = {
    sm: "px-3 py-1.5 text-xs rounded-lg gap-1.5",
    md: "px-4 py-2.5 text-sm rounded-xl gap-2",
  };
  return (
    <button
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center font-semibold transition-all active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading ? <Spinner /> : Icon ? <Icon className="h-4 w-4" /> : null}
      {label}
    </button>
  );
}

// -----------------------------------------------------------------------------
// Card
// -----------------------------------------------------------------------------
export function Card({
  className,
  children,
  hover,
}: {
  className?: string;
  children: ReactNode;
  hover?: boolean;
}) {
  return (
    <div
      className={cn(
        "card-surface",
        hover && "transition-all hover:border-primary/30 hover:bg-surface-2",
        className
      )}
    >
      {children}
    </div>
  );
}

// -----------------------------------------------------------------------------
// Stat tile
// -----------------------------------------------------------------------------
const accentMap = {
  indigo: "text-primary",
  emerald: "text-success",
  amber: "text-warning",
  cyan: "text-accent",
  rose: "text-danger",
  violet: "text-accent",
} as const;

export function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  accent = "indigo",
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  icon?: LucideIcon;
  accent?: keyof typeof accentMap;
}) {
  const t = useT();
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div className="text-[11px] font-bold uppercase tracking-wider text-muted">
          {t(label)}
        </div>
        {Icon && (
          <div className={cn("rounded-lg bg-overlay/[0.04] p-1.5", accentMap[accent])}>
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
      <div className={cn("mt-3 text-2xl font-black tracking-tight sm:text-3xl", accentMap[accent])}>
        {value}
      </div>
      {sub && <div className="mt-1 text-xs text-subtle">{sub}</div>}
    </Card>
  );
}

// -----------------------------------------------------------------------------
// Badge
// -----------------------------------------------------------------------------
export function Badge({
  children,
  tone = "slate",
  className,
}: {
  children: ReactNode;
  tone?: "slate" | "emerald" | "amber" | "rose" | "indigo" | "cyan";
  className?: string;
}) {
  const label = useTranslatedChildren(children);
  const tones = {
    slate: "bg-overlay/[0.06] text-muted border-line/[0.12]",
    emerald: "bg-success/10 text-success border-success/20",
    amber: "bg-warning/10 text-warning border-warning/20",
    rose: "bg-danger/10 text-danger border-danger/20",
    indigo: "bg-primary/10 text-primary border-primary/20",
    cyan: "bg-accent/10 text-accent border-accent/20",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider",
        tones[tone],
        className
      )}
    >
      {label}
    </span>
  );
}

// =============================================================================
// HUB PRIMITIVES
//
// The three shapes the owner Overview is built from. They live here rather than in the page so
// they follow this file's translation boundary (see the note at the top): each takes its copy as
// plain string props and looks it up itself, so call sites keep passing English.
//
// Tones are named for the SEMANTIC token they resolve to (success/danger/warning/primary), unlike
// the older accentMap/Badge palettes above, whose colour names (indigo, cyan, rose) stopped
// describing the rendered colour after the rebrand.
// =============================================================================

type HubTone = "neutral" | "primary" | "success" | "warning" | "danger";

/** Icon chip + card border, per tone. */
const hubChip: Record<HubTone, string> = {
  neutral: "bg-overlay/[0.05] text-muted",
  primary: "bg-primary/10 text-primary",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  danger: "bg-danger/10 text-danger",
};
const hubBorder: Record<HubTone, string> = {
  neutral: "border-line/[0.08]",
  primary: "border-primary/25",
  success: "border-success/25",
  warning: "border-warning/30",
  danger: "border-danger/25",
};
/** Filled count pill. text-btn-ink rather than text-white: on the dark theme every tone token is
 *  a light tint and white-on-light would be unreadable, while --btn-ink flips to near-black. */
const hubPill: Record<HubTone, string> = {
  neutral: "bg-overlay/[0.1] text-fg",
  primary: "bg-primary text-btn-ink",
  success: "bg-success text-btn-ink",
  warning: "bg-warning text-btn-ink",
  danger: "bg-danger text-btn-ink",
};

/**
 * The big brand-red section header that opens the Overview, doubling as its collapse control.
 *
 * The whole bar is the button, not a separate chevron — a 44px-tall target on a phone beats a
 * 20px icon, and there is nothing else in the bar to click.
 */
export function SectionBanner({
  title,
  subtitle,
  icon: Icon,
  badgeLabel,
  open,
  onToggle,
}: {
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  /** Small translucent pill beside the title, e.g. "Live". */
  badgeLabel?: string;
  open: boolean;
  onToggle: () => void;
}) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className="flex w-full items-center gap-3 rounded-[22px] bg-primary px-4 py-4 text-left text-btn-ink shadow-lg shadow-primary/25 transition active:scale-[0.99]"
    >
      {/* bg-btn-ink, NOT bg-white: on the dark theme --primary is a light salmon and --btn-ink is
          near-black, so a white chip and white text would both disappear into the banner. */}
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-btn-ink/15">
        <Icon className="h-6 w-6" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-display text-2xl font-extrabold leading-none">{t(title)}</span>
          {badgeLabel && (
            <span className="rounded-full bg-btn-ink/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
              {t(badgeLabel)}
            </span>
          )}
        </span>
        {subtitle && (
          <span className="mt-1.5 block truncate text-xs font-medium opacity-90">{t(subtitle)}</span>
        )}
      </span>
      <ChevronDown
        className={cn("h-5 w-5 shrink-0 transition-transform", !open && "-rotate-90")}
        aria-hidden
      />
    </button>
  );
}

/**
 * A headline number on a tinted card — the money pair at the top of the Overview.
 *
 * Deliberately NOT a variant of StatCard above: StatCard is the neutral 4-up tile the admin,
 * tenant and building dashboards all still use, and this one colours its label, value, border and
 * sub together. Folding both into one component would mean a flag that changes five things at once.
 */
export function MetricCard({
  label,
  value,
  sub,
  icon: Icon,
  tone,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  icon?: LucideIcon;
  tone: "success" | "danger";
}) {
  const t = useT();
  const isDanger = tone === "danger";
  return (
    <div
      className={cn(
        "rounded-[20px] border bg-surface p-4 shadow-card",
        isDanger ? "border-danger/25" : "border-success/25",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={cn(
            "text-[10px] font-bold uppercase tracking-wider",
            isDanger ? "text-danger" : "text-heading",
          )}
        >
          {t(label)}
        </span>
        {Icon && (
          <span
            className={cn(
              "flex h-6 w-6 shrink-0 items-center justify-center rounded-lg",
              isDanger ? "bg-danger/10 text-danger" : "bg-success/10 text-success",
            )}
          >
            <Icon className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
      <div
        className={cn(
          "mt-2 font-display text-2xl font-extrabold leading-none tracking-tight sm:text-3xl",
          isDanger ? "text-danger" : "text-success",
        )}
      >
        {value}
      </div>
      {sub && (
        <div className={cn("mt-1.5 text-[11px]", isDanger ? "text-danger/80" : "text-subtle")}>
          {sub}
        </div>
      )}
    </div>
  );
}

/**
 * One tile in the Overview's launcher grid: icon, name, one line of live detail, and a trailing
 * marker.
 *
 * Trailing precedence is deliberate — a count outranks a price tag outranks a hint. A locked tab
 * with unread items would otherwise show "VIP" and hide the number that says why to open it.
 */
export function HubTile({
  label,
  sub,
  icon: Icon,
  tone = "neutral",
  badge,
  locked,
  trailing,
  onClick,
}: {
  label: string;
  sub?: ReactNode;
  icon: LucideIcon;
  tone?: HubTone;
  badge?: number;
  /** Paid add-on the account has not unlocked — a price tag, not a barrier. The tab still opens
   *  and explains itself, exactly as the sidebar crown already promises. */
  locked?: boolean;
  /** Overrides the default chevron when the tile has a better affordance (e.g. Support's phone). */
  trailing?: ReactNode;
  onClick: () => void;
}) {
  const t = useT();
  const hasBadge = typeof badge === "number" && badge > 0;
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-[20px] border bg-surface p-3.5 text-left shadow-card transition hover:border-primary/40 active:scale-[0.98]",
        hubBorder[tone],
      )}
    >
      <span
        className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", hubChip[tone])}
      >
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-[15px] font-extrabold leading-tight text-heading">
          {t(label)}
        </span>
        {/* Wraps to two lines rather than truncating: a tile whose trailing slot holds the wide
            VIP pill has little room left, and "Ledger &…" tells the reader nothing. Grid rows
            stretch, so the tile beside it grows to match instead of the row going ragged. */}
        {sub && <span className="mt-0.5 block text-[11px] leading-snug text-subtle line-clamp-2">{sub}</span>}
      </span>
      {hasBadge ? (
        <span
          className={cn(
            "flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-bold",
            hubPill[tone],
          )}
        >
          {badge}
        </span>
      ) : locked ? (
        <span
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-warning/15 px-2 py-1 text-[9px] font-black uppercase tracking-wider text-warning ring-1 ring-warning/30"
          aria-label={t("Paid add-on")}
        >
          <Crown className="h-3 w-3" aria-hidden /> VIP
        </span>
      ) : (
        trailing ?? <ChevronRight className="h-4 w-4 shrink-0 text-faint" aria-hidden />
      )}
    </button>
  );
}

// -----------------------------------------------------------------------------
// Page header
// -----------------------------------------------------------------------------
export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  const t = useT();
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-heading">{t(title)}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{t(subtitle)}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

// -----------------------------------------------------------------------------
// Empty state
// -----------------------------------------------------------------------------
export function EmptyState({
  icon: Icon,
  title,
  hint,
  action,
}: {
  icon: LucideIcon;
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  const t = useT();
  return (
    <Card className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      <div className="rounded-2xl border border-line/[0.08] bg-overlay/[0.03] p-4 text-subtle">
        <Icon className="h-7 w-7" />
      </div>
      <div className="text-sm font-semibold text-fg">{t(title)}</div>
      {hint && <div className="max-w-sm text-xs text-subtle">{t(hint)}</div>}
      {action && <div className="mt-2">{action}</div>}
    </Card>
  );
}

// -----------------------------------------------------------------------------
// Alert banner
// -----------------------------------------------------------------------------
export function Alert({ children }: { children: ReactNode }) {
  return (
    <div className="animate-fade-in rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
      {children}
    </div>
  );
}

// -----------------------------------------------------------------------------
// Modal
// -----------------------------------------------------------------------------
export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  size = "md",
  dismissible = true,
  headerClassName,
  bodyClassName,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  size?: "md" | "lg" | "xl";
  /** false = no close button at all, so the dialog cannot be dismissed (e.g. maintenance). */
  dismissible?: boolean;
  /** Escape hatch for a dense caller (e.g. the print preview) — defaults are unchanged. */
  headerClassName?: string;
  bodyClassName?: string;
}) {
  const t = useT();
  // Portal to <body> so the modal escapes any transformed ancestor (e.g. the
  // dashboard's `animate-slide-up` wrapper retains a transform, which would otherwise
  // make it the containing block for our `position: fixed` overlay and shrink it).
  //
  // Safe areas: `body` carries the inset padding (globals.css), but this overlay is
  // `position: fixed`, so it is sized against the VIEWPORT and ignores that padding entirely.
  // On a phone the modal is a bottom sheet, so without its own insets the footer buttons sit
  // underneath the Android gesture bar. Hence the explicit env() padding below.
  //
  // Dismissal: the ✕ button only. The backdrop deliberately carries no onClick — a stray click
  // or a text-selection drag that ended outside the panel used to discard a half-filled form.
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-scrim/80 backdrop-blur-sm animate-fade-in">
      {/* min-h-full wrapper: centers when short, lets the whole thing scroll from the
          true top when tall — so the modal header is never clipped. */}
      <div
        className="flex min-h-full items-end justify-center p-0 sm:items-center sm:p-4"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <div
          // The insets go through CSS vars so the max-height can still differ per breakpoint
          // (inline `max-height` would win over every class and flatten that distinction).
          style={{
            "--safe-t": "env(safe-area-inset-top)",
            "--safe-b": "env(safe-area-inset-bottom)",
          } as CSSProperties}
          className={cn(
            "flex w-full animate-scale-in flex-col overflow-hidden rounded-t-3xl border border-line/[0.1] bg-surface shadow-2xl",
            "max-h-[calc(100dvh-var(--safe-t)-var(--safe-b))] sm:max-h-[calc(100dvh-2rem-var(--safe-t)-var(--safe-b))] sm:rounded-2xl",
            size === "xl" ? "sm:max-w-4xl lg:max-w-5xl" : size === "lg" ? "sm:max-w-2xl" : "sm:max-w-md"
          )}
        >
          <div className={cn("flex shrink-0 items-start justify-between gap-4 border-b border-line/[0.08] p-5", headerClassName)}>
            <div>
              <h2 className="text-lg font-bold text-heading">{t(title)}</h2>
              {subtitle && <p className="mt-0.5 text-xs text-muted">{t(subtitle)}</p>}
            </div>
            {dismissible && (
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-muted transition hover:bg-overlay/[0.06] hover:text-heading"
                aria-label={t("Close")}
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
          <div
            className={cn("flex-1 overflow-y-auto p-5", bodyClassName)}
            // Clears the phone's gesture bar so the last control in a bottom sheet stays tappable.
            style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))" }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

// -----------------------------------------------------------------------------
// Form fields
// -----------------------------------------------------------------------------
export function Field({
  label,
  hint,
  children,
  required,
  error,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  required?: boolean;
  /** Validation message. Replaces the hint while set — two lines of guidance under one box
   *  competing for attention is worse than one, and the error is the urgent one. */
  error?: string;
}) {
  const t = useT();
  return (
    <label className="block space-y-1.5">
      {/* Every field says which it is: a red asterisk when it must be filled in, a quiet
          "optional" when it need not be. Silence used to mean optional, which only reads that
          way once you already know the form. The tag drops out of the label's bold uppercase so
          it reads as an aside rather than part of the name. */}
      <span className="block text-[11px] font-bold uppercase tracking-wider text-muted">
        {t(label)}{" "}
        {required ? (
          <span className="text-danger">*</span>
        ) : (
          <span className="text-[10px] font-normal normal-case tracking-normal text-faint">{t("optional")}</span>
        )}
      </span>
      {children}
      {error ? (
        // role="alert" so a screen reader announces it when it appears, rather than only on the
        // next time focus happens to pass through the field.
        <span role="alert" className="block text-[11px] font-medium text-danger">{t(error)}</span>
      ) : (
        hint && <span className="block text-[11px] text-subtle">{t(hint)}</span>
      )}
    </label>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const p = useTranslatedInputProps(props);
  return <input {...p} className={cn("field-input", props.className)} />;
}

// -----------------------------------------------------------------------------
// Validated fields
//
// Label + input + inline error in one component, because every email/phone box in the app wants
// exactly the same three things and had none of them.
//
// The error appears on BLUR, not on every keystroke: complaining that "j" is not an email while
// someone is still typing "jane@…" trains people to ignore the message. Once a field has been
// marked wrong it re-checks as they type, so the error clears the moment it is fixed rather
// than making them tab away to find out.
//
// These are an affordance, not a gate. Submit handlers must still call validateEmail /
// validatePhone from lib/validate, and the API validates again — a determined caller never
// touches this code at all.
// -----------------------------------------------------------------------------

interface ValidatedFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  hint?: string;
  placeholder?: string;
  /** Error forced by the parent (e.g. after a failed submit), shown even before first blur. */
  error?: string;
  className?: string;
  autoFocus?: boolean;
  disabled?: boolean;
}

function useBlurValidation(
  value: string,
  validate: (v: string, opts: { required?: boolean }) => { ok: boolean; error: string },
  required?: boolean,
) {
  const [touched, setTouched] = useState(false);
  // Recomputed every render, so once `touched` is set the message follows the value live and
  // disappears the instant the input becomes valid.
  const result = validate(value, { required });
  return {
    error: touched && !result.ok ? result.error : "",
    onBlur: () => setTouched(true),
  };
}

export function EmailField({
  label, value, onChange, required, hint, placeholder = "you@example.com",
  error, className, autoFocus, disabled,
}: ValidatedFieldProps) {
  const v = useBlurValidation(value, validateEmail, required);
  const shown = error || v.error;
  return (
    <Field label={label} required={required} hint={hint} error={shown}>
      <input
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={MAX_EMAIL_LEN}
        placeholder={placeholder}
        value={value}
        autoFocus={autoFocus}
        disabled={disabled}
        aria-invalid={!!shown}
        onChange={(e) => onChange(e.target.value)}
        onBlur={v.onBlur}
        className={cn("field-input", shown && "border-danger/50", className)}
      />
    </Field>
  );
}

export function PhoneField({
  label, value, onChange, required, hint, placeholder = "01712345678",
  error, className, autoFocus, disabled,
}: ValidatedFieldProps) {
  const v = useBlurValidation(value, validatePhone, required);
  const shown = error || v.error;
  return (
    <Field label={label} required={required} hint={hint} error={shown}>
      <input
        type="tel"
        // "tel" rather than "numeric" so the + for international numbers is reachable on a phone
        // keypad — the app accepts them, so the keyboard has to be able to type them.
        inputMode="tel"
        autoComplete="tel"
        // 15 E.164 digits + a leading "+", with room for the spaces and dashes people type.
        maxLength={20}
        placeholder={placeholder}
        value={value}
        autoFocus={autoFocus}
        disabled={disabled}
        aria-invalid={!!shown}
        onChange={(e) => onChange(e.target.value)}
        onBlur={v.onBlur}
        className={cn("field-input font-mono", shown && "border-danger/50", className)}
      />
    </Field>
  );
}

/**
 * A password box with a reveal toggle. Typing a password blind is the main way people mistype
 * one, and this app asks for them on screens with no "try again" affordance (reset links expire).
 *
 * `leftIcon` exists because the sign-in and reset screens already draw a Lock inside the box;
 * passing it here keeps that markup in one place instead of each caller positioning its own.
 */
export function PasswordInput({
  leftIcon: Left,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { leftIcon?: LucideIcon }) {
  const [show, setShow] = useState(false);
  const t = useT();
  const label = show ? t("Hide password") : t("Show password");

  return (
    <div className="relative">
      {Left && (
        <Left className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
      )}
      <input
        {...props}
        type={show ? "text" : "password"}
        // field-input reserves no room on the right, so without pr-11 the toggle sits on top of
        // a long value.
        className={cn("field-input pr-11", Left && "pl-10", className)}
      />
      <button
        type="button" // never submits the form it lives in
        onClick={() => setShow((s) => !s)}
        aria-label={label}
        title={label}
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted transition hover:text-heading"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const p = useTranslatedInputProps(props);
  return <textarea {...p} className={cn("field-input resize-none", props.className)} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  const p = useTranslatedInputProps(props);
  return (
    <select
      {...p}
      className={cn("field-input appearance-none cursor-pointer", props.className)}
    />
  );
}
