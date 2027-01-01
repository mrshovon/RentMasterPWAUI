"use client";

import { ReactNode, useCallback, useEffect, useState } from "react";
import {
  LayoutDashboard, Users, CreditCard, Megaphone, Plus, Ban, KeyRound,
  Trash2, Mail, CheckCircle2, ShieldOff, ShieldCheck, Inbox, Building2, Eye,
  RotateCcw, CircleDollarSign, Pencil, Power, Percent, LifeBuoy, MessageSquare, User, Copy,
  Wallet, Upload, Image as ImageIcon, X, Check, HardHat, Settings, Wrench,
  BarChart3, Radio, Smartphone, Globe, TrendingUp, TrendingDown, Minus, EyeOff,
  ScrollText, ChevronDown, RefreshCw, Archive, LogIn, Type, Send, Ticket,
} from "lucide-react";
import { cn } from "../../lib/cn";
import { rentMasterFetch, uploadFile, uploadFileMeta } from "../../lib/api-service";
import { toast } from "../../components/toast";
import { confirmDialog, confirmChoice } from "../../components/confirm";
import { useSessionGuard } from "../../lib/use-session";
import { usePresenceHeartbeat } from "../../lib/presence";
import { useTabState } from "../../lib/use-tab";
import { usePendingAction } from "../../lib/use-pending";
import { useRevalidateOnFocus } from "../../lib/use-revalidate";
import {
  AdminOwner, AdminOwnerDetail, SubscriptionTier,
  SupportTicket, TicketStatus, TicketCategory, PriorityLevel,
  PasswordResetRecord, ResetMethod, ContactMessage, ContactStatus,
  PaymentSubmission, PaymentSubmissionStatus, PaymentConfig, PaymentMethods, UddoktaPayConfigView,
  CouponRow,
  MaintenanceMode, NoticeScope, AccountProfile, AnalyticsSummary, DayCount,
  LogRecord, LogLevel, LogSource, LogsResponse,
  AdminBuildingRow, AdminBuildingDetail, AdminArchivedBuilding, BuildingPlanInvoice, BuildingPlanRequest,
} from "../../types/api";
import { formatCurrency, formatDate, formatDateTime } from "../../lib/format";
import { DashboardShell, NavItem } from "../../components/shell";
import { AttachmentStrip } from "../../components/attachments";
import { AppSettingsCard } from "../../components/app-settings-card";
import { PopupListEditor } from "../../components/popup-list-editor";
import { AdminOnboardingDeletes } from "../../components/admin-onboarding-deletes";
// The legal editor previews through the REAL renderer and the REAL parser, so what an admin
// approves is literally what /terms and /privacy will show. LEGAL_DOCS is the compiled fallback
// the editor publishes when its textarea is left empty.
import { LegalDocument } from "../../components/legal-document";
import { LEGAL_DOCS, type LegalDoc } from "../../content/legal/generated";
import { extract } from "../../lib/legal-markdown.mjs";
import { OwnerProfileCard } from "../../components/profile-card";
import {
  Card, StatCard, Badge, Button, Modal, Field, TextInput, TextArea, Select,
  PageHeader, EmptyState, Alert, FullScreenLoader, SearchInput, Spinner,
  SectionBanner, MetricCard, HubTile,
  EmailField, PhoneField,
} from "../../components/ui";
import { validateEmail, validatePhone, buildingAdminLoginId, isSystemLogin } from "../../lib/validate";
import {
  NOTICE_TARGET_OPTIONS, noticeAudienceForScope, noticeAudienceForWelcome, type NoticeAudience,
} from "../../lib/notice-targets";
import { PLAN_ADDONS, AddonKey, addonsOnTier, FREE_TIER_ID } from "../../lib/addons";
// The VERBATIM table. This console is English by standing decision (see lib/locales/bn.ts)
// but renders DashboardShell, which puts a language toggle in its header — so a translating
// table would leave it half-Bangla. check-i18n has a guard that fails the build if any other
// file imports this.
import { AdminDataTable } from "../../components/data-table";
import {
  LATIN_FONTS, BANGLA_FONTS, buildStack, EMPTY_FONT_CONFIG,
  type FontConfigView, type FontSlotView, type CustomFontView,
} from "../../lib/font-catalog";
import { isSafeFontUrl, fontFormatFor } from "../../lib/font-validate";
import { applyFontsOnThisDevice } from "../../components/font-gate";

const ticketStatusTone: Record<TicketStatus, "slate" | "indigo" | "cyan" | "emerald"> = {
  submitted: "slate", assigned: "indigo", in_progress: "cyan", done: "emerald",
};
const ticketStatusLabel: Record<TicketStatus, string> = {
  submitted: "Submitted", assigned: "Assigned", in_progress: "In progress", done: "Done",
};
const ticketCategoryLabel: Record<TicketCategory, string> = {
  billing: "Billing", technical: "Technical", account: "Account",
  feature_request: "Feature request", other: "Other",
};
const ticketPriorityTone: Record<PriorityLevel, "slate" | "amber" | "rose"> = {
  low: "slate", medium: "amber", high: "rose", urgent: "rose",
};

export default function AdminDashboard() {
  const { session, checkingSession, logout } = useSessionGuard("admin");
  usePresenceHeartbeat(!checkingSession);
  const { isPending, run } = usePendingAction();
  const [tab, setTab] = useTabState("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [owners, setOwners] = useState<AdminOwner[]>([]);
  const [tiers, setTiers] = useState<SubscriptionTier[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [resets, setResets] = useState<PasswordResetRecord[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [payments, setPayments] = useState<PaymentSubmission[]>([]);
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [buildings, setBuildings] = useState<AdminBuildingRow[]>([]);
  const [account, setAccount] = useState<AccountProfile | null>(null);
  // Platform-wide counts for the Overview tiles (tenants + online). The Analytics tab fetches
  // its own copy with a date range; this one is just the default window.
  const [stats, setStats] = useState<AnalyticsSummary | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [tierModal, setTierModal] = useState<{ mode: "create" | "edit"; tier?: SubscriptionTier } | null>(null);
  const [activeTicket, setActiveTicket] = useState<SupportTicket | null>(null);
  const [activeMessage, setActiveMessage] = useState<ContactMessage | null>(null);
  const [activePayment, setActivePayment] = useState<PaymentSubmission | null>(null);
  const [activeBuildingId, setActiveBuildingId] = useState<string | null>(null);

  async function refreshOwners() {
    const res = await rentMasterFetch("/api/super-admin/owners", { role: "admin" });
    setOwners(res.data || []);
  }
  async function refreshTiers() {
    const res = await rentMasterFetch("/api/super-admin/tiers", { role: "admin" });
    setTiers(res.data || []);
  }
  async function refreshBuildings() {
    const res = await rentMasterFetch("/api/super-admin/buildings", { role: "admin" });
    setBuildings(res.data || []);
  }

  // `first` blanks the screen with a spinner; a background revalidation must not.
  const loadAll = useCallback(async (first = false) => {
    {
      try {
        if (first) setLoading(true);
        const [o, t, s, r, c, p, b, cp] = await Promise.allSettled([
          rentMasterFetch("/api/super-admin/owners", { role: "admin" }),
          rentMasterFetch("/api/super-admin/tiers", { role: "admin" }),
          rentMasterFetch("/api/super-admin/support-tickets", { role: "admin" }),
          rentMasterFetch("/api/super-admin/password-resets", { role: "admin" }),
          rentMasterFetch("/api/super-admin/contact-messages", { role: "admin" }),
          rentMasterFetch("/api/super-admin/payments", { role: "admin" }),
          rentMasterFetch("/api/super-admin/buildings", { role: "admin" }),
          rentMasterFetch("/api/super-admin/coupons", { role: "admin" }),
        ]);
        if (o.status === "fulfilled") setOwners(o.value.data || []);
        if (t.status === "fulfilled") setTiers(t.value.data || []);
        if (s.status === "fulfilled") setTickets(s.value.data || []);
        if (r.status === "fulfilled") setResets(r.value.data || []);
        if (c.status === "fulfilled") setMessages(c.value.data || []);
        if (p.status === "fulfilled") setPayments(p.value.data || []);
        if (b.status === "fulfilled") setBuildings(b.value.data || []);
        if (cp.status === "fulfilled") setCoupons(cp.value.data || []);
        const err = [o, t, s].find((r) => r.status === "rejected");
        if (err && err.status === "rejected") setError((err.reason as Error).message);
      } finally {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => { void loadAll(true); }, [loadAll]);

  // The admin console is a queue: pending payments, new messages, open tickets. Loading once per
  // mount meant the badge counts were as old as the tab, which for a console someone leaves open
  // all day is the whole working session. 30s-throttled.
  useRevalidateOnFocus(() => { void loadAll(); });

  // The signed-in account, for the "Signed in as …" line on the overview. The stored session
  // carries a name but no email, so this is the only source for it.
  useEffect(() => {
    (async () => {
      try {
        const res = await rentMasterFetch<{ data: AccountProfile }>("/api/admin/owner/profile", { role: "admin" });
        setAccount(res.data);
      } catch { /* non-fatal — the overview falls back to its static header */ }
    })();
  }, []);

  // Platform totals + who is online, for the Overview tiles. Non-fatal: the tiles fall back
  // to owner-only figures, and this returns zeroes anyway until ADD_PRESENCE.sql has been run.
  useEffect(() => {
    (async () => {
      try {
        const res = await rentMasterFetch<{ data?: unknown } & AnalyticsSummary>(
          "/api/super-admin/analytics", { role: "admin" });
        setStats(res);
      } catch { /* non-fatal */ }
    })();
  }, []);

  const metrics = {
    total: owners.length,
    active: owners.filter((o) => !o.suspended).length,
    suspended: owners.filter((o) => o.suspended).length,
    subscribed: owners.filter((o) => o.subscription?.status === "active").length,
    openTickets: tickets.filter((t) => t.status !== "done").length,
    newMessages: messages.filter((m) => m.status === "new").length,
    pendingPayments: payments.filter((p) => p.status === "pending").length,
    // Renewal requests and payment claims waiting on us, plus any building already locked or
    // counting down — the badge is "needs a human", not just "unread".
    buildingsNeedingAttention: buildings.filter(
      (b) =>
        b.open_requests > 0 ||
        b.state?.status === "locked" ||
        b.state?.status === "grace" ||
        b.state?.unpaidWindow ||
        b.state?.warnExpiringSoon
    ).length,
    // Owners/admins with the app open right now. The Analytics tab reports platform-wide
    // online counts including tenants; this one is scoped to the accounts in this list.
    onlineOwners: owners.filter((o) => o.online).length,
  };

  const nav: NavItem[] = [
    { key: "overview", label: "Overview", icon: LayoutDashboard },
    { key: "analytics", label: "Analytics", icon: BarChart3 },
    { key: "owners", label: "Owners", icon: Users, badge: owners.length },
    { key: "subscriptions", label: "Plans", icon: CreditCard },
    { key: "payments", label: "Payments", icon: CircleDollarSign, badge: metrics.pendingPayments },
    { key: "coupons", label: "Coupons", icon: Ticket },
    { key: "buildings", label: "Buildings", icon: Building2, badge: metrics.buildingsNeedingAttention },
    { key: "payment-setup", label: "Payment setup", icon: Wallet },
    { key: "notices", label: "Circulate", icon: Megaphone },
    { key: "banners", label: "Banners", icon: ImageIcon },
    { key: "tickets", label: "Tickets", icon: LifeBuoy, badge: metrics.openTickets },
    { key: "messages", label: "Messages", icon: Mail, badge: metrics.newMessages },
    { key: "emails", label: "Emails", icon: Send },
    { key: "onboarding-deletes", label: "Onboarding deletions", icon: Trash2 },
    { key: "reset-log", label: "Reset log", icon: KeyRound },
    { key: "logs", label: "Logs", icon: ScrollText },
    { key: "settings", label: "Settings", icon: Settings },
  ];

  function applyMessageUpdate(updated: ContactMessage) {
    setMessages((xs) => xs.map((x) => (x.id === updated.id ? { ...x, ...updated, owner: x.owner } : x)));
  }

  // The PATCH response is the bare row (no owner join / tier_name) — keep the enrichment we have.
  function applyPaymentUpdate(updated: PaymentSubmission) {
    setPayments((xs) => xs.map((x) => (x.id === updated.id ? { ...x, ...updated, owner: x.owner, tier_name: x.tier_name } : x)));
  }

  // The PATCH response is the bare row (no owner join) — keep the enrichment we already have.
  function applyTicketUpdate(updated: SupportTicket) {
    setTickets((xs) => xs.map((x) => (x.id === updated.id ? { ...x, ...updated, owner: x.owner } : x)));
  }

  async function quickToggleSuspend(o: AdminOwner) {
    const action = o.suspended ? "reactivate" : "suspend";
    if (!o.suspended && !(await confirmDialog({
      title: "Suspend access?",
      message: `Suspend access for ${o.name || o.email}? They won't be able to sign in until reactivated.`,
      confirmLabel: "Suspend",
      danger: true,
    }))) return;
    // Mutate + refetch is two round-trips; without a pending state the row just sits there.
    await run(`owner-suspend:${o.id}`, async () => {
      try {
        await rentMasterFetch(`/api/super-admin/owners/${o.id}`, {
          method: "PATCH", role: "admin", body: JSON.stringify({ action }),
        });
        await refreshOwners();
        toast.success(action === "suspend" ? "Owner suspended." : "Owner reactivated.");
      } catch (e: any) { toast.error(e.message); }
    });
  }

  async function deleteOwner(o: AdminOwner) {
    // Deleting an owner cascades through every property, tenant and invoice they own, so say how
    // much is about to go. The list payload carries no counts — fetch the detail first. If that
    // lookup fails, fall back to a generic warning rather than blocking.
    //
    // The same call answers the harder question: is this a BUILDING ADMIN with flat owners under
    // it? Those are other people's accounts, and the server refuses (409 BUILDING_HAS_MEMBERS)
    // unless we say which of the two things to do with them. Asking here rather than reacting to
    // the 409 means the admin sees the count before they commit to anything.
    let scope = "";
    let members = 0;
    let buildingName = "";
    try {
      const res = await rentMasterFetch<{ data: AdminOwnerDetail }>(
        `/api/super-admin/owners/${o.id}`, { role: "admin" });
      const p = res.data?.propertyCount ?? 0;
      const t = res.data?.tenantCount ?? 0;
      if (p || t) {
        scope = ` This also permanently deletes ${p} propert${p === 1 ? "y" : "ies"} and ${t} tenant${t === 1 ? "" : "s"}, with all their invoices, documents and records.`;
      }
      if (res.data?.building?.role === "admin") {
        members = res.data.building.ownerCount || 0;
        buildingName = res.data.building.name || "";
      }
    } catch { /* non-fatal — the confirm still warns, just without numbers */ }

    // What survives, in both dialogs. This is a deliberate promise, not a caveat: payments made
    // to Bari360 are kept on purpose so the books still balance after an account is gone.
    const kept = " Payments made to Bari360 are kept for financial audit.";

    let membersMode: string | null = null;
    if (members > 0) {
      membersMode = await confirmChoice({
        title: "Delete this building account?",
        message: `"${buildingName}" has ${members} flat owner${members === 1 ? "" : "s"} attached. Deleting this account removes the building, its service charge invoices, its notices and its setup.${kept} What should happen to the flat owners?`,
        confirmLabel: "Delete",
        danger: true,
        // Safe option first — it is also the default, so an admin who clicks straight through
        // does not wipe other people's accounts by accident.
        choices: [
          {
            value: "detach",
            label: "Detach them, keep their logins",
            hint: "Each flat owner keeps their account, their properties and their tenants, and falls back to the Free plan.",
          },
          {
            value: "delete",
            label: "Delete their accounts too",
            hint: `Permanently deletes all ${members} flat owner account${members === 1 ? "" : "s"} and everything in them — properties, tenants, documents and rent records.`,
          },
        ],
      });
      if (!membersMode) return;
    } else if (!(await confirmDialog({
      title: "Delete owner account?",
      message: `Permanently delete ${o.name || o.email}?${scope}${kept} This cannot be undone.`,
      confirmLabel: "Delete",
      danger: true,
    }))) return;

    await run(`owner-delete:${o.id}`, async () => {
      try {
        const query = membersMode ? `?members=${membersMode}` : "";
        const res = await rentMasterFetch<{ message?: string }>(
          `/api/super-admin/owners/${o.id}${query}`, { method: "DELETE", role: "admin" });
        await refreshOwners();
        toast.success(res.message || "Owner account deleted.");
      } catch (e: any) { toast.error(e.message); }
    });
  }

  async function toggleTier(t: SubscriptionTier) {
    const activating = t.is_active === false;
    await run(`tier:${t.id}`, async () => {
      try {
        await rentMasterFetch(`/api/super-admin/tiers/${t.id}`, {
          method: "PATCH", role: "admin",
          body: JSON.stringify({ action: activating ? "activate" : "deactivate" }),
        });
        await refreshTiers();
        toast.success(activating ? "Plan activated." : "Plan deactivated.");
      } catch (e: any) { toast.error(e.message); }
    });
  }

  async function deleteTier(t: SubscriptionTier) {
    if (!(await confirmDialog({
      title: "Delete plan?",
      message: `Delete the "${t.name}" plan? Consider deactivating instead if it's in use.`,
      confirmLabel: "Delete",
      danger: true,
    }))) return;
    await run(`tier:${t.id}`, async () => {
      try {
        await rentMasterFetch(`/api/super-admin/tiers/${t.id}`, { method: "DELETE", role: "admin" });
        await refreshTiers();
        toast.success("Plan deleted.");
      } catch (e: any) { toast.error(e.message); }
    });
  }

  if (checkingSession || loading)
    return <FullScreenLoader label="Loading admin console…" sub="Fetching owners & subscription plans" />;

  return (
    <DashboardShell
      brand="admin"
      roleLabel="Super Admin"
      sessionName={session?.name}
      sessionId={session?.userId}
      nav={nav}
      active={tab}
      onNavigate={setTab}
      onLogout={logout}
    >
      {error && <div className="mb-6"><Alert>{error}</Alert></div>}

      {tab === "overview" && (
        <OverviewTab
          owners={owners}
          metrics={metrics}
          stats={stats}
          account={account}
          nav={nav}
          sessionName={session?.name}
          onNavigate={setTab}
          onAddOwner={() => setCreateOpen(true)}
        />
      )}

      {tab === "analytics" && <AnalyticsTab />}

      {tab === "owners" && (
        <OwnersTab
          owners={owners}
          onAdd={() => setCreateOpen(true)}
          onView={setDetailId}
          onToggleSuspend={quickToggleSuspend}
          onDelete={deleteOwner}
          isPending={isPending}
        />
      )}

      {tab === "subscriptions" && (
        <PlansTab
          tiers={tiers}
          onCreate={() => setTierModal({ mode: "create" })}
          onEdit={(t) => setTierModal({ mode: "edit", tier: t })}
          onToggle={toggleTier}
          onDelete={deleteTier}
          isPending={isPending}
        />
      )}

      {tab === "payments" && <PaymentsTab payments={payments} onOpen={setActivePayment} />}

      {tab === "coupons" && <CouponsTab coupons={coupons} owners={owners} onChanged={async () => {
        const res = await rentMasterFetch<{ data: CouponRow[] }>("/api/super-admin/coupons", { role: "admin" });
        setCoupons(res.data || []);
      }} />}

      {tab === "buildings" && <BuildingsTab buildings={buildings} onOpen={setActiveBuildingId} />}

      {tab === "payment-setup" && <PaymentSetupTab />}

      {tab === "notices" && <CirculateTab owners={owners} />}

      {tab === "banners" && <BannersTab />}

      {tab === "tickets" && <TicketsTab tickets={tickets} onOpen={setActiveTicket} />}

      {tab === "messages" && <MessagesTab messages={messages} onOpen={setActiveMessage} />}

      {tab === "emails" && <EmailsTab owners={owners} />}

      {tab === "onboarding-deletes" && <AdminOnboardingDeletes />}

      {tab === "reset-log" && <ResetLogTab resets={resets} />}

      {/* Fetches on open rather than with the dashboard's other lists: the log is the one table
          that grows without bound, so it must never be pulled just because someone signed in. */}
      {tab === "logs" && <LogsTab />}

      {tab === "settings" && <AdminSettingsTab />}

      <CreateOwnerModal open={createOpen} onClose={() => setCreateOpen(false)} onCreated={refreshOwners} />
      <OwnerDetailModal
        ownerId={detailId}
        tiers={tiers}
        onClose={() => setDetailId(null)}
        onChanged={refreshOwners}
      />
      <TierModal state={tierModal} onClose={() => setTierModal(null)} onSaved={refreshTiers} />
      <TicketStatusModal
        ticket={activeTicket}
        onClose={() => setActiveTicket(null)}
        onSaved={applyTicketUpdate}
      />
      <ContactMessageModal
        message={activeMessage}
        onClose={() => setActiveMessage(null)}
        onSaved={applyMessageUpdate}
      />
      <PaymentDecisionModal
        payment={activePayment}
        onClose={() => setActivePayment(null)}
        onSaved={applyPaymentUpdate}
      />
      <BuildingPlanModal
        buildingId={activeBuildingId}
        onClose={() => setActiveBuildingId(null)}
        onChanged={refreshBuildings}
      />
    </DashboardShell>
  );
}

/* ============================================================ ANALYTICS TAB */

const RANGE_PRESETS = [
  { key: "7", label: "7 days" },
  { key: "30", label: "30 days" },
  { key: "90", label: "90 days" },
] as const;

const isoDay = (d: Date) => d.toISOString().slice(0, 10);
const daysAgo = (n: number) => isoDay(new Date(Date.now() - n * 86400000));

// Percentage change vs the previous period of equal length. Null when there is no baseline —
// "+100%" against a zero previous period is noise, not information.
function pctChange(current: number, previous: number): number | null {
  if (!previous) return null;
  return Math.round(((current - previous) / previous) * 100);
}

function DeltaPill({ current, previous }: { current: number; previous: number }) {
  const pct = pctChange(current, previous);
  if (pct === null) {
    return <span className="inline-flex items-center gap-1 text-xs text-faint"><Minus className="h-3 w-3" />no prior data</span>;
  }
  const Icon = pct > 0 ? TrendingUp : pct < 0 ? TrendingDown : Minus;
  const tone = pct > 0 ? "text-success" : pct < 0 ? "text-danger" : "text-subtle";
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-semibold", tone)}>
      <Icon className="h-3 w-3" />{pct > 0 ? "+" : ""}{pct}% vs previous
    </span>
  );
}

/**
 * Daily signups, owners and tenants stacked per day.
 *
 * Hand-rolled SVG: there is no chart library in this project and one bar chart does not
 * justify adding ~50KB of dependency. Two series, so a legend is mandatory (identity is
 * never carried by colour alone), each bar carries a hover tooltip, and a table view sits
 * underneath for screen readers and for anyone who needs the actual numbers.
 */
function SignupChart({ ownerSeries, tenantSeries }: { ownerSeries: DayCount[]; tenantSeries: DayCount[] }) {
  const [hover, setHover] = useState<number | null>(null);

  const days = ownerSeries.map((d, i) => ({
    date: d.date,
    owners: d.count,
    tenants: tenantSeries[i]?.count ?? 0,
    total: d.count + (tenantSeries[i]?.count ?? 0),
  }));
  const peak = Math.max(1, ...days.map((d) => d.total));
  const empty = days.every((d) => d.total === 0);

  // Label every ~7th day so the axis never collides with itself on a 90-day range.
  const labelEvery = Math.max(1, Math.ceil(days.length / 8));

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-fg">New users per day</h3>
        {/* Legend — always present for 2+ series. */}
        <div className="flex items-center gap-4 text-xs font-semibold text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-chart-1" />Owners
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-chart-2" />Tenants
          </span>
        </div>
      </div>

      {empty ? (
        <p className="py-10 text-center text-sm text-subtle">No signups in this period.</p>
      ) : (
        <>
          <div className="relative mt-5 overflow-x-auto">
            <div className="flex h-48 min-w-full items-end gap-[2px]" style={{ minWidth: days.length * 10 }}>
              {days.map((d, i) => (
                <div
                  key={d.date}
                  className="group relative flex h-full flex-1 cursor-default flex-col justify-end"
                  style={{ minWidth: 6 }}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  tabIndex={0}
                >
                  {/* Tenants stack on top of owners; the 2px gap between the two fills is
                      what keeps the boundary readable without an outline. */}
                  {d.tenants > 0 && (
                    <div className="w-full rounded-t bg-chart-2"
                      style={{ height: `${(d.tenants / peak) * 100}%`, marginBottom: d.owners > 0 ? 2 : 0 }} />
                  )}
                  {d.owners > 0 && (
                    <div className={cn("w-full bg-chart-1", d.tenants > 0 ? "rounded-b" : "rounded-t")}
                      style={{ height: `${(d.owners / peak) * 100}%` }} />
                  )}
                  {/* Zero days still need a hit target, or the tooltip skips them. */}
                  {d.total === 0 && <div className="h-[2px] w-full rounded bg-line/[0.12]" />}

                  {hover === i && (
                    <div className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-heading px-2.5 py-1.5 text-xs text-bg shadow-lg">
                      <div className="font-bold">{formatDate(d.date)}</div>
                      <div>{d.owners} owner{d.owners === 1 ? "" : "s"}</div>
                      <div>{d.tenants} tenant{d.tenants === 1 ? "" : "s"}</div>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="mt-2 flex min-w-full gap-[2px]" style={{ minWidth: days.length * 10 }}>
              {days.map((d, i) => (
                <div key={d.date} className="flex-1 text-center text-[9px] text-faint" style={{ minWidth: 6 }}>
                  {i % labelEvery === 0 ? d.date.slice(5) : ""}
                </div>
              ))}
            </div>
          </div>

          {/* Table view: the numbers without relying on colour or hover. Only days with
              activity, so a 90-day range doesn't produce 90 empty rows. */}
          <details className="mt-4">
            <summary className="cursor-pointer text-xs font-semibold text-muted hover:text-fg">
              View as table
            </summary>
            <div className="mt-2 max-h-56 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[10px] uppercase tracking-wider text-muted">
                  <tr><th className="py-1">Date</th><th className="py-1">Owners</th><th className="py-1">Tenants</th></tr>
                </thead>
                <tbody className="divide-y divide-line/[0.04]">
                  {days.filter((d) => d.total > 0).map((d) => (
                    <tr key={d.date}>
                      <td className="py-1 text-fg">{formatDate(d.date)}</td>
                      <td className="py-1 text-fg">{d.owners}</td>
                      <td className="py-1 text-fg">{d.tenants}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </Card>
  );
}

/* ============================================================ OVERVIEW */
// The console landing screen is a HUB, matching the owner Overview (app/owner/page.tsx): an
// operator strip, the two numbers that decide whether today needs any action, and a launcher for
// every other tab.
//
// The old top row (Users online / Total platform users / Owner accounts) is gone — the metric pair
// and the platform line now carry all three, and saying a number twice is two places that can
// disagree. The four account-state tiles stay below the hub because nothing else on this screen
// carries them, and so does the recent-owners list.
//
// The big change is the DANGER card. pendingPayments, openTickets, newMessages and
// buildingsNeedingAttention were all computed for the nav badges and shown nowhere on the landing
// screen; an operator had to read the sidebar to discover there was a queue at all.

/** Remembers whether the Overview body is expanded. Per browser, per device. */
const OVERVIEW_OPEN_KEY = "bari360-admin-overview-open";

type TileTone = "neutral" | "primary" | "success" | "warning" | "danger";

function OverviewTab({
  owners, metrics, stats, account, nav, sessionName, onNavigate, onAddOwner,
}: {
  owners: AdminOwner[];
  metrics: {
    total: number; active: number; suspended: number; subscribed: number;
    openTickets: number; newMessages: number; pendingPayments: number;
    buildingsNeedingAttention: number; onlineOwners: number;
  };
  /** Platform-wide counts. Null while the request is in flight, or if it failed — every read of
   *  it here falls back to the owners-list figures rather than rendering a blank. */
  stats: AnalyticsSummary | null;
  account: AccountProfile | null;
  /** The shell's own nav array. The tile grid is built from it so the two can never disagree
   *  about what exists, what it is called, or what its badge says. */
  nav: NavItem[];
  sessionName?: string;
  onNavigate: (key: string) => void;
  onAddOwner: () => void;
}) {
  // Initialised to `true` and corrected on mount rather than read from storage during render:
  // reading localStorage while rendering desynchronises the server-rendered HTML from the
  // client's first paint.
  const [open, setOpen] = useState(true);
  useEffect(() => {
    try {
      if (localStorage.getItem(OVERVIEW_OPEN_KEY) === "0") setOpen(false);
    } catch { /* private mode / storage disabled — stay expanded */ }
  }, []);
  function toggleOpen() {
    setOpen((prev) => {
      const next = !prev;
      try { localStorage.setItem(OVERVIEW_OPEN_KEY, next ? "1" : "0"); } catch { /* ignore */ }
      return next;
    });
  }

  // Which number the Owners tile reports. A LENS on the same list, not a filter: nothing is
  // hidden anywhere else on the screen, and the tile still opens the full Owners tab.
  const [lens, setLens] = useState<"all" | "active">("all");

  const onlineNow = stats ? stats.onlineNow.total : metrics.onlineOwners;
  const allUsers = stats ? stats.totals.allUsers : metrics.total;
  const tenants = stats ? stats.totals.tenants : null;

  // "Needs attention" is one number an operator can act on, not a sum for its own sake: every
  // part of it is a queue with a human waiting at the other end.
  const needsAttention =
    metrics.pendingPayments + metrics.openTickets + metrics.newMessages + metrics.buildingsNeedingAttention;

  // How each tile presents itself, keyed by nav key. Everything else about a tile — its label,
  // icon and badge — comes straight off the nav item.
  const tileMeta: Record<string, { sub: ReactNode; tone: TileTone }> = {
    analytics: { tone: "primary", sub: "Growth & presence" },
    owners: {
      tone: "neutral",
      sub: lens === "active" ? `${metrics.active} active` : `${metrics.total} accounts`,
    },
    subscriptions: { tone: "warning", sub: "Tiers & add-ons" },
    payments: { tone: "danger", sub: `${metrics.pendingPayments} pending` },
    coupons: { tone: "neutral", sub: "Discount codes" },
    buildings: { tone: "warning", sub: `${metrics.buildingsNeedingAttention} need attention` },
    "payment-setup": { tone: "neutral", sub: "Gateway & bKash" },
    notices: { tone: "primary", sub: "Broadcast to owners" },
    banners: { tone: "primary", sub: "Login & app popups" },
    tickets: { tone: "warning", sub: `${metrics.openTickets} open` },
    messages: { tone: "primary", sub: `${metrics.newMessages} new` },
    "reset-log": { tone: "neutral", sub: "Password audit" },
    logs: { tone: "neutral", sub: "Errors & requests" },
    settings: { tone: "neutral", sub: "Brevo, legal & app" },
  };

  // Every tab except this one. Order, labels and badges all come from nav.
  const tiles = nav.filter((n) => n.key !== "overview");

  return (
    <div className="space-y-3">
      {/* ---- Who is signed in, how big the platform is, and the one creation action ---- */}
      <Card className="flex items-center gap-3 p-3.5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Badge tone="indigo">Super Admin</Badge>
            {sessionName && (
              <span className="truncate text-sm font-bold text-heading">{sessionName}</span>
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
            {/* The stored session carries no email — /api/admin/owner/profile is the only source,
                so this line stays name-only until that request lands. */}
            <span className="truncate">{account?.email || "Platform-wide owners and subscriptions."}</span>
            <span className="h-1 w-1 shrink-0 rounded-full bg-faint" aria-hidden />
            <span className="font-bold text-success">{onlineNow} online now</span>
          </div>
        </div>
        <Button icon={Plus} onClick={onAddOwner} className="shrink-0 rounded-full">Owner</Button>
      </Card>

      {/* ---- The section header, which is also its collapse control ---- */}
      <SectionBanner
        title="Overview"
        badgeLabel="Live"
        subtitle="Platform health, queues & accounts"
        icon={LayoutDashboard}
        open={open}
        onToggle={toggleOpen}
      />

      {open && (
        <div className="space-y-3 animate-fade-in">
          {/* ---- The two numbers that decide whether today needs action ---- */}
          <div className="grid grid-cols-2 gap-3">
            <MetricCard
              tone="success"
              label="Users online now"
              icon={Radio}
              value={onlineNow}
              sub={`${allUsers} total platform users`}
            />
            <MetricCard
              tone="danger"
              label="Needs attention"
              icon={LifeBuoy}
              value={needsAttention}
              sub={`${metrics.pendingPayments} payments · ${metrics.openTickets} tickets · ${metrics.newMessages} messages`}
            />
          </div>

          {/* ---- The platform, in one line, with the lens for the Owners tile ---- */}
          <Card className="flex items-center gap-2.5 p-3.5">
            <Users className="h-5 w-5 shrink-0 text-success" aria-hidden />
            <span className="min-w-0 flex-1 text-[13px] font-bold text-heading">
              {metrics.total} owners
              {tenants === null ? "" : ` · ${tenants} tenants`}
              {` · ${metrics.subscribed} on a plan`}
            </span>
            <div className="flex shrink-0 rounded-full border border-success/30 bg-success/10 p-0.5 text-[10px] font-bold">
              {(["all", "active"] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setLens(key)}
                  aria-pressed={lens === key}
                  className={cn(
                    "rounded-full px-2 py-1 transition",
                    lens === key ? "bg-success text-btn-ink" : "text-success",
                  )}
                >
                  {key === "all" ? "All" : "Active"}
                </button>
              ))}
            </div>
          </Card>

          {/* ---- The launcher ---- */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {tiles.map((item) => {
              const meta = tileMeta[item.key];
              return (
                <HubTile
                  key={item.key}
                  label={item.label}
                  sub={meta?.sub}
                  icon={item.icon}
                  tone={meta?.tone ?? "neutral"}
                  // The lens only ever changes what the Owners tile reports.
                  badge={item.key === "owners" && lens === "active" ? metrics.active : item.badge}
                  onClick={() => onNavigate(item.key)}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* ---- Kept below the hub: account state, which nothing else on this screen carries ---- */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Active" accent="emerald" icon={CheckCircle2} value={metrics.active} />
        <StatCard label="Suspended" accent="rose" icon={Ban} value={metrics.suspended} />
        <StatCard label="On a plan" accent="indigo" icon={CreditCard} value={metrics.subscribed} />
        <StatCard label="Tenants" accent="cyan" icon={Users} value={tenants ?? "—"} />
      </div>

      <Card className="p-6">
        <h3 className="mb-4 text-sm font-bold text-fg">Recently added owners</h3>
        <div className="space-y-3">
          {owners.slice(0, 5).map((o) => (
            <div key={o.id} className="flex items-center justify-between">
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-heading">{o.name || "—"}</div>
                <div className="truncate text-xs text-subtle">{o.email}</div>
              </div>
              <Badge tone={o.suspended ? "rose" : "emerald"}>{o.suspended ? "Suspended" : "Active"}</Badge>
            </div>
          ))}
          {owners.length === 0 && <p className="text-sm text-subtle">No owner accounts yet.</p>}
        </div>
      </Card>
    </div>
  );
}

function AnalyticsTab() {
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [preset, setPreset] = useState<string>("30");
  const [from, setFrom] = useState(daysAgo(29));
  const [to, setTo] = useState(isoDay(new Date()));

  // Presets drive the two date inputs rather than being a separate mode, so switching to a
  // preset and then nudging one date is continuous instead of resetting.
  function applyPreset(key: string) {
    setPreset(key);
    setFrom(daysAgo(Number(key) - 1));
    setTo(isoDay(new Date()));
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError("");
        const res = await rentMasterFetch<AnalyticsSummary>(
          `/api/super-admin/analytics?from=${from}&to=${to}`, { role: "admin" });
        if (!cancelled) setData(res);
      } catch (e: any) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [from, to]);

  const online = data?.onlineNow;
  const web = online?.byPlatform?.web ?? 0;
  const android = online?.byPlatform?.android ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Analytics" subtitle="Platform growth and activity. Compare any two dates." />

      {/* Filters, in one row above the charts. */}
      <Card className="p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex gap-1">
            {RANGE_PRESETS.map((p) => (
              <button key={p.key} onClick={() => applyPreset(p.key)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                  preset === p.key ? "bg-primary text-btn-ink" : "bg-overlay/[0.04] text-muted hover:text-fg"
                )}>
                {p.label}
              </button>
            ))}
          </div>
          <Field label="From">
            <TextInput type="date" value={from} max={to}
              onChange={(e) => { setFrom(e.target.value); setPreset("custom"); }} />
          </Field>
          <Field label="To">
            <TextInput type="date" value={to} min={from} max={isoDay(new Date())}
              onChange={(e) => { setTo(e.target.value); setPreset("custom"); }} />
          </Field>
        </div>
      </Card>

      {error && <Alert>{error}</Alert>}
      {loading && !data ? (
        <Card className="flex items-center justify-center p-12"><Spinner /></Card>
      ) : data ? (
        <>
          {/* Live figures — "now", not range-dependent. */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Online right now" accent="emerald" icon={Radio} value={online?.total ?? 0} />
            <StatCard label="Total users" accent="indigo" icon={Users} value={data.totals.allUsers} />
            <StatCard label="Owners" accent="amber" icon={Building2} value={data.totals.owners} />
            <StatCard label="Tenants" accent="cyan" icon={Users} value={data.totals.tenants} />
          </div>

          {/* Range-dependent figures, each against the preceding period of equal length. */}
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="p-5">
              <div className="text-xs font-bold uppercase tracking-wider text-muted">New users in range</div>
              <div className="mt-1 text-3xl font-black text-heading">{data.newUsers.total}</div>
              <div className="mt-1"><DeltaPill current={data.newUsers.total} previous={data.newUsers.previousTotal} /></div>
              <div className="mt-2 text-xs text-subtle">
                {data.newUsers.owners} owner{data.newUsers.owners === 1 ? "" : "s"} · {data.newUsers.tenants} tenant{data.newUsers.tenants === 1 ? "" : "s"}
              </div>
            </Card>
            <Card className="p-5">
              <div className="text-xs font-bold uppercase tracking-wider text-muted">Active users in range</div>
              <div className="mt-1 text-3xl font-black text-heading">{data.activeUsers.current}</div>
              <div className="mt-1"><DeltaPill current={data.activeUsers.current} previous={data.activeUsers.previous} /></div>
              <div className="mt-2 text-xs text-subtle">Distinct accounts that opened the app</div>
            </Card>
          </div>

          <SignupChart ownerSeries={data.newUsers.ownerSeries} tenantSeries={data.newUsers.tenantSeries} />

          {/* Who is online, split by platform. */}
          <Card className="p-5">
            <h3 className="text-sm font-bold text-fg">Online right now, by platform</h3>
            {(online?.total ?? 0) === 0 ? (
              <p className="mt-3 text-sm text-subtle">
                Nobody is online. If this never changes, check that <code className="text-xs">ADD_PRESENCE.sql</code> has been run.
              </p>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="flex items-center justify-between rounded-lg border border-line/[0.06] bg-overlay/[0.02] px-3 py-2">
                  <span className="flex items-center gap-2 text-sm text-fg"><Globe className="h-4 w-4 text-muted" />Web</span>
                  <span className="font-black text-heading">{web}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-line/[0.06] bg-overlay/[0.02] px-3 py-2">
                  <span className="flex items-center gap-2 text-sm text-fg"><Smartphone className="h-4 w-4 text-muted" />Android app</span>
                  <span className="font-black text-heading">{android}</span>
                </div>
              </div>
            )}
          </Card>
        </>
      ) : null}
    </div>
  );
}

/* ============================================================ PRESENCE */

// "3 min ago" / "2 days ago". Coarse on purpose — an exact clock time is noise when the
// question is only ever "recently, or a while back?". Falls back to the absolute date past
// a week, where a relative figure stops being meaningful.
function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "—";
  const ms = Date.now() - new Date(iso).getTime();
  if (ms < 0) return "just now";
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days <= 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return formatDate(iso);
}

/**
 * Online dot, or when the account was last seen.
 *
 * `lastSeenAt` comes from the heartbeat and is the real answer. `lastSignInAt` is Supabase's
 * own field and only moves at login, so it is used only as a fallback for accounts that have
 * not sent a heartbeat yet (including every account until ADD_PRESENCE.sql has been run).
 */
function PresenceCell({ online, lastSeenAt, lastSignInAt }: {
  online?: boolean; lastSeenAt?: string | null; lastSignInAt?: string | null;
}) {
  if (online) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
        </span>
        Online
      </span>
    );
  }
  if (lastSeenAt) return <span className="text-xs text-subtle">Last seen {timeAgo(lastSeenAt)}</span>;
  if (lastSignInAt) return <span className="text-xs text-subtle">Signed in {timeAgo(lastSignInAt)}</span>;
  return <span className="text-xs text-faint">Never seen</span>;
}

/* ============================================================ OWNERS TAB */
function OwnersTab({
  owners, onAdd, onView, onToggleSuspend, onDelete, isPending,
}: {
  owners: AdminOwner[];
  onAdd: () => void;
  onView: (id: string) => void;
  onToggleSuspend: (o: AdminOwner) => void;
  onDelete: (o: AdminOwner) => void;
  isPending: (key: string) => boolean;
}) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const filtered = q
    ? owners.filter((o) =>
        [o.name, o.email, o.phone, o.role].some((v) => String(v ?? "").toLowerCase().includes(q)))
    : owners;
  return (
    <div className="space-y-6">
      <PageHeader title="Owner accounts" subtitle="Create and manage owner logins, permissions and access."
        action={<Button icon={Plus} onClick={onAdd}>Add owner</Button>} />
      {owners.length === 0 ? (
        <EmptyState icon={Users} title="No owners yet" hint="Create the first owner account to get started."
          action={<Button icon={Plus} onClick={onAdd}>Add owner</Button>} />
      ) : (
        <>
        <SearchInput value={query} onChange={setQuery} placeholder="Search by name, email, phone or role…" />
        {filtered.length === 0 ? (
          <EmptyState icon={Users} title="No matches" hint={`No owners match "${query}".`} />
        ) : (
        <AdminDataTable
          rows={filtered}
          rowKey={(o) => o.id}
          minWidth="min-w-[720px]"
          columns={[
            { key: "owner", label: "Owner", slot: "title",
              cell: (o) => (
                <>
                  <span className="block font-semibold text-heading">{o.name || "—"}</span>
                  <span className="flex items-center gap-1 text-xs font-normal text-subtle">
                    <Mail className="h-3 w-3" /> {o.email}
                  </span>
                </>
              ) },
            { key: "role", label: "Role", slot: "badge",
              cell: (o) => <Badge tone={o.role === "admin" ? "amber" : "slate"}>{o.role}</Badge> },
            { key: "presence", label: "Presence", slot: "meta",
              cell: (o) => <PresenceCell online={o.online} lastSeenAt={o.last_seen_at} lastSignInAt={o.last_sign_in_at} /> },
            { key: "status", label: "Status", slot: "badge",
              cell: (o) => (
                <span className="flex flex-wrap gap-1">
                  <Badge tone={o.suspended ? "rose" : "emerald"}>{o.suspended ? "Suspended" : "Active"}</Badge>
                  {!o.last_sign_in_at && <Badge tone="amber">Never signed in</Badge>}
                  {o.permissions_revoked && <Badge tone="amber">No perms</Badge>}
                </span>
              ) },
            { key: "plan", label: "Plan", className: "text-fg",
              cell: (o) =>
                o.subscription?.status === "active" ? (
                  <Badge tone="indigo">{o.subscription.tier_id}</Badge>
                ) : <span className="text-xs text-subtle">—</span> },
          ]}
          actions={{
            label: "Actions",
            items: (o) => [
              { label: "View / manage", icon: Eye, tone: "primary", onClick: () => onView(o.id) },
              // Distinct pending keys per action — both used to be `owner:${id}`, so starting
              // either one showed a spinner on both buttons.
              { label: o.suspended ? "Reactivate" : "Suspend",
                icon: o.suspended ? RotateCcw : Ban,
                tone: o.suspended ? "success" : "warning",
                loading: isPending(`owner-suspend:${o.id}`),
                onClick: () => onToggleSuspend(o) },
              { label: "Delete", icon: Trash2, tone: "danger",
                loading: isPending(`owner-delete:${o.id}`),
                onClick: () => onDelete(o) },
            ],
          }}
        />
        )}
        </>
      )}
    </div>
  );
}

function IconBtn({
  title, tone, icon: Icon, onClick, loading,
}: {
  title: string; tone: "indigo" | "amber" | "emerald" | "rose"; icon: typeof Eye; onClick: () => void;
  loading?: boolean;
}) {
  const tones = {
    indigo: "text-primary hover:bg-primary/10",
    amber: "text-warning hover:bg-warning/10",
    emerald: "text-success hover:bg-success/10",
    rose: "text-danger hover:bg-danger/10",
  };
  return (
    <button
      title={title}
      onClick={onClick}
      disabled={loading}
      className={`rounded-lg p-1.5 transition disabled:pointer-events-none disabled:opacity-50 ${tones[tone]}`}
    >
      {loading ? <Spinner className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
    </button>
  );
}

/* ============================================================ SUPPORT TICKETS TAB */
const TICKET_FILTERS: { key: TicketStatus | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "submitted", label: "Submitted" },
  { key: "assigned", label: "Assigned" },
  { key: "in_progress", label: "In progress" },
  { key: "done", label: "Done" },
];

function ticketAge(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "Today";
  return days === 1 ? "1 day" : `${days} days`;
}

function TicketsTab({
  tickets, onOpen,
}: {
  tickets: SupportTicket[]; onOpen: (t: SupportTicket) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<TicketStatus | "all">("all");

  const q = query.trim().toLowerCase();
  const filtered = tickets
    .filter((t) => filter === "all" || t.status === filter)
    .filter((t) =>
      !q ||
      [t.subject, t.description, t.owner?.name, t.owner?.email, `#${t.ticket_no}`]
        .some((v) => String(v ?? "").toLowerCase().includes(q)));

  return (
    <div className="space-y-6">
      <PageHeader title="Support tickets" subtitle="Issues and queries raised by property owners." />

      {tickets.length === 0 ? (
        <EmptyState icon={LifeBuoy} title="No tickets" hint="When an owner raises a ticket, it lands here." />
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex-1"><SearchInput value={query} onChange={setQuery} placeholder="Search by subject, owner or #number…" /></div>
            <div className="flex flex-wrap gap-1.5">
              {TICKET_FILTERS.map((f) => {
                const count = f.key === "all" ? tickets.length : tickets.filter((t) => t.status === f.key).length;
                const isActive = filter === f.key;
                return (
                  <button
                    key={f.key}
                    onClick={() => setFilter(f.key)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      isActive
                        ? "bg-warning/15 text-warning"
                        : "text-subtle hover:bg-overlay/[0.05] hover:text-fg"
                    }`}
                  >
                    {f.label} <span className="opacity-60">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState icon={LifeBuoy} title="No matches" hint="No tickets match the current search or filter." />
          ) : (
            <AdminDataTable
              rows={filtered}
              rowKey={(t) => t.id}
              minWidth="min-w-[860px]"
              columns={[
                { key: "no", label: "#", className: "font-mono text-xs text-subtle", desktopOnly: true,
                  cell: (t) => `#${t.ticket_no}` },
                { key: "subject", label: "Subject", slot: "title",
                  cell: (t) => <span className="block max-w-[260px] truncate font-medium text-fg md:max-w-none">{t.subject}</span> },
                { key: "owner", label: "Owner", slot: "meta",
                  cell: (t) => (
                    <>
                      <span className="block font-semibold text-heading">{t.owner?.name || "—"}</span>
                      <span className="flex items-center gap-1 text-xs font-normal text-subtle">
                        <Mail className="h-3 w-3" /> {t.owner?.email || "unknown"}
                      </span>
                    </>
                  ) },
                { key: "category", label: "Category",
                  cell: (t) => <Badge tone="slate">{ticketCategoryLabel[t.category]}</Badge> },
                { key: "priority", label: "Priority", slot: "badge",
                  cell: (t) => <Badge tone={ticketPriorityTone[t.priority]}>{t.priority}</Badge> },
                { key: "status", label: "Status", slot: "badge",
                  cell: (t) => <Badge tone={ticketStatusTone[t.status]}>{ticketStatusLabel[t.status]}</Badge> },
                { key: "age", label: "Age", className: "text-xs text-subtle",
                  cell: (t) => ticketAge(t.created_at) },
              ]}
              actions={{
                label: "Actions",
                items: (t) => [
                  { label: "Open / update", icon: Eye, tone: "primary", onClick: () => onOpen(t) },
                ],
              }}
            />
          )}
        </>
      )}
    </div>
  );
}

function TicketStatusModal({
  ticket, onClose, onSaved,
}: {
  ticket: SupportTicket | null;
  onClose: () => void;
  onSaved: (t: SupportTicket) => void;
}) {
  const [status, setStatus] = useState<TicketStatus>("submitted");
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (ticket) {
      setStatus(ticket.status);
      setRemarks(ticket.admin_remarks || "");
    }
  }, [ticket]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ticket) return;
    try {
      setSaving(true);
      const res = await rentMasterFetch(`/api/super-admin/support-tickets/${ticket.id}`, {
        method: "PATCH", role: "admin",
        body: JSON.stringify({ status, adminRemarks: remarks }),
      });
      if (res.success) {
        onSaved(res.data);
        onClose();
        toast.success(`Ticket #${ticket.ticket_no} updated.`);
      }
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  return (
    <Modal
      open={!!ticket}
      onClose={onClose}
      size="lg"
      title={ticket ? `Ticket #${ticket.ticket_no}` : "Ticket"}
      subtitle={ticket?.subject}
    >
      {ticket && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={ticketPriorityTone[ticket.priority]}>{ticket.priority}</Badge>
            <Badge tone="slate">{ticketCategoryLabel[ticket.category]}</Badge>
            <Badge tone={ticketStatusTone[ticket.status]}>{ticketStatusLabel[ticket.status]}</Badge>
            <span className="ml-auto text-xs text-subtle">Raised {formatDate(ticket.created_at)}</span>
          </div>

          <div className="rounded-xl border border-line/[0.06] bg-overlay/[0.02] p-4">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-subtle">
              From {ticket.owner?.name || "owner"}{ticket.owner?.email ? ` · ${ticket.owner.email}` : ""}
            </div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-fg">{ticket.description}</p>
          </div>

          <AttachmentStrip raw={ticket.attachment_file_url} />

          <form onSubmit={submit} className="space-y-4 border-t border-line/[0.06] pt-5">
            <Field label="Status" required>
              <Select value={status} onChange={(e) => setStatus(e.target.value as TicketStatus)}>
                <option value="submitted">Submitted</option>
                <option value="assigned">Assigned</option>
                <option value="in_progress">In progress</option>
                <option value="done">Done</option>
              </Select>
            </Field>
            <Field label="Resolution note" hint="Shared with the owner on their ticket.">
              <TextArea rows={4} value={remarks} onChange={(e) => setRemarks(e.target.value)}
                placeholder="What was done, or what you need from them…" />
            </Field>
            <Button type="submit" loading={saving} className="w-full">Save update</Button>
          </form>
        </div>
      )}
    </Modal>
  );
}

/* ============================================================ CONTACT MESSAGES TAB */
const CONTACT_STATUS_TONE: Record<ContactStatus, "slate" | "indigo" | "emerald" | "amber"> = {
  new: "indigo", in_progress: "amber", resolved: "emerald", archived: "slate",
};
const CONTACT_STATUS_LABEL: Record<ContactStatus, string> = {
  new: "New", in_progress: "In progress", resolved: "Resolved", archived: "Archived",
};
const CONTACT_FILTERS: { key: ContactStatus | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "new", label: "New" },
  { key: "in_progress", label: "In progress" },
  { key: "resolved", label: "Resolved" },
  { key: "archived", label: "Archived" },
];

function MessagesTab({
  messages, onOpen,
}: {
  messages: ContactMessage[]; onOpen: (m: ContactMessage) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ContactStatus | "all">("all");

  const q = query.trim().toLowerCase();
  const filtered = messages
    .filter((m) => filter === "all" || m.status === filter)
    .filter((m) =>
      !q ||
      [m.name, m.email, m.phone, m.message, m.owner?.name, m.owner?.email, `#${m.message_no}`]
        .some((v) => String(v ?? "").toLowerCase().includes(q)));

  return (
    <div className="space-y-6">
      <PageHeader title="Contact messages" subtitle="Enquiries owners sent from the Contact us button." />

      {messages.length === 0 ? (
        <EmptyState icon={Mail} title="No messages" hint="When an owner sends an enquiry, it lands here." />
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex-1"><SearchInput value={query} onChange={setQuery} placeholder="Search by name, email or message…" /></div>
            <div className="flex flex-wrap gap-1.5">
              {CONTACT_FILTERS.map((f) => {
                const count = f.key === "all" ? messages.length : messages.filter((m) => m.status === f.key).length;
                const isActive = filter === f.key;
                return (
                  <button
                    key={f.key}
                    onClick={() => setFilter(f.key)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      isActive ? "bg-warning/15 text-warning" : "text-subtle hover:bg-overlay/[0.05] hover:text-fg"
                    }`}
                  >
                    {f.label} <span className="opacity-60">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState icon={Mail} title="No matches" hint="No messages match the current search or filter." />
          ) : (
            <AdminDataTable
              rows={filtered}
              rowKey={(m) => m.id}
              minWidth="min-w-[820px]"
              columns={[
                { key: "no", label: "#", className: "font-mono text-xs text-subtle", desktopOnly: true,
                  cell: (m) => `#${m.message_no}` },
                { key: "from", label: "From", slot: "title",
                  cell: (m) => (
                    <>
                      <span className="block font-semibold text-heading">{m.name || m.owner?.name || "—"}</span>
                      <span className="flex items-center gap-1 text-xs font-normal text-subtle">
                        <Mail className="h-3 w-3" /> {m.email || m.owner?.email || "unknown"}
                      </span>
                    </>
                  ) },
                { key: "message", label: "Message",
                  cell: (m) => <span className="block max-w-[280px] truncate text-fg md:max-w-none">{m.message}</span> },
                { key: "status", label: "Status", slot: "badge",
                  cell: (m) => <Badge tone={CONTACT_STATUS_TONE[m.status]}>{CONTACT_STATUS_LABEL[m.status]}</Badge> },
                { key: "received", label: "Received", slot: "meta", className: "text-xs text-subtle",
                  cell: (m) => formatDate(m.created_at) },
              ]}
              actions={{
                label: "Actions",
                items: (m) => [
                  { label: "Open / update", icon: Eye, tone: "primary", onClick: () => onOpen(m) },
                ],
              }}
            />
          )}
        </>
      )}
    </div>
  );
}

function ContactMessageModal({
  message, onClose, onSaved,
}: {
  message: ContactMessage | null; onClose: () => void; onSaved: (m: ContactMessage) => void;
}) {
  const [status, setStatus] = useState<ContactStatus>("new");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (message) { setStatus(message.status); setNotes(message.admin_notes || ""); }
  }, [message]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!message) return;
    try {
      setSaving(true);
      const res = await rentMasterFetch(`/api/super-admin/contact-messages/${message.id}`, {
        method: "PATCH", role: "admin",
        body: JSON.stringify({ status, adminNotes: notes }),
      });
      if (res.success) { onSaved(res.data); onClose(); toast.success(`Message #${message.message_no} updated.`); }
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  return (
    <Modal open={!!message} onClose={onClose} size="lg"
      title={message ? `Message #${message.message_no}` : "Message"}
      subtitle={message ? (message.name || message.owner?.name || undefined) : undefined}>
      {message && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={CONTACT_STATUS_TONE[message.status]}>{CONTACT_STATUS_LABEL[message.status]}</Badge>
            <span className="ml-auto text-xs text-subtle">Received {formatDate(message.created_at)}</span>
          </div>

          <div className="grid gap-2 rounded-xl border border-line/[0.06] bg-overlay/[0.02] p-4 text-sm sm:grid-cols-3">
            <div><div className="text-[11px] uppercase tracking-wider text-subtle">Name</div><div className="text-fg">{message.name || "—"}</div></div>
            <div><div className="text-[11px] uppercase tracking-wider text-subtle">Email</div><div className="text-fg">{message.email || message.owner?.email || "—"}</div></div>
            <div><div className="text-[11px] uppercase tracking-wider text-subtle">Phone</div><div className="text-fg">{message.phone || "—"}</div></div>
          </div>

          <div className="rounded-xl border border-line/[0.06] bg-overlay/[0.02] p-4">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-subtle">Message</div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-fg">{message.message}</p>
          </div>

          <form onSubmit={submit} className="space-y-4 border-t border-line/[0.06] pt-5">
            <Field label="Status" required>
              <Select value={status} onChange={(e) => setStatus(e.target.value as ContactStatus)}>
                <option value="new">New</option>
                <option value="in_progress">In progress</option>
                <option value="resolved">Resolved</option>
                <option value="archived">Archived</option>
              </Select>
            </Field>
            <Field label="Internal note" hint="Not shown to the owner.">
              <TextArea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)}
                placeholder="Follow-up details, who's handling it…" />
            </Field>
            <Button type="submit" loading={saving} className="w-full">Save update</Button>
          </form>
        </div>
      )}
    </Modal>
  );
}

/* ============================================================ PAYMENTS TAB */
const PAYMENT_FILTERS: { key: PaymentSubmissionStatus | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "refunded", label: "Refunded" },
  { key: "cancelled", label: "Cancelled" },
];
// 'refunded' is slate, not rose: rejected is a problem to look at, refunded is a closed matter.
// Colouring them the same would put a permanent red badge on every settled refund.
// 'cancelled' is slate for a stronger version of the same reason — the owner backed out or their
// tab died, no money moved, and there is nothing here for anyone to do.
const PAYMENT_STATUS_TONE: Record<PaymentSubmissionStatus, "amber" | "emerald" | "rose" | "slate"> = {
  pending: "amber", approved: "emerald", rejected: "rose", refunded: "slate", cancelled: "slate",
};
const PAYMENT_STATUS_LABEL: Record<PaymentSubmissionStatus, string> = {
  pending: "Pending", approved: "Approved", rejected: "Rejected", refunded: "Refunded",
  cancelled: "Cancelled",
};

/* ============================================================ COUPONS TAB */
function CouponsTab({
  coupons, owners, onChanged,
}: {
  coupons: CouponRow[]; owners: AdminOwner[]; onChanged: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<{ mode: "create" | "edit"; coupon?: CouponRow } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function toggle(c: CouponRow) {
    try {
      setBusyId(c.id);
      await rentMasterFetch(`/api/super-admin/coupons/${c.id}`, {
        method: "PATCH", role: "admin", body: JSON.stringify({ active: !c.active }),
      });
      await onChanged();
    } catch (e: any) { toast.error(e.message); }
    finally { setBusyId(null); }
  }

  async function remove(c: CouponRow) {
    if (!(await confirmDialog({
      title: `Delete ${c.code}?`,
      message: "Unused coupons can be deleted. Ones already redeemed should be switched off instead.",
      confirmLabel: "Delete", danger: true,
    }))) return;
    try {
      setBusyId(c.id);
      await rentMasterFetch(`/api/super-admin/coupons/${c.id}`, { method: "DELETE", role: "admin" });
      toast.success("Coupon deleted.");
      await onChanged();
    } catch (e: any) { toast.error(e.message); }
    finally { setBusyId(null); }
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Coupons" subtitle="Discount codes owners can apply when buying a subscription." />
      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-subtle">
            Percent or fixed ৳ discounts, usable many times or once per owner. Applied on top of any plan discount.
          </p>
          <Button icon={Plus} onClick={() => setEditing({ mode: "create" })}>Add coupon</Button>
        </div>
        <div className="overflow-x-auto rounded-xl border border-line/[0.08]">
          <table className="w-full min-w-[720px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-line/[0.08] bg-overlay/[0.03] text-[11px] font-bold uppercase tracking-wide text-subtle">
                <th className="px-3 py-2.5">Code</th>
                <th className="px-3 py-2.5">Discount</th>
                <th className="px-3 py-2.5">Usage</th>
                <th className="px-3 py-2.5">Audience</th>
                <th className="px-3 py-2.5">Redemptions</th>
                <th className="px-3 py-2.5">Expires</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {coupons.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-sm text-subtle">
                  No coupons yet. Add one to start offering discounts.
                </td></tr>
              )}
              {coupons.map((c) => (
                <tr key={c.id} className="border-b border-line/[0.06] last:border-0 hover:bg-overlay/[0.02]">
                  <td className="px-3 py-2.5 font-mono font-bold text-heading">{c.code}</td>
                  <td className="px-3 py-2.5 font-semibold text-fg">
                    {c.discount_type === "percent" ? `${c.discount_value}% off` : `${formatCurrency(c.discount_value)} off`}
                  </td>
                  <td className="px-3 py-2.5 text-muted">
                    {c.usage_mode === "single_per_user" ? "Once per owner" : "Multi-use"}
                  </td>
                  <td className="px-3 py-2.5 text-muted">
                    {c.visibility === "specific_user"
                      ? (owners.find((o) => o.id === c.target_owner_id)?.email
                        || owners.find((o) => o.id === c.target_owner_id)?.name
                        || "Specific owner")
                      : c.visibility === "hidden" ? "Code only (hidden)" : "Everyone"}
                  </td>
                  <td className="px-3 py-2.5 text-muted">{c.uses}</td>
                  <td className="px-3 py-2.5 text-muted">{c.expires_at ? formatDate(c.expires_at) : "Never"}</td>
                  <td className="px-3 py-2.5">
                    <label className="flex cursor-pointer items-center gap-1.5 font-semibold text-fg">
                      <input type="checkbox" checked={c.active} disabled={busyId === c.id}
                        onChange={() => void toggle(c)} className="h-4 w-4 accent-primary" />
                      {c.active ? "Active" : "Off"}
                    </label>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center justify-end gap-1">
                      <button type="button" onClick={() => setEditing({ mode: "edit", coupon: c })}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 font-semibold text-primary transition hover:bg-primary/10">
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button type="button" onClick={() => void remove(c)} aria-label="Delete"
                        className="rounded-lg p-1.5 text-muted transition hover:bg-danger/10 hover:text-danger">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <CouponModal state={editing} owners={owners} onClose={() => setEditing(null)} onSaved={onChanged} />
    </div>
  );
}

function CouponModal({
  state, owners, onClose, onSaved,
}: {
  state: { mode: "create" | "edit"; coupon?: CouponRow } | null;
  owners: AdminOwner[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "amount">("percent");
  const [discountValue, setDiscountValue] = useState("");
  const [usageMode, setUsageMode] = useState<"multi" | "single_per_user">("multi");
  const [visibility, setVisibility] = useState<"public" | "specific_user" | "hidden">("public");
  const [targetOwnerId, setTargetOwnerId] = useState("");
  const [ownerSearch, setOwnerSearch] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!state) return;
    const c = state.coupon;
    setCode(c?.code || "");
    setDiscountType(c?.discount_type || "percent");
    setDiscountValue(c ? String(c.discount_value) : "");
    setUsageMode(c?.usage_mode || "multi");
    setVisibility(c?.visibility || "public");
    setTargetOwnerId(c?.target_owner_id || "");
    setOwnerSearch("");
    setExpiresAt(c?.expires_at ? c.expires_at.slice(0, 10) : "");
    setActive(c ? c.active : true);
  }, [state]);

  const filteredOwners = owners.filter((o) => {
    const q = ownerSearch.trim().toLowerCase();
    return !q || (o.name || "").toLowerCase().includes(q) || (o.email || "").toLowerCase().includes(q);
  });

  async function save() {
    if (!state) return;
    try {
      setSaving(true);
      const body = {
        code: code.trim().toUpperCase(),
        discount_type: discountType,
        discount_value: Number(discountValue),
        usage_mode: usageMode,
        visibility,
        target_owner_id: visibility === "specific_user" ? targetOwnerId : null,
        expires_at: expiresAt || null,
        active,
      };
      await rentMasterFetch(state.mode === "create" ? "/api/super-admin/coupons" : `/api/super-admin/coupons/${state.coupon!.id}`, {
        method: state.mode === "create" ? "POST" : "PATCH", role: "admin", body: JSON.stringify(body),
      });
      toast.success(state.mode === "create" ? "Coupon created." : "Coupon updated.");
      await onSaved();
      onClose();
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  return (
    <Modal open={!!state} onClose={onClose} title={state?.mode === "create" ? "Add coupon" : "Edit coupon"}>
      <div className="space-y-4">
        <Field label="Code" hint="Letters, numbers, dashes — shown to the owner as typed.">
          <TextInput value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="e.g. EID20" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Discount type">
            <Select value={discountType} onChange={(e) => setDiscountType(e.target.value as "percent" | "amount")}>
              <option value="percent">Percentage (%)</option>
              <option value="amount">Fixed amount (৳)</option>
            </Select>
          </Field>
          <Field label={discountType === "percent" ? "Percent off (1–100)" : "Amount off (৳)"}>
            <TextInput type="number" min={discountType === "percent" ? "1" : "1"}
              max={discountType === "percent" ? "100" : undefined}
              value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} />
          </Field>
        </div>
        <Field label="How many times can it be used?">
          <Select value={usageMode} onChange={(e) => setUsageMode(e.target.value as "multi" | "single_per_user")}>
            <option value="multi">Multiple times (anyone)</option>
            <option value="single_per_user">Once per owner</option>
          </Select>
        </Field>
        <Field label="Who can see / use this coupon?"
          hint="Hidden codes never appear in the owner's list — they work only when the exact code is typed (e.g. for your team).">
          <Select value={visibility} onChange={(e) => setVisibility(e.target.value as "public" | "specific_user" | "hidden")}>
            <option value="public">Public — shown to everyone</option>
            <option value="specific_user">Specific owner — one account only</option>
            <option value="hidden">Hidden — code only, not listed</option>
          </Select>
        </Field>
        {visibility === "specific_user" && (
          <Field label="Choose the owner">
            <TextInput value={ownerSearch} onChange={(e) => setOwnerSearch(e.target.value)}
              placeholder="Search by name or email…" />
            <div className="mt-2">
              <Select value={targetOwnerId} onChange={(e) => setTargetOwnerId(e.target.value)}>
                <option value="">Choose an owner…</option>
                {filteredOwners.map((o) => (
                  <option key={o.id} value={o.id}>{o.name || o.email || o.id} {o.email ? `(${o.email})` : ""}</option>
                ))}
              </Select>
            </div>
          </Field>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Expiry date" hint="Leave blank for no expiry.">
            <TextInput type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
          </Field>
          <label className="flex cursor-pointer items-center gap-2 self-end pb-2 text-sm font-semibold text-fg">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)}
              className="h-4 w-4 accent-primary" />
            Active (owners can use it)
          </label>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={saving}
            disabled={!code.trim() || !Number(discountValue) || (visibility === "specific_user" && !targetOwnerId)}
            onClick={save}>Save coupon</Button>
        </div>
      </div>
    </Modal>
  );
}

function PaymentsTab({
  payments, onOpen,
}: {
  payments: PaymentSubmission[]; onOpen: (p: PaymentSubmission) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<PaymentSubmissionStatus | "all">("pending");

  const q = query.trim().toLowerCase();
  const filtered = payments
    .filter((p) => filter === "all" || p.status === filter)
    .filter((p) =>
      !q ||
      [p.owner?.name, p.owner?.email, p.txn_id, p.sender_msisdn, p.tier_name, `#${p.payment_no}`]
        .some((v) => String(v ?? "").toLowerCase().includes(q)));

  return (
    <div className="space-y-6">
      <PageHeader title="Payments" subtitle="bKash payments owners submitted for plan activation. Approve to activate their plan." />

      {payments.length === 0 ? (
        <EmptyState icon={CircleDollarSign} title="No payments" hint="When an owner submits a payment, it lands here." />
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex-1"><SearchInput value={query} onChange={setQuery} placeholder="Search by owner, txn id or number…" /></div>
            <div className="flex flex-wrap gap-1.5">
              {PAYMENT_FILTERS.map((f) => {
                const count = f.key === "all" ? payments.length : payments.filter((p) => p.status === f.key).length;
                const isActive = filter === f.key;
                return (
                  <button
                    key={f.key}
                    onClick={() => setFilter(f.key)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      isActive ? "bg-warning/15 text-warning" : "text-subtle hover:bg-overlay/[0.05] hover:text-fg"
                    }`}
                  >
                    {f.label} <span className="opacity-60">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState icon={CircleDollarSign} title="No matches" hint="No payments match the current search or filter." />
          ) : (
            <AdminDataTable
              rows={filtered}
              rowKey={(p) => p.id}
              minWidth="min-w-[900px]"
              columns={[
                { key: "no", label: "#", className: "font-mono text-xs text-subtle", desktopOnly: true,
                  cell: (p) => `#${p.payment_no}` },
                // The payment outlives the account — it is kept for audit — so a row with no live
                // owner is expected, not a data fault.
                { key: "owner", label: "Owner", slot: "title",
                  cell: (p) => (
                    <>
                      <span className="block font-semibold text-heading">
                        {p.owner?.name || (p.owner?.deleted ? "Account deleted" : "—")}
                      </span>
                      <span className="flex items-center gap-1 text-xs font-normal text-subtle">
                        <Mail className="h-3 w-3" /> {p.owner?.email || p.owner_email || "unknown"}
                      </span>
                    </>
                  ) },
                { key: "amount", label: "Amount", slot: "meta", className: "font-semibold text-heading",
                  cell: (p) => <span className="font-semibold text-heading">{formatCurrency(Number(p.amount || 0))}</span> },
                { key: "plan", label: "Plan", slot: "meta",
                  cell: (p) => <span className="block max-w-[180px] truncate font-medium text-fg md:max-w-none">{p.tier_name || p.tier_id}</span> },
                { key: "sender", label: "Sender / Txn",
                  cell: (p) => (
                    <>
                      <span className="block text-fg">{p.sender_msisdn || "—"}</span>
                      <span className="block font-mono text-xs text-subtle">{p.txn_id || "—"}</span>
                    </>
                  ) },
                { key: "status", label: "Status", slot: "badge",
                  cell: (p) => <Badge tone={PAYMENT_STATUS_TONE[p.status]}>{PAYMENT_STATUS_LABEL[p.status]}</Badge> },
                { key: "submitted", label: "Submitted", className: "text-xs text-subtle",
                  cell: (p) => formatDate(p.created_at) },
              ]}
              actions={{
                label: "Actions",
                items: (p) => [
                  { label: "Review", icon: Eye, tone: "primary", onClick: () => onOpen(p) },
                ],
              }}
            />
          )}
        </>
      )}
    </div>
  );
}

function PaymentDecisionModal({
  payment, onClose, onSaved,
}: {
  payment: PaymentSubmission | null; onClose: () => void; onSaved: (p: PaymentSubmission) => void;
}) {
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState<null | "approved" | "rejected">(null);
  const [refunding, setRefunding] = useState(false);
  const [refundReason, setRefundReason] = useState("");
  const [refundOpen, setRefundOpen] = useState(false);

  useEffect(() => {
    if (payment) setNotes(payment.admin_notes || "");
    setRefundOpen(false);
    setRefundReason("");
  }, [payment]);

  async function decide(status: "approved" | "rejected") {
    if (!payment) return;
    if (status === "rejected" && !notes.trim()) { toast.error("Add a remark so the owner knows why."); return; }
    try {
      setSaving(status);
      const res = await rentMasterFetch(`/api/super-admin/payments/${payment.id}`, {
        method: "PATCH", role: "admin",
        body: JSON.stringify({ status, adminNotes: notes }),
      });
      if (res.success) {
        onSaved(res.data);
        onClose();
        toast.success(status === "approved" ? `Payment #${payment.payment_no} approved — plan activated.` : `Payment #${payment.payment_no} rejected.`);
      }
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(null); }
  }

  // Sends the money back through UddoktaPay. Deliberately does NOT touch the owner's plan: a
  // refund and a downgrade are different decisions, and doing both here would let one mis-click
  // lock someone out of an account they are still using. Change the plan from Owners if needed.
  async function refund() {
    if (!payment) return;
    if (!refundReason.trim()) { toast.error("Give a reason — it goes to the gateway and stays on the record."); return; }
    if (!(await confirmDialog({
      title: `Refund ${formatCurrency(Number(payment.amount || 0))}?`,
      message: "This sends the money back through UddoktaPay now. The owner keeps their current plan until you change it separately.",
      confirmLabel: "Refund",
      danger: true,
    }))) return;
    try {
      setRefunding(true);
      const res = await rentMasterFetch(`/api/super-admin/payments/${payment.id}/refund`, {
        method: "POST", role: "admin",
        body: JSON.stringify({ reason: refundReason.trim() }),
      });
      if (res.success) {
        onSaved(res.data);
        onClose();
        toast.success(`Payment #${payment.payment_no} refunded.`);
      }
    } catch (e: any) { toast.error(e.message); }
    finally { setRefunding(false); }
  }

  const decided = payment && payment.status !== "pending";
  const online = payment?.provider === "uddoktapay";
  // Only a completed online payment can be sent back by API. A manual one landed in a personal
  // wallet and has to be returned by hand, so offering the button would be a lie.
  const refundable = online && payment?.status === "approved" && !!payment?.gateway_txn_id;

  return (
    <Modal open={!!payment} onClose={onClose} size="lg"
      title={payment ? `Payment #${payment.payment_no}` : "Payment"}
      subtitle={payment ? (payment.tier_name || payment.tier_id) : undefined}>
      {payment && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={PAYMENT_STATUS_TONE[payment.status]}>{PAYMENT_STATUS_LABEL[payment.status]}</Badge>
            <span className="ml-auto text-xs text-subtle">Submitted {formatDate(payment.created_at)}</span>
          </div>

          <div className="grid gap-2 rounded-xl border border-line/[0.06] bg-overlay/[0.02] p-4 text-sm sm:grid-cols-2">
            <div><div className="text-[11px] uppercase tracking-wider text-subtle">Owner</div><div className="text-fg">{payment.owner?.name || (payment.owner?.deleted ? "Account deleted" : "—")}</div></div>
            <div><div className="text-[11px] uppercase tracking-wider text-subtle">Email</div><div className="text-fg">{payment.owner?.email || payment.owner_email || "—"}</div></div>
            <div><div className="text-[11px] uppercase tracking-wider text-subtle">Plan</div><div className="text-fg">{payment.tier_name || payment.tier_id}</div></div>
            <div><div className="text-[11px] uppercase tracking-wider text-subtle">Amount</div><div className="font-semibold text-heading">{formatCurrency(Number(payment.amount || 0))}</div></div>
            <div><div className="text-[11px] uppercase tracking-wider text-subtle">Method</div><div className="text-fg">{online ? `Online · ${payment.gateway_payment_method || "UddoktaPay"}` : "Manual transfer"}</div></div>
            <div><div className="text-[11px] uppercase tracking-wider text-subtle">Transaction id</div><div className="font-mono text-fg">{payment.gateway_txn_id || payment.txn_id || "—"}</div></div>
            {!online && <div><div className="text-[11px] uppercase tracking-wider text-subtle">Paid from</div><div className="font-mono text-fg">{payment.sender_msisdn || "—"}</div></div>}
            {online && payment.gateway_invoice_id && <div><div className="text-[11px] uppercase tracking-wider text-subtle">Gateway invoice</div><div className="font-mono text-xs text-fg">{payment.gateway_invoice_id}</div></div>}
            {payment.coupon_code && (
              <div className="sm:col-span-2">
                <div className="text-[11px] uppercase tracking-wider text-subtle">Coupon</div>
                <div className="font-semibold text-primary">
                  {payment.coupon_code} · −{formatCurrency(Number(payment.coupon_discount || 0))}
                  {payment.list_amount ? ` (from ${formatCurrency(Number(payment.list_amount))})` : ""}
                </div>
              </div>
            )}
          </div>

          {decided ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-line/[0.06] bg-overlay/[0.02] p-4 text-sm text-fg">
                {/* "already cancelled" would imply somebody decided it. Nobody did — the owner
                    backed out, or their tab died, and no money ever moved. */}
                {payment.status === "cancelled"
                  ? <>This payment never completed, so there is <strong>nothing to decide</strong></>
                  : <>This payment was already <strong>{PAYMENT_STATUS_LABEL[payment.status].toLowerCase()}</strong></>}
                {payment.admin_notes ? <> — {payment.admin_notes}</> : null}.
                {payment.status === "refunded" && payment.refund_reason ? (
                  <div className="mt-2 text-xs text-subtle">Refund reason: {payment.refund_reason}</div>
                ) : null}
              </div>

              {refundable && !refundOpen && (
                <Button variant="secondary" icon={RotateCcw} className="w-full" onClick={() => setRefundOpen(true)}>
                  Refund this payment
                </Button>
              )}
              {refundable && refundOpen && (
                <div className="space-y-3 border-t border-line/[0.06] pt-4">
                  <Field label="Refund reason" hint="Sent to the gateway and kept on this record.">
                    <TextArea rows={2} value={refundReason} onChange={(e) => setRefundReason(e.target.value)}
                      placeholder="e.g. Duplicate payment, charged in error…" />
                  </Field>
                  <div className="flex gap-3">
                    <Button variant="ghost" className="flex-1" onClick={() => setRefundOpen(false)}>Cancel</Button>
                    <Button variant="danger" icon={RotateCcw} className="flex-1" loading={refunding} onClick={refund}>
                      Refund {formatCurrency(Number(payment.amount || 0))}
                    </Button>
                  </div>
                </div>
              )}
              {online && payment.status === "approved" && !payment.gateway_txn_id && (
                <p className="text-xs text-subtle">
                  No gateway transaction id on file, so this cannot be refunded from here — use the Paymently dashboard.
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4 border-t border-line/[0.06] pt-5">
              <Field label="Remarks" hint="Required to reject — shown to the owner as the reason.">
                <TextArea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Transaction id not found, amount mismatch…" />
              </Field>
              <div className="flex gap-3">
                <Button variant="secondary" icon={X} className="flex-1" loading={saving === "rejected"}
                  onClick={() => decide("rejected")}>Reject</Button>
                <Button icon={Check} className="flex-1" loading={saving === "approved"}
                  onClick={() => decide("approved")}>Approve &amp; activate</Button>
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

/* ============================================================ BUILDINGS TAB */

// The Whole Building book of business: who is on contract, who owes money, who is about to lock,
// and who has asked us for something. See ADD_BUILDING_PLANS.sql for the model — in short, a
// building's term is its own contract, and the line items on its invoice are the pricing.

const BUILDING_FILTERS = [
  { key: "attention", label: "Needs attention" },
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "locked", label: "Locked" },
];

const BUILDING_METHODS = [
  { value: "bkash", label: "bKash" },
  { value: "nagad", label: "Nagad" },
  { value: "bank", label: "Bank transfer" },
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "other", label: "Other" },
];

/** The one badge that answers "what is this building's situation right now". */
function buildingStatusBadge(b: { state: AdminBuildingRow["state"] }) {
  const st = b.state;
  if (!st) return { tone: "slate" as const, label: "No contract" };
  if (st.status === "locked") {
    return { tone: "rose" as const, label: st.lockReason === "revoked" ? "Suspended" : "Locked" };
  }
  if (st.unpaidWindow) return { tone: "amber" as const, label: `Unpaid · ${st.daysToPay}d` };
  if (st.status === "grace") return { tone: "amber" as const, label: `Grace · ${st.daysLeftInGrace}d` };
  if (st.warnExpiringSoon) return { tone: "amber" as const, label: `Expiring · ${st.daysUntilExpiry}d` };
  return { tone: "emerald" as const, label: "Active" };
}

function needsAttention(b: AdminBuildingRow): boolean {
  return (
    b.open_requests > 0 ||
    !b.state ||
    b.state.status === "locked" ||
    b.state.status === "grace" ||
    b.state.unpaidWindow ||
    b.state.warnExpiringSoon
  );
}

function BuildingsTab({
  buildings,
  onOpen,
}: {
  buildings: AdminBuildingRow[];
  onOpen: (id: string) => void;
}) {
  // Defaults to the ones that need a human, not to everything — this is a work queue, and a
  // hundred healthy contracts scrolling past the two that lapsed is how one gets missed.
  const [filter, setFilter] = useState("attention");
  const [query, setQuery] = useState("");

  const rows = buildings.filter((b) => {
    if (filter === "attention" && !needsAttention(b)) return false;
    if (filter === "active" && !(b.state && b.state.status === "active" && !b.state.unpaidWindow)) return false;
    if (filter === "locked" && b.state?.status !== "locked") return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return [b.name, b.admin_login, b.admin_name, b.admin_phone, b.city, b.house_no]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Buildings"
        subtitle="Whole Building contracts: terms, invoices, payments and renewal requests."
      />

      <div className="flex flex-wrap items-center gap-2">
        {BUILDING_FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={
              "rounded-lg px-3 py-1.5 text-xs font-bold transition " +
              (filter === f.key
                ? "bg-accent text-on-accent"
                : "bg-overlay/[0.04] text-muted hover:text-fg")
            }
          >
            {f.label}
          </button>
        ))}
        <div className="ml-auto w-full sm:w-64">
          <SearchInput value={query} onChange={setQuery} placeholder="Search buildings" />
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="Nothing here"
          hint={filter === "attention" ? "Every building is paid up and nobody is waiting on us." : "No buildings match."}
        />
      ) : (
        <AdminDataTable
          rows={rows}
          rowKey={(b) => b.id}
          minWidth="min-w-[900px]"
          columns={[
            { key: "no", label: "#", className: "text-xs text-muted", desktopOnly: true,
              cell: (b) => `#${b.building_no}` },
            { key: "building", label: "Building", slot: "title",
              cell: (b) => (
                <>
                  <span className="block font-semibold text-heading">{b.name}</span>
                  <span className="block text-xs font-normal text-muted">
                    {[b.house_no, b.city].filter(Boolean).join(" · ") || "—"}
                  </span>
                </>
              ) },
            { key: "login", label: "Admin login", className: "font-mono text-xs text-fg",
              cell: (b) => b.admin_login || "—" },
            { key: "owners", label: "Owners", slot: "meta", className: "text-xs",
              cell: (b) => String(b.owner_count) },
            { key: "status", label: "Status", slot: "badge",
              cell: (b) => {
                const badge = buildingStatusBadge(b);
                return <Badge tone={badge.tone}>{badge.label}</Badge>;
              } },
            { key: "expires", label: "Expires", className: "text-xs",
              cell: (b) => (b.state?.expiryDate ? formatDate(b.state.expiryDate) : "—") },
            { key: "owed", label: "Owed", slot: "meta", className: "text-xs font-bold",
              cell: (b) => (
                <span className="font-bold">{b.amount_owed > 0 ? formatCurrency(b.amount_owed) : "—"}</span>
              ) },
            { key: "requests", label: "Requests", slot: "badge",
              cell: (b) =>
                b.open_requests > 0
                  ? <Badge tone="amber">{String(b.open_requests)}</Badge>
                  : <span className="text-xs text-muted">—</span> },
          ]}
          actions={{
            label: "Actions",
            items: (b) => [
              { label: "Manage", icon: Eye, tone: "primary", onClick: () => onOpen(b.id) },
            ],
          }}
        />
      )}

      <ArchivedBuildings />
    </div>
  );
}

/* ------------------------------------------------------------ DELETED BUILDINGS (AUDIT) */

// The plan invoices and payments of buildings that no longer exist.
//
// ADD_DELETION_AUDIT.sql drops the buildings foreign key so that what we billed a building and
// what they paid us survives the building's deletion. That preserved the data and made it
// INVISIBLE: every other building screen reads by joining to `buildings`, and there is no row
// left to join to. This is the one place that reads the other way round, which is what turns
// "the rows are still in the database" into an answer someone can actually give an auditor.
//
// Collapsed by default and loaded only when opened: it is a reference, not a work queue, and
// most weeks it is empty.
function ArchivedBuildings() {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<AdminArchivedBuilding[] | null>(null);
  const [loading, setLoading] = useState(false);

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (!next || rows) return;
    try {
      setLoading(true);
      const res = await rentMasterFetch<{ data: AdminArchivedBuilding[] }>(
        "/api/super-admin/buildings/archived", { role: "admin" });
      setRows(res.data || []);
    } catch (e: any) {
      toast.error(e.message);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="overflow-hidden">
      <button
        onClick={toggle}
        className="flex w-full items-center gap-3 p-4 text-left transition hover:bg-overlay/[0.02]"
      >
        <Archive className="h-4 w-4 text-muted" />
        <span className="text-sm font-semibold text-heading">Deleted buildings (audit)</span>
        <span className="text-xs text-muted">
          Plan invoices and payments kept after a building account was deleted
        </span>
        <ChevronDown className={"ml-auto h-4 w-4 text-muted transition " + (open ? "rotate-180" : "")} />
      </button>

      {open && (
        <div className="border-t border-line/[0.06] p-4">
          {loading && <div className="text-sm text-muted">Loading…</div>}
          {!loading && rows && rows.length === 0 && (
            <div className="text-sm text-muted">
              Nothing archived — no deleted building has a payment record against it.
            </div>
          )}
          {!loading && rows && rows.length > 0 && (
            <div className="space-y-4">
              {rows.map((b) => (
                <div key={b.buildingId} className="rounded-xl border border-line/[0.08] p-4">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="font-semibold text-heading">{b.buildingName || "Unnamed building"}</span>
                    <span className="font-mono text-[11px] text-subtle">{b.buildingId}</span>
                    {b.adminEmail && <span className="text-xs text-muted">{b.adminEmail}</span>}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs">
                    <span className="text-muted">Billed <b className="text-fg">{formatCurrency(b.totals.billed)}</b></span>
                    <span className="text-muted">Received <b className="text-fg">{formatCurrency(b.totals.received)}</b></span>
                    <span className="text-muted">Due <b className="text-fg">{formatCurrency(b.totals.due)}</b></span>
                    <span className="text-muted">{b.invoices.length} invoice(s) · {b.payments.length} payment(s)</span>
                  </div>
                  {b.payments.length > 0 && (
                    <div className="mt-3 space-y-1">
                      {b.payments.map((p) => (
                        <div key={p.id} className="flex flex-wrap gap-x-4 text-xs text-muted">
                          <span className="font-mono text-subtle">#{p.payment_no}</span>
                          <span className="font-semibold text-fg">{formatCurrency(Number(p.amount || 0))}</span>
                          <span>{formatDate(p.paid_on)}</span>
                          <span>{p.method}</span>
                          {p.reference && <span className="font-mono">{p.reference}</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------ BUILDING PLAN MODAL */

// Everything about one building's contract in one place: the term, the invoice builder, the
// money, and the request thread. Deliberately one modal rather than four screens — handling a
// renewal means reading the request, quoting it, and recording the payment, and each hop between
// screens is a chance to quote the wrong building.

function BuildingPlanModal({
  buildingId,
  onClose,
  onChanged,
}: {
  buildingId: string | null;
  onClose: () => void;
  onChanged: () => Promise<void> | void;
}) {
  const [detail, setDetail] = useState<AdminBuildingDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [section, setSection] = useState<"contract" | "invoice" | "requests">("contract");

  const load = useCallback(async () => {
    if (!buildingId) return;
    try {
      setLoading(true);
      const res = await rentMasterFetch(`/api/super-admin/buildings/${buildingId}`, { role: "admin" });
      setDetail(res.data || null);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }, [buildingId]);

  useEffect(() => {
    if (buildingId) { setSection("contract"); void load(); }
    else setDetail(null);
  }, [buildingId, load]);

  async function patchContract(body: Record<string, unknown>, okMsg: string) {
    if (!buildingId) return;
    try {
      setBusy(true);
      await rentMasterFetch(`/api/super-admin/buildings/${buildingId}`, {
        role: "admin",
        method: "PATCH",
        body: JSON.stringify(body),
      });
      toast.success(okMsg);
      await load();
      await onChanged();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  const openInvoice =
    detail?.invoices.find((i) => i.payment_status !== "paid" && i.status !== "void") || null;

  return (
    <Modal
      open={!!buildingId}
      onClose={onClose}
      title={detail?.building.name || "Building"}
      subtitle={detail?.admin_login ? `Signs in as ${detail.admin_login}` : undefined}
      size="lg"
    >
      {loading || !detail ? (
        <div className="p-6 text-center text-sm text-muted">Loading…</div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(["contract", "invoice", "requests"] as const).map((k) => (
              <button
                key={k}
                onClick={() => setSection(k)}
                className={
                  "rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition " +
                  (section === k ? "bg-accent text-on-accent" : "bg-overlay/[0.04] text-muted hover:text-fg")
                }
              >
                {k === "requests" && detail.requests.some((r) => ["new", "in_progress", "quoted"].includes(r.status))
                  ? `requests (${detail.requests.filter((r) => ["new", "in_progress", "quoted"].includes(r.status)).length})`
                  : k}
              </button>
            ))}
          </div>

          {section === "contract" && (
            <ContractSection detail={detail} busy={busy} onPatch={patchContract} />
          )}

          {section === "invoice" && (
            <InvoiceSection
              detail={detail}
              buildingId={buildingId!}
              openInvoice={openInvoice}
              onReload={async () => { await load(); await onChanged(); }}
            />
          )}

          {section === "requests" && (
            <RequestsSection
              detail={detail}
              onReload={async () => { await load(); await onChanged(); }}
            />
          )}
        </div>
      )}
    </Modal>
  );
}

function ContractSection({
  detail,
  busy,
  onPatch,
}: {
  detail: AdminBuildingDetail;
  busy: boolean;
  onPatch: (body: Record<string, unknown>, okMsg: string) => Promise<void>;
}) {
  const sub = detail.subscription;
  const [termMonths, setTermMonths] = useState(String(sub?.term_months ?? 12));
  const [payBy, setPayBy] = useState(sub?.pay_by || "");
  const [expiry, setExpiry] = useState(sub?.expiry_date || "");
  const [graceDays, setGraceDays] = useState(String(sub?.grace_days ?? 15));
  const [warnDays, setWarnDays] = useState(String(sub?.warn_days ?? 30));
  const [notes, setNotes] = useState(sub?.notes || "");

  useEffect(() => {
    setTermMonths(String(sub?.term_months ?? 12));
    setPayBy(sub?.pay_by || "");
    setExpiry(sub?.expiry_date || "");
    setGraceDays(String(sub?.grace_days ?? 15));
    setWarnDays(String(sub?.warn_days ?? 30));
    setNotes(sub?.notes || "");
  }, [sub]);

  if (!sub) {
    return <Alert>No contract row for this building. Has ADD_BUILDING_PLANS.sql been run?</Alert>;
  }

  const st = detail.state;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <MiniFact label="Status" value={buildingStatusBadge({ state: st }).label} />
        <MiniFact label="Term start" value={sub.term_starts_on ? formatDate(sub.term_starts_on) : "Not started"} />
        <MiniFact label="First paid" value={sub.first_paid_at ? formatDate(sub.first_paid_at) : "Never"} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Term length (months)" hint="12 by default. Change it for a special arrangement.">
          <TextInput type="number" value={termMonths} onChange={(e) => setTermMonths(e.target.value)} />
        </Field>
        <Field label="Pay by" hint="While unpaid, they keep full access until this date, then lock.">
          <TextInput type="date" value={payBy} onChange={(e) => setPayBy(e.target.value)} />
        </Field>
        <Field label="Expiry date" hint="Set directly only to correct a term. Recording a payment moves it automatically.">
          <TextInput type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Grace days">
            <TextInput type="number" value={graceDays} onChange={(e) => setGraceDays(e.target.value)} />
          </Field>
          <Field label="Warn days">
            <TextInput type="number" value={warnDays} onChange={(e) => setWarnDays(e.target.value)} />
          </Field>
        </div>
      </div>

      <Field label="Internal notes">
        <TextArea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>

      <div className="flex flex-wrap justify-between gap-2">
        <div className="flex gap-2">
          {sub.canceled_at ? (
            <Button
              variant="secondary"
              loading={busy}
              onClick={() => onPatch({ action: "reinstate" }, "Contract reinstated.")}
            >
              Reinstate
            </Button>
          ) : (
            <Button
              variant="danger"
              loading={busy}
              onClick={() => onPatch({ action: "cancel" }, "Contract suspended.")}
            >
              Suspend contract
            </Button>
          )}
          {!sub.first_paid_at && (
            <Button
              variant="secondary"
              loading={busy}
              onClick={() => onPatch({ markPaid: true }, "Marked as paid.")}
            >
              Mark first payment received
            </Button>
          )}
        </div>
        <Button
          loading={busy}
          onClick={() =>
            onPatch(
              {
                termMonths: Number(termMonths),
                payBy,
                expiryDate: expiry || null,
                graceDays: Number(graceDays),
                warnDays: Number(warnDays),
                notes,
              },
              "Contract saved."
            )
          }
        >
          Save contract
        </Button>
      </div>
    </div>
  );
}

function MiniFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-overlay/[0.03] p-3">
      <div className="text-[11px] uppercase tracking-wider text-muted">{label}</div>
      <div className="mt-0.5 text-sm font-bold text-heading">{value}</div>
    </div>
  );
}

/** The quote builder + the money against it. */
function InvoiceSection({
  detail,
  buildingId,
  openInvoice,
  onReload,
}: {
  detail: AdminBuildingDetail;
  buildingId: string;
  openInvoice: BuildingPlanInvoice | null;
  onReload: () => Promise<void>;
}) {
  const [items, setItems] = useState<{ label: string; amount: string }[]>([
    { label: "Whole Building plan (12 months)", amount: "" },
  ]);
  const [discount, setDiscount] = useState("");
  const [termMonths, setTermMonths] = useState(String(detail.subscription?.term_months ?? 12));
  const [terms, setTerms] = useState("");
  const [paymentUrl, setPaymentUrl] = useState("");
  const [dueOn, setDueOn] = useState("");
  const [busy, setBusy] = useState(false);

  // Recording money against the open invoice.
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payMethod, setPayMethod] = useState("bank");
  const [payRef, setPayRef] = useState("");

  useEffect(() => {
    if (openInvoice) {
      setPayAmount(String(openInvoice.balance ?? openInvoice.total_payable ?? ""));
    }
  }, [openInvoice]);

  const subtotal = items.reduce((sum, i) => sum + (Number(i.amount) || 0), 0);
  const total = Math.max(0, subtotal - (Number(discount) || 0));

  // Last year's bill is almost always this year's bill plus a line. Retyping it is how a figure
  // quietly changes by a digit.
  function copyLastInvoice() {
    const last = detail.invoices.find((i) => (i.items || []).length);
    if (!last) { toast.info("No previous invoice to copy."); return; }
    setItems((last.items || []).map((i) => ({ label: i.label, amount: String(i.amount) })));
    setDiscount(String(last.discount || ""));
    setTerms(last.terms || "");
    setTermMonths(String(last.term_months || 12));
    toast.success(`Copied the lines from invoice #${last.invoice_no}.`);
  }

  async function raise() {
    const clean = items.filter((i) => i.label.trim());
    if (!clean.length) { toast.error("Add at least one line."); return; }
    try {
      setBusy(true);
      await rentMasterFetch(`/api/super-admin/buildings/${buildingId}/invoices`, {
        role: "admin",
        method: "POST",
        body: JSON.stringify({
          kind: detail.subscription?.first_paid_at ? "renewal" : "initial",
          termMonths: Number(termMonths),
          items: clean.map((i) => ({ label: i.label.trim(), amount: Number(i.amount) || 0 })),
          discount: Number(discount) || 0,
          terms: terms.trim(),
          paymentUrl: paymentUrl.trim(),
          dueOn: dueOn || null,
          send: true,
        }),
      });
      toast.success("Invoice sent to the building.");
      setItems([{ label: "Whole Building plan (12 months)", amount: "" }]);
      setDiscount(""); setTerms(""); setPaymentUrl(""); setDueOn("");
      await onReload();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function recordPayment() {
    if (!openInvoice) return;
    const n = Number(payAmount);
    if (!Number.isFinite(n) || n <= 0) { toast.error("Enter an amount."); return; }
    try {
      setBusy(true);
      await rentMasterFetch(
        `/api/super-admin/buildings/${buildingId}/invoices/${openInvoice.id}/payments`,
        {
          role: "admin",
          method: "POST",
          body: JSON.stringify({ amount: n, paidOn: payDate, method: payMethod, reference: payRef.trim() }),
        }
      );
      toast.success("Payment recorded.");
      setPayRef("");
      await onReload();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  // Generates an UddoktaPay checkout for the outstanding balance and stores it on the invoice's
  // payment_url. The building admin is not given a self-serve button: a building contract is a
  // negotiated arrangement, and we decide when it is ready to be paid.
  async function generatePayLink() {
    if (!openInvoice) return;
    try {
      setBusy(true);
      const res = await rentMasterFetch<{ data: { paymentUrl: string } }>(
        `/api/super-admin/buildings/${buildingId}/invoices/${openInvoice.id}/pay-link`,
        { role: "admin", method: "POST" }
      );
      const url = res.data?.paymentUrl;
      if (url) {
        // Copying it is the whole point — the link is useless until it reaches the building.
        try { await navigator.clipboard?.writeText(url); toast.success("Pay link created and copied."); }
        catch { toast.success("Pay link created."); }
      }
      await onReload();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      {openInvoice && (
        <Card className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-bold text-heading">
                Open invoice #{openInvoice.invoice_no}
              </div>
              <div className="text-xs text-muted">
                {formatCurrency(Number(openInvoice.total_payable))} total ·{" "}
                {formatCurrency(Number(openInvoice.amount_paid))} received ·{" "}
                <b>{formatCurrency(Number(openInvoice.balance ?? 0))} due</b>
              </div>
            </div>
            <Badge tone={openInvoice.payment_status === "partial" ? "amber" : "rose"}>
              {openInvoice.payment_status}
            </Badge>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-4">
            <Field label="Amount received">
              <TextInput type="number" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
            </Field>
            <Field label="Date">
              <TextInput type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} />
            </Field>
            <Field label="Method">
              <Select value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
                {BUILDING_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </Select>
            </Field>
            <Field label="Reference">
              <TextInput value={payRef} onChange={(e) => setPayRef(e.target.value)} />
            </Field>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
            <Button variant="secondary" loading={busy} onClick={generatePayLink}>
              {openInvoice.payment_url ? "New online pay link" : "Create online pay link"}
            </Button>
            <Button loading={busy} onClick={recordPayment}>Record payment</Button>
          </div>
          {openInvoice.payment_url && (
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-overlay/[0.03] px-3 py-2">
              <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted">{openInvoice.payment_url}</span>
              <Button size="sm" variant="secondary" icon={Copy}
                onClick={() => { navigator.clipboard?.writeText(openInvoice.payment_url || ""); toast.success("Link copied."); }}>
                Copy
              </Button>
            </div>
          )}
          <p className="mt-2 text-[11px] text-subtle">
            Send the pay link to the building. When they pay it, the payment is recorded and the term
            renews automatically — you do not need to record it by hand as well.
          </p>
        </Card>
      )}

      <Card className="p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-bold text-heading">Raise an invoice</div>
          <Button size="sm" variant="secondary" onClick={copyLastInvoice}>Copy last invoice</Button>
        </div>

        <div className="space-y-2">
          {items.map((item, idx) => (
            <div key={idx} className="flex gap-2">
              <TextInput
                className="flex-1"
                value={item.label}
                placeholder="e.g. Maintenance & support"
                onChange={(e) =>
                  setItems((xs) => xs.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))
                }
              />
              <TextInput
                className="w-32"
                type="number"
                value={item.amount}
                placeholder="0"
                onChange={(e) =>
                  setItems((xs) => xs.map((x, i) => (i === idx ? { ...x, amount: e.target.value } : x)))
                }
              />
              <IconBtn
                title="Remove"
                icon={Trash2}
                tone="rose"
                onClick={() => setItems((xs) => (xs.length > 1 ? xs.filter((_, i) => i !== idx) : xs))}
              />
            </div>
          ))}
          <Button size="sm" variant="ghost" icon={Plus} onClick={() => setItems((xs) => [...xs, { label: "", amount: "" }])}>
            Add line
          </Button>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <Field label="Discount">
            <TextInput type="number" value={discount} onChange={(e) => setDiscount(e.target.value)} />
          </Field>
          <Field label="Term (months)">
            <TextInput type="number" value={termMonths} onChange={(e) => setTermMonths(e.target.value)} />
          </Field>
          <Field label="Due by">
            <TextInput type="date" value={dueOn} onChange={(e) => setDueOn(e.target.value)} />
          </Field>
        </div>

        <Field label="Payment link" hint="Optional. Shown to the building as a 'Pay online' button.">
          <TextInput value={paymentUrl} onChange={(e) => setPaymentUrl(e.target.value)} placeholder="https://…" />
        </Field>

        <Field label="Terms" hint="Shown on their Plan tab and printed on the invoice.">
          <TextArea rows={3} value={terms} onChange={(e) => setTerms(e.target.value)} />
        </Field>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm">
            <span className="text-muted">Total payable </span>
            <span className="font-extrabold text-heading">{formatCurrency(total)}</span>
          </div>
          <Button loading={busy} onClick={raise}>Send invoice</Button>
        </div>
      </Card>

      {detail.payments.length > 0 && (
        <Card className="overflow-hidden">
          <div className="border-b border-line/[0.06] p-4 text-sm font-bold text-heading">Payments</div>
          <div className="divide-y divide-line/[0.04]">
            {detail.payments.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 px-4 py-2 text-xs">
                <span>
                  #{p.payment_no} · {formatDate(p.paid_on)} · {p.method}
                  {p.reference ? ` · ${p.reference}` : ""}
                  {p.recorded_by ? "" : " · from their claim"}
                </span>
                <span className="font-bold text-success">{formatCurrency(Number(p.amount))}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

/** The queue thread: renewal requests and payment claims, with the accept path for a claim. */
function RequestsSection({
  detail,
  onReload,
}: {
  detail: AdminBuildingDetail;
  onReload: () => Promise<void>;
}) {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");

  const openInvoice =
    detail.invoices.find((i) => i.payment_status !== "paid" && i.status !== "void") || null;

  async function patch(r: BuildingPlanRequest, body: Record<string, unknown>, okMsg: string) {
    try {
      setBusy(r.id);
      await rentMasterFetch(`/api/super-admin/building-requests/${r.id}`, {
        role: "admin",
        method: "PATCH",
        body: JSON.stringify({ adminNotes: notes[r.id] ?? r.admin_notes ?? "", ...body }),
      });
      toast.success(okMsg);
      await onReload();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy("");
    }
  }

  if (!detail.requests.length) {
    return <div className="p-4 text-sm text-muted">This building has not asked us for anything.</div>;
  }

  return (
    <div className="space-y-3">
      {detail.requests.map((r) => (
        <Card key={r.id} className="p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-heading">
              {r.kind === "renewal" ? "Renewal" : "Payment claim"} #{r.request_no}
            </span>
            <Badge tone={r.status === "closed" ? "emerald" : r.status === "rejected" ? "rose" : "amber"}>
              {r.status}
            </Badge>
            <span className="text-xs text-muted">{formatDate(r.created_at)}</span>
          </div>

          {r.kind === "payment_claim" && (
            <div className="mt-1 text-xs text-muted">
              Claims {formatCurrency(Number(r.claim_amount || 0))} by {r.claim_method} · ref {r.claim_reference}
            </div>
          )}
          {r.message && <p className="mt-2 whitespace-pre-wrap text-xs text-fg">{r.message}</p>}

          <div className="mt-3">
            <Field label="Reply to the building" hint="They can read this. Required to decline.">
              <TextArea
                rows={2}
                value={notes[r.id] ?? r.admin_notes ?? ""}
                onChange={(e) => setNotes((n) => ({ ...n, [r.id]: e.target.value }))}
              />
            </Field>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            {r.status !== "closed" && r.status !== "rejected" && (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  loading={busy === r.id}
                  onClick={() => patch(r, { status: "in_progress" }, "Marked in progress.")}
                >
                  In progress
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  loading={busy === r.id}
                  onClick={() => patch(r, { status: "rejected" }, "Request declined.")}
                >
                  Decline
                </Button>
                {r.kind === "payment_claim" ? (
                  <Button
                    size="sm"
                    loading={busy === r.id}
                    onClick={() => {
                      if (!openInvoice) { toast.error("Raise an invoice before accepting a payment against it."); return; }
                      void patch(r, { action: "accept", invoiceId: openInvoice.id }, "Payment confirmed.");
                    }}
                  >
                    Confirm payment
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    loading={busy === r.id}
                    onClick={() => patch(r, { status: "closed" }, "Request closed.")}
                  >
                    Close
                  </Button>
                )}
              </>
            )}
          </div>
        </Card>
      ))}
    </div>
  );
}

/* ============================================================ PAYMENT SETUP TAB */
const MFS_PROVIDERS = ["bKash", "Nagad", "Rocket", "Upay", "mCash", "Tap", "Other"];

function PaymentSetupTab() {
  const [config, setConfig] = useState<PaymentConfig>({ provider: "bKash", walletNumber: "", instructions: "", qrUrl: null, methods: "manual" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await rentMasterFetch<{ data: PaymentConfig }>("/api/super-admin/payment-config", { role: "admin" });
        if (res.data) setConfig(res.data);
      } catch { /* keep defaults */ }
      finally { setLoading(false); }
    })();
  }, []);

  async function onPickQr(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-picking the same file
    if (!file) return;
    try {
      setUploading(true);
      const url = await uploadFile(file, { role: "owner", folder: "payments" });
      setConfig((c) => ({ ...c, qrUrl: url }));
      toast.success("QR uploaded — remember to Save.");
    } catch (e: any) { toast.error(e.message); }
    finally { setUploading(false); }
  }

  async function save() {
    // Every owner who upgrades sends money to this number. A typo here doesn't fail loudly —
    // it silently routes real payments to a stranger.
    const parsedWallet = validatePhone(config.walletNumber, { required: true });
    if (!parsedWallet.ok) { toast.error(parsedWallet.error); return; }
    try {
      setSaving(true);
      const res = await rentMasterFetch<{ data: PaymentConfig }>("/api/super-admin/payment-config", {
        method: "PUT", role: "admin",
        body: JSON.stringify({ ...config, walletNumber: parsedWallet.value }),
      });
      if (res.data) setConfig(res.data);
      toast.success("Payment setup saved.");
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  if (loading) return <EmptyState icon={Wallet} title="Loading payment setup…" hint="Fetching the current configuration." />;

  return (
    <div className="space-y-6">
      <PageHeader title="Payment setup" subtitle="How owners pay you when they upgrade a plan." />

      {/* Which methods owners are offered. Saved with the card below (it is one config blob), so
          the Save button there publishes this too — hence the reminder in the hint. */}
      <Card className="space-y-4 p-6">
        <Field
          label="Methods offered"
          hint="What an owner sees on the payment screen. With both on, they choose; with one, they go straight to it. Click Save payment setup to apply."
        >
          <Select
            value={config.methods}
            onChange={(e) => setConfig((c) => ({ ...c, methods: e.target.value as PaymentMethods }))}
          >
            <option value="manual">Manual only — they send money and submit a transaction id</option>
            <option value="uddoktapay">UddoktaPay only — online checkout, activates automatically</option>
            <option value="both">Both — the owner picks</option>
          </Select>
        </Field>
        {config.methods !== "manual" && (
          <p className="text-xs text-subtle">
            Online payment also needs a working API key below. Until one is saved, owners keep seeing
            the manual flow — the server will not offer a checkout it cannot create.
          </p>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4 p-6">
          <Field label="Mobile payment service (MFS)" hint="Which service this number and QR belong to.">
            <Select value={MFS_PROVIDERS.includes(config.provider) ? config.provider : "Other"}
              onChange={(e) => setConfig((c) => ({ ...c, provider: e.target.value === "Other" ? "" : e.target.value }))}>
              {MFS_PROVIDERS.map((p) => <option key={p} value={p}>{p}</option>)}
            </Select>
          </Field>
          {!MFS_PROVIDERS.slice(0, -1).includes(config.provider) && (
            <Field label="Service name" hint="Name of the MFS owners will pay with.">
              <TextInput value={config.provider} onChange={(e) => setConfig((c) => ({ ...c, provider: e.target.value }))}
                placeholder="e.g. SureCash" />
            </Field>
          )}
          <PhoneField label={`${config.provider || "MFS"} number`} required
            hint="The personal number owners send money to."
            value={config.walletNumber}
            onChange={(v) => setConfig((c) => ({ ...c, walletNumber: v }))} />
          <Field label="Instructions" hint="Steps shown to the owner on the payment screen.">
            <TextArea rows={5} value={config.instructions} onChange={(e) => setConfig((c) => ({ ...c, instructions: e.target.value }))}
              placeholder={"1. Open bKash and choose Send Money\n2. Send the plan amount to the number above\n3. Enter the transaction id below"} />
          </Field>
          <Button icon={CheckCircle2} loading={saving} onClick={save} className="w-full">Save payment setup</Button>
        </Card>

        <Card className="space-y-4 p-6">
          <div className="text-sm font-bold text-fg">{config.provider || "MFS"} QR code</div>
          <div className="flex items-center justify-center rounded-xl border border-dashed border-line/[0.12] bg-overlay/[0.02] p-6">
            {config.qrUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={config.qrUrl} alt="bKash QR" className="h-52 w-52 rounded-lg bg-white object-contain p-2" />
            ) : (
              <div className="flex flex-col items-center gap-2 text-subtle">
                <ImageIcon className="h-10 w-10" />
                <span className="text-xs">No QR uploaded yet</span>
              </div>
            )}
          </div>
          <label className="block">
            <input type="file" accept="image/*" className="hidden" onChange={onPickQr} />
            <span className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-line/[0.1] bg-overlay/[0.03] px-4 py-2.5 text-sm font-semibold text-fg transition hover:bg-overlay/[0.06]">
              {uploading ? <Spinner className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
              {config.qrUrl ? "Replace QR image" : "Upload QR image"}
            </span>
          </label>
          {config.qrUrl && (
            <Button variant="secondary" icon={Trash2} className="w-full" onClick={() => setConfig((c) => ({ ...c, qrUrl: null }))}>
              Remove QR
            </Button>
          )}
          <p className="text-xs text-subtle">Upload then click <strong>Save payment setup</strong> to publish. Owners see this QR on their payment screen.</p>
        </Card>
      </div>

      <UddoktaPayCard />
    </div>
  );
}

/**
 * UDDOKTAPAY GATEWAY CREDENTIALS.
 *
 * ⭐ THE API KEYS ARE WRITE-ONLY. The GET route returns a masked `abcd…wxyz` and a boolean, never
 * a key, so each field below shows that preview as its PLACEHOLDER and sends "" to mean "leave it
 * alone". That is the one thing to keep in mind if this card is ever edited: an empty key field is
 * not a request to clear the key. Same contract as BrevoConfigCard above.
 *
 * Sandbox and live are two independent credential pairs rather than one pair plus a switch, so
 * flipping to sandbox to test something cannot destroy the live key.
 */
function UddoktaPayCard() {
  const [cfg, setCfg] = useState<UddoktaPayConfigView | null>(null);
  const [mode, setMode] = useState<"sandbox" | "live">("sandbox");
  const [sandboxBaseUrl, setSandboxBaseUrl] = useState("");
  const [liveBaseUrl, setLiveBaseUrl] = useState("");
  // Both always start blank — see above.
  const [sandboxApiKey, setSandboxApiKey] = useState("");
  const [liveApiKey, setLiveApiKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  /** Re-hydrate every field from the server's answer, and drop whatever was typed into the key
   *  boxes — it is stored now, and leaving it on screen would imply it is still pending. */
  function adopt(next: UddoktaPayConfigView) {
    setCfg(next);
    setMode(next.mode);
    setSandboxBaseUrl(next.sandboxBaseUrl || "");
    setLiveBaseUrl(next.liveBaseUrl || "");
    setSandboxApiKey("");
    setLiveApiKey("");
  }

  useEffect(() => {
    (async () => {
      try {
        const res = await rentMasterFetch<{ data: UddoktaPayConfigView }>("/api/super-admin/uddoktapay-config", { role: "admin" });
        if (res.data) adopt(res.data);
      } catch { /* keep defaults */ }
      finally { setLoading(false); }
    })();
  }, []);

  async function save() {
    try {
      setSaving(true);
      const res = await rentMasterFetch<{ data: UddoktaPayConfigView }>("/api/super-admin/uddoktapay-config", {
        method: "PUT", role: "admin",
        body: JSON.stringify({ mode, sandboxBaseUrl, liveBaseUrl, sandboxApiKey, liveApiKey }),
      });
      if (res.data) adopt(res.data);
      toast.success("Gateway settings saved.");
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  // Saving a key proves nothing about whether it works. This asks the gateway about a made-up
  // invoice: a reply of any kind means we reached it with a key it accepted, and no money moves.
  async function test() {
    try {
      setTesting(true);
      const res = await rentMasterFetch<{ data: { message: string } }>("/api/super-admin/uddoktapay-config", {
        method: "POST", role: "admin",
      });
      toast.success(res.data?.message || "Gateway reachable.");
    } catch (e: any) { toast.error(e.message); }
    finally { setTesting(false); }
  }

  if (loading) return <Card className="p-6"><Spinner className="h-5 w-5 text-primary" /></Card>;

  const live = mode === "live";

  return (
    <Card className="space-y-4 p-6">
      <div>
        <div className="text-sm font-bold text-fg">UddoktaPay (Paymently)</div>
        <p className="mt-1 text-xs text-subtle">
          Online checkout. When an owner pays, their plan activates by itself — no approval step.
        </p>
      </div>

      {cfg && !cfg.encryptionReady && (
        <Alert>
          FIELD_ENCRYPTION_KEY is not set on the API server, so an API key cannot be stored securely.
          Set it before connecting UddoktaPay.
        </Alert>
      )}

      <Field label="Mode" hint="Sandbox uses UddoktaPay's shared test gateway. Live takes real money.">
        <Select value={mode} onChange={(e) => setMode(e.target.value as "sandbox" | "live")}>
          <option value="sandbox">Sandbox — testing</option>
          <option value="live">Live — real payments</option>
        </Select>
      </Field>

      {live && (
        <Alert>
          Live mode charges real cards. Confirm the base URL and key below belong to your production
          Paymently install before saving.
        </Alert>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {/* ---- Sandbox ---- */}
        <div className="space-y-4 rounded-xl border border-line/[0.08] bg-overlay/[0.02] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">Sandbox</span>
            {cfg?.hasSandboxKey && <Badge tone="emerald">Key stored</Badge>}
          </div>
          <Field label="Base URL" hint="UddoktaPay's shared sandbox, unless you run your own.">
            <TextInput value={sandboxBaseUrl} onChange={(e) => setSandboxBaseUrl(e.target.value)}
              placeholder="https://sandbox.uddoktapay.com/api" autoComplete="off" />
          </Field>
          <Field
            label="API key"
            hint={cfg?.hasSandboxKey
              ? "A key is stored. Leave this blank to keep it, or paste a new one to replace it."
              : "The public sandbox key is 982d381360a69d419689740d9f2e26ce36fb7a50."}
          >
            <TextInput type="password" value={sandboxApiKey}
              placeholder={cfg?.hasSandboxKey ? cfg.sandboxKeyPreview : "982d…7a50"}
              onChange={(e) => setSandboxApiKey(e.target.value)} autoComplete="off" />
          </Field>
        </div>

        {/* ---- Live ---- */}
        <div className="space-y-4 rounded-xl border border-line/[0.08] bg-overlay/[0.02] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">Live</span>
            {cfg?.hasLiveKey && <Badge tone="emerald">Key stored</Badge>}
          </div>
          <Field label="Base URL" hint="Your Paymently install, with /api on the end.">
            <TextInput value={liveBaseUrl} onChange={(e) => setLiveBaseUrl(e.target.value)}
              placeholder="https://your-install.paymently.io/api" autoComplete="off" />
          </Field>
          <Field
            label="API key"
            hint={cfg?.hasLiveKey
              ? "A key is stored. Leave this blank to keep it, or paste a new one to replace it."
              : "From your Paymently dashboard. It is stored encrypted and never shown again."}
          >
            <TextInput type="password" value={liveApiKey}
              placeholder={cfg?.hasLiveKey ? cfg.liveKeyPreview : "Paste the live API key"}
              onChange={(e) => setLiveApiKey(e.target.value)} autoComplete="off" />
          </Field>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button icon={CheckCircle2} loading={saving} onClick={save} className="flex-1">Save gateway settings</Button>
        {cfg?.activeReady && (
          <Button variant="secondary" loading={testing} onClick={test} className="flex-1">Test connection</Button>
        )}
      </div>

      <p className="text-xs text-subtle">
        Webhook URL to register with UddoktaPay (optional — the return page confirms payments on its
        own): <code className="rounded bg-overlay/[0.06] px-1 py-0.5">{"<your API domain>"}/api/payments/uddoktapay/webhook</code>
      </p>
    </Card>
  );
}

/* ============================================================ PASSWORD RESET LOG TAB */
const RESET_METHOD_LABEL: Record<ResetMethod, string> = {
  admin_reset: "Admin reset", self_service_email: "Email reset", self_change: "Self change",
};
const RESET_METHOD_TONE: Record<ResetMethod, "amber" | "indigo" | "emerald"> = {
  admin_reset: "amber", self_service_email: "indigo", self_change: "emerald",
};

function ResetLogTab({ resets }: { resets: PasswordResetRecord[] }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const filtered = q
    ? resets.filter((r) =>
        [r.owner?.email, r.owner_email, r.owner?.name, RESET_METHOD_LABEL[r.reset_method], r.actor?.name, r.actor?.email]
          .some((v) => String(v ?? "").toLowerCase().includes(q)))
    : resets;

  return (
    <div className="space-y-6">
      <PageHeader title="Password reset log" subtitle="Every owner password change, newest first. Admin-only." />

      {resets.length === 0 ? (
        <EmptyState icon={KeyRound} title="No resets yet" hint="Password resets by owners or admins will appear here." />
      ) : (
        <>
          <SearchInput value={query} onChange={setQuery} placeholder="Search by owner, method or admin…" />
          {filtered.length === 0 ? (
            <EmptyState icon={KeyRound} title="No matches" hint={`No resets match "${query}".`} />
          ) : (
            <AdminDataTable
              rows={filtered}
              rowKey={(r) => r.id}
              minWidth="min-w-[760px]"
              columns={[
                { key: "no", label: "#", className: "font-mono text-xs text-subtle", desktopOnly: true,
                  cell: (r) => `#${r.reset_no}` },
                { key: "owner", label: "Owner", slot: "title",
                  cell: (r) => (
                    <>
                      <span className="block font-semibold text-heading">{r.owner?.name || "—"}</span>
                      <span className="flex items-center gap-1 text-xs font-normal text-subtle">
                        <Mail className="h-3 w-3" /> {r.owner?.email || r.owner_email || "unknown"}
                      </span>
                    </>
                  ) },
                { key: "method", label: "Method", slot: "badge",
                  cell: (r) => <Badge tone={RESET_METHOD_TONE[r.reset_method]}>{RESET_METHOD_LABEL[r.reset_method]}</Badge> },
                { key: "actor", label: "Performed by",
                  cell: (r) =>
                    r.reset_method === "admin_reset" ? (
                      <span className="flex items-center gap-1 text-fg">
                        <ShieldCheck className="h-3.5 w-3.5 text-warning" />{r.actor?.name || r.actor?.email || "Admin"}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-muted"><User className="h-3.5 w-3.5" />Owner (self-service)</span>
                    ) },
                { key: "when", label: "When", slot: "meta", className: "text-xs text-subtle",
                  cell: (r) => formatDate(r.created_at) },
              ]}
            />
          )}
        </>
      )}
    </div>
  );
}

/* ============================================================ APPLICATION LOG TAB */
const LOG_LEVEL_TONE: Record<LogLevel, "rose" | "amber" | "slate"> = {
  error: "rose", warn: "amber", info: "slate",
};
const LOG_SOURCE_LABEL: Record<LogSource, string> = {
  api: "API", client: "Browser", cron: "Scheduled job", email: "Email", push: "Push",
};

const LEVEL_FILTERS: { key: string; label: string }[] = [
  { key: "", label: "All levels" },
  { key: "error", label: "Errors" },
  { key: "warn", label: "Warnings" },
  { key: "info", label: "Info" },
];
const SOURCE_FILTERS: { key: string; label: string }[] = [
  { key: "", label: "All sources" },
  { key: "api", label: "API" },
  { key: "client", label: "Browser" },
  { key: "cron", label: "Scheduled job" },
  { key: "email", label: "Email" },
  { key: "push", label: "Push" },
];

/**
 * The diagnostic trail behind every error a user sees. Support flow: they quote the reference
 * from their screen ("req_7f3k9q"), you paste it into the search box, you get the stack.
 *
 * Filtering and paging are done by the SERVER here, unlike every other admin tab. Those fetch the
 * whole table and filter in the browser, which is fine for a few hundred owners and wrong for a
 * table that gains a row every time anything fails. Paging is keyset (`before=<created_at>`)
 * rather than offset, because this list grows at its head while you are reading it.
 */
function LogsTab() {
  const [rows, setRows] = useState<LogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [level, setLevel] = useState("");
  const [source, setSource] = useState("");
  const [query, setQuery] = useState("");
  // Applied search, separate from the input, so typing does not fire a request per keystroke.
  const [applied, setApplied] = useState("");
  const [nextBefore, setNextBefore] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);

  async function load(cursor: string | null = null) {
    const params = new URLSearchParams();
    if (level) params.set("level", level);
    if (source) params.set("source", source);
    if (applied) params.set("q", applied);
    if (cursor) params.set("before", cursor);

    try {
      cursor ? setLoadingMore(true) : setLoading(true);
      setError(null);
      const res = await rentMasterFetch<LogsResponse>(
        `/api/super-admin/logs?${params.toString()}`,
        { role: "admin" },
      );
      setRows((prev) => (cursor ? [...prev, ...res.data] : res.data));
      setHasMore(res.hasMore);
      setNextBefore(res.nextBefore);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }

  // Re-runs whenever a filter or the APPLIED search changes; `query` alone does not trigger it.
  useEffect(() => { void load(null); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [level, source, applied]);

  async function purge() {
    const ok = await confirmDialog({
      title: "Clear old log entries?",
      message: "Everything older than 30 days will be permanently deleted. Recent entries are kept.",
      confirmLabel: "Clear old entries",
      danger: true,
    });
    if (!ok) return;
    try {
      const res = await rentMasterFetch<{ message: string }>(
        "/api/super-admin/logs?olderThanDays=30",
        { method: "DELETE", role: "admin" },
      );
      toast.success(res.message);
      void load(null);
    } catch (e: any) { toast.error(e.message); }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Logs"
        subtitle="Every error the app has recorded, newest first. Search a reference to find the user's exact failure."
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-[220px] flex-1">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search message, route, email or reference…"
          />
        </div>
        <select
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          className="rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-fg"
        >
          {LEVEL_FILTERS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
        </select>
        <select
          value={source}
          onChange={(e) => setSource(e.target.value)}
          className="rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-fg"
        >
          {SOURCE_FILTERS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
        </select>
        <Button variant="ghost" icon={RefreshCw} onClick={() => setApplied(query.trim())}>
          Search
        </Button>
        <Button variant="ghost" icon={Trash2} onClick={purge}>Clear 30d+</Button>
      </div>

      {error && <Alert>{error}</Alert>}

      {loading ? (
        <Card className="flex items-center justify-center p-12"><Spinner /></Card>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="Nothing logged"
          hint="Errors will appear here as they happen. An empty log is good news."
        />
      ) : (
        <>
          <AdminDataTable
            rows={rows}
            rowKey={(r) => r.id}
            minWidth="min-w-[900px]"
            columns={[
              { key: "no", label: "#", className: "font-mono text-xs text-subtle", desktopOnly: true,
                cell: (r) => `#${r.log_no}` },
              { key: "message", label: "What happened", slot: "title",
                cell: (r) => (
                  <>
                    <span className="block max-w-[420px] truncate font-medium text-heading md:max-w-none">{r.message}</span>
                    <span className="flex flex-wrap items-center gap-2 text-xs font-normal text-subtle">
                      {r.method && <span className="font-mono">{r.method}</span>}
                      {r.route && <span className="truncate font-mono">{r.route}</span>}
                      {r.status != null && <span>{r.status}</span>}
                      {r.request_id && <span className="font-mono">{r.request_id}</span>}
                    </span>
                  </>
                ) },
              { key: "level", label: "Level", slot: "badge",
                cell: (r) => <Badge tone={LOG_LEVEL_TONE[r.level]}>{r.level}</Badge> },
              { key: "source", label: "Source", slot: "meta", className: "text-xs text-subtle",
                cell: (r) => LOG_SOURCE_LABEL[r.source] ?? r.source },
              { key: "who", label: "Who", className: "text-xs text-subtle",
                cell: (r) => (
                  <>
                    {r.user_email || r.user_id || "—"}
                    {r.user_role && <span className="block text-faint">{r.user_role}</span>}
                  </>
                ) },
              { key: "when", label: "When", slot: "meta",
                className: "whitespace-nowrap text-xs text-subtle",
                cell: (r) => formatDateTime(r.created_at) },
            ]}
            detail={(r) => (
              <div className="space-y-3">
                <div className="text-xs text-subtle">
                  {r.ip && <span className="mr-4">IP {r.ip}</span>}
                  {r.code && <span className="mr-4">Code {r.code}</span>}
                  {r.user_agent && <span className="break-all">{r.user_agent}</span>}
                </div>
                {r.detail && (
                  <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-xl bg-bg p-4 font-mono text-[11px] leading-relaxed text-subtle">
                    {r.detail}
                  </pre>
                )}
                {r.context && Object.keys(r.context).length > 0 && (
                  <pre className="overflow-auto rounded-xl bg-bg p-4 font-mono text-[11px] text-subtle">
                    {JSON.stringify(r.context, null, 2)}
                  </pre>
                )}
              </div>
            )}
          />

          {hasMore && (
            <div className="flex justify-center">
              <Button variant="ghost" loading={loadingMore} onClick={() => void load(nextBefore)}>
                Load older entries
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ============================================================ PLANS TAB */
function discountedPrice(t: SubscriptionTier) {
  const d = Number(t.discount_percent || 0);
  return d > 0 ? Number(t.price) * (1 - d / 100) : Number(t.price);
}

// How long a plan runs, for the "৳500 /month" suffix. A 'days' plan states its own length;
// 'custom' is the enterprise contact tier and has no billing period to show.
function tenureLabel(t: SubscriptionTier) {
  if (t.billing_interval === "days") {
    const n = Number(t.duration_days || 0);
    return n === 1 ? "day" : `${n} days`;
  }
  if (t.billing_interval === "year") return "year";
  if (t.billing_interval === "month") return "month";
  return t.billing_interval;
}

// Which plan new self-signed-up owners land on. Empty => free (no history row). Non-custom only.
function DefaultSignupPlanCard({ tiers }: { tiers: SubscriptionTier[] }) {
  const [tierId, setTierId] = useState("");
  const [saving, setSaving] = useState(false);
  const selectable = tiers.filter((t) => t.billing_interval !== "custom" && t.is_active !== false);

  useEffect(() => {
    (async () => {
      try {
        const res = await rentMasterFetch<{ data: { defaultSignupTier: { tierId: string } } }>("/api/super-admin/settings", { role: "admin" });
        setTierId(res.data?.defaultSignupTier?.tierId || "");
      } catch { /* keep default */ }
    })();
  }, []);

  async function save(next: string) {
    setTierId(next);
    try {
      setSaving(true);
      await rentMasterFetch("/api/super-admin/settings", {
        method: "PATCH", role: "admin", body: JSON.stringify({ tierId: next }),
      });
      toast.success("Default signup plan updated.");
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  return (
    <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><User className="h-5 w-5" /></div>
        <div>
          <div className="text-sm font-bold text-heading">Default plan for new signups</div>
          <p className="mt-0.5 text-xs text-muted">The plan a newly self-registered owner starts on. Leave as Free unless you&apos;re running a promotion.</p>
        </div>
      </div>
      <div className="sm:w-56">
        <Select value={tierId} onChange={(e) => save(e.target.value)} disabled={saving}>
          <option value="">Free (default)</option>
          {selectable.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </Select>
      </div>
    </Card>
  );
}

function PlansTab({
  tiers, onCreate, onEdit, onToggle, onDelete, isPending,
}: {
  tiers: SubscriptionTier[];
  onCreate: () => void; onEdit: (t: SubscriptionTier) => void;
  onToggle: (t: SubscriptionTier) => void; onDelete: (t: SubscriptionTier) => void;
  isPending: (key: string) => boolean;
}) {
  return (
    <div className="space-y-6">
      <PageHeader title="Subscription plans" subtitle="Create, edit, discount or deactivate the plans owners can subscribe to."
        action={<Button icon={Plus} onClick={onCreate}>New plan</Button>} />
      <DefaultSignupPlanCard tiers={tiers} />
      {tiers.length === 0 ? (
        <EmptyState icon={CreditCard} title="No plans configured" hint="Create your first subscription plan."
          action={<Button icon={Plus} onClick={onCreate}>New plan</Button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...tiers]
            .sort((a, b) => (a.billing_interval === "custom" ? 1 : 0) - (b.billing_interval === "custom" ? 1 : 0) || Number(a.price) - Number(b.price))
            .map((t) => {
            const inactive = t.is_active === false;
            const hidden = t.is_public === false;
            const oneTime = t.is_recurring === false;
            const disc = Number(t.discount_percent || 0);
            const isContact = t.billing_interval === "custom";
            return (
              <Card key={t.id} className={`flex flex-col gap-3 p-5 ${inactive ? "opacity-60" : ""}`}>
                <div className="flex items-start justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-warning/10 text-warning"><CreditCard className="h-5 w-5" /></div>
                  <div className="flex flex-wrap justify-end gap-1">
                    {disc > 0 && <Badge tone="emerald"><Percent className="mr-0.5 inline h-3 w-3" />{disc}% off</Badge>}
                    {/* Hidden is orthogonal to Inactive — a plan can be live but unlisted. */}
                    {hidden && <Badge tone="amber"><EyeOff className="mr-0.5 inline h-3 w-3" />Hidden</Badge>}
                    {oneTime && <Badge tone="cyan">One-time</Badge>}
                    <Badge tone={inactive ? "rose" : "slate"}>{inactive ? "Inactive" : "Active"}</Badge>
                  </div>
                </div>
                <div>
                  <h3 className="font-bold text-heading">{t.name}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{t.description}</p>
                </div>
                <div className="flex items-end justify-between border-t border-line/[0.06] pt-3">
                  <div className="text-xs text-subtle">
                    <div>Properties: {t.max_properties_allowed < 0 ? "Unlimited" : t.max_properties_allowed}</div>
                    <div>Tenants: {t.max_tenants_allowed < 0 ? "Unlimited" : t.max_tenants_allowed}</div>
                  </div>
                  <div className="text-right">
                    {isContact ? (
                      <span className="text-lg font-black text-accent">Contact us</span>
                    ) : (
                      <>
                        {disc > 0 ? (
                          <div>
                            <span className="mr-1 text-xs text-subtle line-through">{formatCurrency(t.price)}</span>
                            <span className="text-lg font-black text-warning">{formatCurrency(discountedPrice(t))}</span>
                          </div>
                        ) : (
                          <span className="text-lg font-black text-warning">{formatCurrency(t.price)}</span>
                        )}
                        <span className="text-xs text-subtle">/{tenureLabel(t)}</span>
                      </>
                    )}
                  </div>
                </div>
                {/* Modules bundled with this plan — everyone on it gets them with no individual grant. */}
                {addonsOnTier(t).length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {PLAN_ADDONS.filter((a) => addonsOnTier(t).includes(a.key)).map((a) => (
                      <Badge key={a.key} tone="cyan">{a.label}</Badge>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" icon={Pencil} onClick={() => onEdit(t)} className="flex-1">Edit</Button>
                  <Button size="sm" variant="secondary" icon={Power} onClick={() => onToggle(t)} className="flex-1"
                    loading={isPending(`tier:${t.id}`)}>
                    {inactive ? "Activate" : "Deactivate"}
                  </Button>
                  <IconBtn title="Delete" tone="rose" icon={Trash2} onClick={() => onDelete(t)}
                    loading={isPending(`tier:${t.id}`)} />
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============================================================ TIER MODAL */

// Icons live here rather than in lib/addons.ts so that file stays free of presentation imports.
const ADDON_ICONS: Record<AddonKey, React.ReactNode> = {
  staff: <HardHat className="h-4 w-4 text-subtle" />,
  accounts: <Wallet className="h-4 w-4 text-subtle" />,
};

function TierModal({
  state, onClose, onSaved,
}: {
  state: { mode: "create" | "edit"; tier?: SubscriptionTier } | null;
  onClose: () => void; onSaved: () => void;
}) {
  const empty = { id: "", name: "", description: "", price: "0", billing_interval: "month", durationDays: "7", maxProperties: "-1", maxTenants: "-1", discountPercent: "0" };
  const [form, setForm] = useState(empty);
  // Listed to owners by default. Unticking keeps the plan fully usable but assign-only.
  const [isPublic, setIsPublic] = useState(true);
  // Renewable by default. Unticking makes it one-time — a trial.
  const [isRecurring, setIsRecurring] = useState(true);
  const [addons, setAddons] = useState<AddonKey[]>([]);
  // UI-only master switch: there is no "allows add-ons" column, and none is needed — the plan
  // simply bundles zero modules. Kept as its own bit of state so unticking it doesn't lose the
  // selection while the admin is still deciding.
  const [addonsOn, setAddonsOn] = useState(false);
  const [saving, setSaving] = useState(false);
  const isEdit = state?.mode === "edit";
  const isCustomDays = form.billing_interval === "days";
  // The Free baseline doubles as the fallback for owners with no plan at all, so it can never
  // bundle a paid module. The API rejects it too — this just explains why up front.
  const editingFreeTier = (isEdit ? state?.tier?.id : form.id.trim().toLowerCase()) === FREE_TIER_ID;

  useEffect(() => {
    if (!state) return;
    if (state.mode === "edit" && state.tier) {
      const t = state.tier;
      setForm({
        id: t.id, name: t.name, description: t.description || "",
        price: String(t.price), billing_interval: t.billing_interval,
        durationDays: String(t.duration_days ?? 7),
        maxProperties: String(t.max_properties_allowed), maxTenants: String(t.max_tenants_allowed),
        discountPercent: String(t.discount_percent ?? 0),
      });
      const current = addonsOnTier(t);
      setAddons(current);
      setAddonsOn(current.length > 0);
      setIsPublic(t.is_public !== false);
      setIsRecurring(t.is_recurring !== false);
    } else {
      setForm(empty);
      setAddons([]);
      setAddonsOn(false);
      setIsPublic(true);
      setIsRecurring(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const toggleAddon = (key: AddonKey) =>
    setAddons((xs) => (xs.includes(key) ? xs.filter((k) => k !== key) : [...xs, key]));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (isCustomDays && !(Number(form.durationDays) > 0)) {
      toast.error("Enter how many days a custom-length plan runs for.");
      return;
    }
    // Master switch off (or the Free tier) means the plan bundles nothing, whatever is ticked.
    const selectedAddons = addonsOn && !editingFreeTier ? addons : [];

    const send = (confirmAddonRemoval = false) => {
      const payload = {
        name: form.name, description: form.description, price: form.price,
        billing_interval: form.billing_interval,
        // The server clears duration_days for any non-'days' interval, so sending it
        // unconditionally is safe and keeps the payload shape stable.
        durationDays: isCustomDays ? form.durationDays : null,
        maxProperties: form.maxProperties,
        maxTenants: form.maxTenants, discountPercent: form.discountPercent,
        isPublic,
        isRecurring,
        addons: selectedAddons,
        ...(confirmAddonRemoval ? { confirmAddonRemoval: true } : {}),
      };
      return isEdit && state?.tier
        ? rentMasterFetch(`/api/super-admin/tiers/${state.tier.id}`, { method: "PATCH", role: "admin", body: JSON.stringify(payload) })
        : rentMasterFetch("/api/super-admin/tiers", { method: "POST", role: "admin", body: JSON.stringify({ ...payload, id: form.id }) });
    };

    try {
      setSaving(true);
      try {
        await send();
      } catch (e: any) {
        // Taking a module off a plan removes it from everyone on that plan straight away, so
        // the server refuses once and tells us who loses access. Confirm, then repeat.
        if (e?.code !== "ADDON_REMOVAL_AFFECTS_OWNERS") throw e;
        const proceed = await confirmDialog({
          title: "Remove module access?",
          message: `${e.message} They keep access only if you have granted them the module individually.`,
          confirmLabel: "Remove anyway",
          danger: true,
        });
        if (!proceed) return;
        await send(true);
      }
      onSaved(); onClose();
      toast.success(isEdit ? "Plan updated." : "Plan created.");
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  return (
    <Modal open={!!state} onClose={onClose} size="lg" title={isEdit ? "Edit plan" : "New plan"}
      subtitle={isEdit ? state?.tier?.id : "Configure a new subscription tier."}>
      <form onSubmit={submit} className="space-y-4">
        {!isEdit && (
          <Field label="Plan ID" required hint="Lowercase key, e.g. premium_yearly">
            <TextInput required value={form.id} onChange={(e) => setForm({ ...form, id: e.target.value })} />
          </Field>
        )}
        <Field label="Name" required>
          <TextInput required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Description">
          <TextArea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Price (৳)" required>
            <TextInput required type="number" min="0" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
          </Field>
          <Field label="Billing interval">
            <Select value={form.billing_interval} onChange={(e) => setForm({ ...form, billing_interval: e.target.value })}>
              <option value="month">Monthly</option>
              <option value="year">Yearly</option>
              <option value="days">Custom length (days)</option>
              <option value="custom">Contact us (enterprise)</option>
            </Select>
          </Field>
        </div>
        {isCustomDays && (
          <Field label="Plan length (days)" required hint="e.g. 7 for a one-week plan. The plan expires this many days after it is activated.">
            <TextInput required type="number" min="1" max="3650" value={form.durationDays}
              onChange={(e) => setForm({ ...form, durationDays: e.target.value })} />
          </Field>
        )}
        <div className="grid grid-cols-2 gap-4">
          <Field label="Max properties" hint="-1 = unlimited">
            <TextInput type="number" value={form.maxProperties} onChange={(e) => setForm({ ...form, maxProperties: e.target.value })} />
          </Field>
          <Field label="Max tenants" hint="-1 = unlimited">
            <TextInput type="number" value={form.maxTenants} onChange={(e) => setForm({ ...form, maxTenants: e.target.value })} />
          </Field>
        </div>
        <Field label="Discount (%)" hint="Applied to the displayed price when > 0.">
          <TextInput type="number" min="0" max="100" value={form.discountPercent} onChange={(e) => setForm({ ...form, discountPercent: e.target.value })} />
        </Field>

        {/* Who can get this plan. Distinct from Deactivate, which retires it for everyone. */}
        <div className="rounded-xl border border-line/[0.08] bg-overlay/[0.02] p-4">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-fg">
            <input type="checkbox" checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="h-4 w-4 accent-[rgb(var(--primary))]" />
            List this plan to owners
          </label>
          <p className="mt-1 text-xs text-subtle">
            {isPublic
              ? "Owners can see this plan and choose it themselves."
              : "Hidden: owners can't see or choose this plan — you assign it from their account page. Anyone already on it keeps seeing it so they can renew."}
          </p>

          <label className="mt-3 flex cursor-pointer items-center gap-2 border-t border-line/[0.06] pt-3 text-sm font-semibold text-fg">
            <input type="checkbox" checked={isRecurring}
              onChange={(e) => setIsRecurring(e.target.checked)}
              className="h-4 w-4 accent-[rgb(var(--primary))]" />
            Owners can renew this plan
          </label>
          <p className="mt-1 text-xs text-subtle">
            {isRecurring
              ? "Owners can take this plan again whenever they like."
              : "One-time: an owner can take this plan once — use it for a trial. When it ends they drop to the free plan and must choose a different one. You can still re-assign it yourself."}
          </p>
        </div>

        {/* Add-on modules bundled with this plan. Anyone on the plan gets them straight away,
            with no per-owner grant needed. */}
        <div className="rounded-xl border border-line/[0.08] bg-overlay/[0.02] p-4">
          {editingFreeTier ? (
            <div className="text-sm text-muted">
              <div className="font-semibold text-fg">Add-on modules</div>
              <p className="mt-1 text-xs">
                The Free plan can&apos;t include paid modules — it&apos;s also what owners with no plan
                fall back to, so anything bundled here would reach all of them. Grant modules to
                individual owners from their account page instead.
              </p>
            </div>
          ) : (
            <>
              <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-fg">
                <input type="checkbox" checked={addonsOn}
                  onChange={(e) => setAddonsOn(e.target.checked)}
                  className="h-4 w-4 accent-[rgb(var(--primary))]" />
                This plan includes add-on modules
              </label>
              <p className="mt-1 text-xs text-subtle">
                Owners on this plan get these without needing an individual grant.
              </p>
              {addonsOn && (
                <div className="mt-3 space-y-2 border-t border-line/[0.06] pt-3">
                  {PLAN_ADDONS.map((a) => (
                    <label key={a.key} className="flex cursor-pointer items-center gap-2 text-sm text-fg">
                      <input type="checkbox" checked={addons.includes(a.key)}
                        onChange={() => toggleAddon(a.key)}
                        className="h-4 w-4 accent-[rgb(var(--primary))]" />
                      {ADDON_ICONS[a.key]}
                      {a.label}
                    </label>
                  ))}
                  {addons.length === 0 && (
                    <p className="text-xs text-warning">Pick at least one module, or untick the box above.</p>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        <Button type="submit" loading={saving} className="w-full">{isEdit ? "Save changes" : "Create plan"}</Button>
      </form>
    </Modal>
  );
}

/* ============================================================ ADMIN SETTINGS TAB */
function AdminSettingsTab() {
  return (
    <div className="space-y-8">
      <PageHeader title="Settings" subtitle="Platform controls and this device's preferences." />
      <OwnerProfileCard />
      <MaintenanceCard />
      <LegalDocsCard />
      <BrevoConfigCard />
      <AnalyticsConfigCard />
      <FontConfigCard />
      {/* NB: AppSettingsCard is this DEVICE's push/update preferences — despite the name it
          has nothing to do with the app_settings table the two cards above write to. */}
      <AppSettingsCard />
    </div>
  );
}

/**
 * Brevo transactional email. Connecting an account here is what makes the app send mail at all —
 * before this it sent none, and password recovery leaned on Supabase's built-in sender.
 *
 * THE API KEY IS WRITE-ONLY. The GET route returns `xkeysib-…4f2a` and a boolean, never the key,
 * so the field below shows a preview as its placeholder and sends "" to mean "leave it alone".
 * That is the one thing to keep in mind if this card is ever edited: an empty key field is not a
 * request to clear the key.
 */
interface BrevoConfigView {
  enabled: boolean;
  senderEmail: string;
  senderName: string;
  replyTo: string;
  hasApiKey: boolean;
  apiKeyPreview: string;
  encryptionReady: boolean;
}

function BrevoConfigCard() {
  const [cfg, setCfg] = useState<BrevoConfigView | null>(null);
  const [apiKey, setApiKey] = useState("");     // always starts blank — see above
  const [senderEmail, setSenderEmail] = useState("");
  const [senderName, setSenderName] = useState("");
  const [replyTo, setReplyTo] = useState("");
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testTo, setTestTo] = useState("");

  function adopt(d: BrevoConfigView) {
    setCfg(d);
    setSenderEmail(d.senderEmail || "");
    setSenderName(d.senderName || "");
    setReplyTo(d.replyTo || "");
    setEnabled(!!d.enabled);
    setApiKey("");
  }

  useEffect(() => {
    (async () => {
      try {
        const res = await rentMasterFetch<{ data: BrevoConfigView }>(
          "/api/super-admin/brevo-config", { role: "admin" });
        adopt(res.data);
      } catch { /* leave the defaults — the form still saves */ }
      finally { setLoading(false); }
    })();
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await rentMasterFetch<{ data: BrevoConfigView; message: string }>(
        "/api/super-admin/brevo-config",
        {
          method: "PUT", role: "admin",
          body: JSON.stringify({ apiKey, senderEmail, senderName, replyTo, enabled }),
        },
      );
      adopt(res.data);
      toast.success(res.message);
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  async function sendTest() {
    const to = testTo.trim();
    const parsed = validateEmail(to, { required: true });
    if (!parsed.ok) { toast.error(parsed.error!); return; }
    try {
      setTesting(true);
      const res = await rentMasterFetch<{ message: string }>(
        "/api/super-admin/brevo-config",
        { method: "POST", role: "admin", body: JSON.stringify({ to }) },
      );
      toast.success(res.message);
    } catch (e: any) { toast.error(e.message); }
    finally { setTesting(false); }
  }

  if (loading) return <Card className="flex items-center justify-center p-8"><Spinner /></Card>;

  return (
    <Card className="p-6">
      <h3 className="text-sm font-bold text-fg">Email (Brevo)</h3>
      <p className="mt-1 text-xs text-subtle">
        Connect a Brevo account to send account-creation, password-change and password-reset
        emails. While this is off, password resets fall back to Supabase's built-in sender and no
        other email is sent at all.
      </p>

      {cfg && !cfg.encryptionReady && (
        <div className="mt-4">
          <Alert>
            NID_ENCRYPTION_KEY is not set on the server, so an API key cannot be stored securely.
            Set it in the backend environment before connecting Brevo.
          </Alert>
        </div>
      )}

      <form onSubmit={save} className="mt-4 max-w-lg space-y-4">
        <Field
          label="API key"
          hint={cfg?.hasApiKey
            ? "A key is stored. Leave this blank to keep it, or paste a new one to replace it."
            : "From Brevo → SMTP & API → API keys. Starts with xkeysib-."}
        >
          <TextInput
            type="password"
            value={apiKey}
            placeholder={cfg?.hasApiKey ? cfg.apiKeyPreview : "xkeysib-…"}
            onChange={(e) => setApiKey(e.target.value)}
            autoComplete="off"
          />
        </Field>

        <Field label="Sender email" hint="Must be a verified sender on your Brevo account, or every send is rejected.">
          <TextInput
            value={senderEmail}
            placeholder="no-reply@bari360.space"
            onChange={(e) => setSenderEmail(e.target.value)}
          />
        </Field>

        <Field label="Sender name" hint="The name recipients see in their inbox.">
          <TextInput value={senderName} placeholder="Bari360" onChange={(e) => setSenderName(e.target.value)} />
        </Field>

        <Field label="Reply-to address" hint="Optional. Where replies go if it isn't the sender address.">
          <TextInput value={replyTo} placeholder="support@bari360.space" onChange={(e) => setReplyTo(e.target.value)} />
        </Field>

        <label className="flex items-center gap-2 text-sm text-fg">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="h-4 w-4 accent-[rgb(var(--primary))]"
          />
          Send emails through Brevo
        </label>

        <Button type="submit" loading={saving} icon={Mail}>Save email settings</Button>
      </form>

      {cfg?.hasApiKey && (
        <div className="mt-6 border-t border-line/[0.08] pt-5">
          <p className="text-xs text-subtle">
            Send a test message. This is the only way to find out whether your sender address is
            actually verified — Brevo accepts the settings and rejects the send.
          </p>
          <div className="mt-3 flex max-w-lg flex-wrap items-center gap-2">
            <div className="min-w-[220px] flex-1">
              <TextInput
                value={testTo}
                placeholder="you@example.com"
                onChange={(e) => setTestTo(e.target.value)}
              />
            </div>
            <Button variant="ghost" loading={testing} onClick={sendTest}>Send test</Button>
          </div>
        </div>
      )}
    </Card>
  );
}

/**
 * Google Analytics wiring, so the IDs can be changed without a redeploy. The public
 * /api/app/analytics-config route serves these to every client, and components/analytics-gate.tsx
 * loads the Google tag when a surface is enabled.
 *
 * IDs only — there is deliberately no "paste your snippet" box. Arbitrary script stored here
 * would be injected into every page of the app for whoever holds the admin account.
 */
function AnalyticsConfigCard() {
  const [ga, setGa] = useState("");
  const [gtm, setGtm] = useState("");
  const [web, setWeb] = useState(false);
  const [app, setApp] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await rentMasterFetch<{ data: {
          gaMeasurementId: string; gtmContainerId: string; enabledWeb: boolean; enabledApp: boolean;
        } }>("/api/super-admin/analytics-config", { role: "admin" });
        setGa(res.data.gaMeasurementId || "");
        setGtm(res.data.gtmContainerId || "");
        setWeb(!!res.data.enabledWeb);
        setApp(!!res.data.enabledApp);
      } catch { /* leave the defaults — the form still saves */ }
      finally { setLoading(false); }
    })();
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await rentMasterFetch<{ message: string }>("/api/super-admin/analytics-config", {
        method: "PUT", role: "admin",
        body: JSON.stringify({ gaMeasurementId: ga, gtmContainerId: gtm, enabledWeb: web, enabledApp: app }),
      });
      toast.success(res.message);
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  if (loading) return <Card className="flex items-center justify-center p-8"><Spinner /></Card>;

  return (
    <Card className="p-6">
      <h3 className="text-sm font-bold text-fg">Google Analytics</h3>
      <p className="mt-1 text-xs text-subtle">
        Paste the IDs from your Google Analytics or Tag Manager account. Changes apply on the
        next page load — no redeploy needed.
      </p>
      <form onSubmit={save} className="mt-4 max-w-lg space-y-4">
        <Field label="GA4 measurement ID" hint="Looks like G-XXXXXXXXXX. Leave blank to turn GA4 off.">
          <TextInput value={ga} placeholder="G-XXXXXXXXXX"
            onChange={(e) => setGa(e.target.value.toUpperCase())} />
        </Field>
        <Field label="Tag Manager container ID" hint="Looks like GTM-XXXXXXX. Optional.">
          <TextInput value={gtm} placeholder="GTM-XXXXXXX"
            onChange={(e) => setGtm(e.target.value.toUpperCase())} />
        </Field>
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm text-fg">
            <input type="checkbox" checked={web} onChange={(e) => setWeb(e.target.checked)}
              className="h-4 w-4 accent-[rgb(var(--primary))]" />
            Track the website / installed PWA
          </label>
          <label className="flex items-center gap-2 text-sm text-fg">
            <input type="checkbox" checked={app} onChange={(e) => setApp(e.target.checked)}
              className="h-4 w-4 accent-[rgb(var(--primary))]" />
            Track inside the Android app
          </label>
        </div>
        <Button type="submit" loading={saving} icon={BarChart3}>Save analytics settings</Button>
      </form>
    </Card>
  );
}

/* ------------------------------------------------------------ SYSTEM FONTS */

/**
 * The typeface the whole app renders in, for both scripts, changeable without a redeploy.
 *
 * TWO SLOTS, not one. `body` drives Tailwind's font-sans, which sits on <body> and therefore
 * reaches every screen; `heading` drives font-display, which is what banner titles, metric
 * values and hub-tile labels use. Parameterising only the first would have left the largest
 * text in the app unmoved when the admin changed the font, which reads as a broken feature.
 *
 * EACH SLOT HAS AN ENGLISH FACE AND A BANGLA FACE, and they are not alternatives — they are
 * both in the same stack at the same time. Bengali codepoints do not exist in Latin faces, so
 * the browser falls through to the Bangla one per glyph on its own. That is why there is no
 * rule here tied to the language toggle, and it is the only arrangement that renders a MIXED
 * string correctly. This app is full of them: every money figure is ৳ (which is Bengali,
 * U+09F3) followed by Western digits, in both languages.
 */
function FontConfigCard() {
  const [config, setConfig] = useState<FontConfigView>(EMPTY_FONT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await rentMasterFetch<{ data: FontConfigView }>("/api/super-admin/font-config", { role: "admin" });
        if (res.data) setConfig({ ...EMPTY_FONT_CONFIG, ...res.data });
      } catch { /* keep the defaults — the form still saves */ }
      finally { setLoading(false); }
    })();
  }, []);

  function patchSlot(which: "body" | "heading", patch: Partial<FontSlotView>) {
    setConfig((c) => ({ ...c, [which]: { ...c[which], ...patch } }));
  }

  async function save() {
    try {
      setSaving(true);
      const res = await rentMasterFetch<{ data: FontConfigView; message: string }>(
        "/api/super-admin/font-config",
        { method: "PUT", role: "admin", body: JSON.stringify({ body: config.body, heading: config.heading }) },
      );
      setConfig(res.data);
      // Apply it to this device immediately. Without this the admin saves, sees nothing change,
      // and reasonably concludes it did not work — the gate only refetches on a fresh load.
      applyFontsOnThisDevice(res.data);
      toast.success(res.message);
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  async function reset() {
    const ok = await confirmDialog({
      title: "Reset fonts?",
      message: "Everyone goes back to the typeface the app shipped with. Any uploaded font file stays in storage.",
      confirmLabel: "Reset",
    });
    if (!ok) return;
    try {
      setSaving(true);
      const res = await rentMasterFetch<{ data: FontConfigView; message: string }>(
        "/api/super-admin/font-config",
        { method: "PUT", role: "admin", body: JSON.stringify(EMPTY_FONT_CONFIG) },
      );
      setConfig(res.data);
      applyFontsOnThisDevice(res.data);
      toast.success("Fonts reset to the built-in typeface.");
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  if (loading) return <Card className="flex items-center justify-center p-8"><Spinner /></Card>;

  return (
    <Card className="p-6">
      <h3 className="flex items-center gap-2 text-sm font-bold text-fg"><Type className="h-4 w-4" />System fonts</h3>
      <p className="mt-1 text-xs text-subtle">
        The typeface everyone sees, in both languages. Changes apply on each person&apos;s next app
        open — no redeploy. Leave a box on &ldquo;Built-in&rdquo; to keep what the app ships with.
      </p>

      <div className="mt-5 space-y-6">
        <FontSlotEditor
          which="body"
          heading="Body text"
          blurb="Everything on every screen: tables, forms, buttons, labels."
          slot={config.body}
          onChange={(patch) => patchSlot("body", patch)}
        />
        <div className="h-px bg-line/[0.08]" />
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted">Headings &amp; figures</h4>
              <p className="mt-0.5 text-[11px] text-subtle">Banner titles, the big numbers on tiles, hub labels.</p>
            </div>
            <Button
              variant="ghost" size="sm"
              onClick={() => setConfig((c) => ({ ...c, heading: { ...c.body } }))}
            >
              Use the body font here too
            </Button>
          </div>
          <div className="mt-3">
            <FontSlotEditor
              which="heading"
              slot={config.heading}
              onChange={(patch) => patchSlot("heading", patch)}
            />
          </div>
        </div>
      </div>

      <p className="mt-6 text-[11px] text-subtle">
        Receipts, printed sheets and PDFs keep their own fixed fonts. Those are separate documents
        built for a printer, not app screens, and a web font is not guaranteed to have loaded by the
        time one is drawn.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button loading={saving} onClick={save} icon={Type}>Save fonts</Button>
        <Button variant="ghost" onClick={reset} disabled={saving}>Reset to built-in</Button>
      </div>
    </Card>
  );
}

/**
 * One slot: an English face, a Bangla face, and optionally a custom file for either.
 *
 * The preview is not decoration. Two faces sharing one line will not share a baseline or an
 * x-height, and the sample below is deliberately the worst case in this app — a ৳ figure,
 * where the symbol comes from the Bangla face and the digits beside it from the Latin one.
 * Seeing that before saving is the whole point.
 */
function FontSlotEditor({
  which, heading, blurb, slot, onChange,
}: {
  which: "body" | "heading";
  heading?: string;
  blurb?: string;
  slot: FontSlotView;
  onChange: (patch: Partial<FontSlotView>) => void;
}) {
  const stack = buildStack(slot, which);

  return (
    <div className="space-y-4">
      {heading && (
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-muted">{heading}</h4>
          {blurb && <p className="mt-0.5 text-[11px] text-subtle">{blurb}</p>}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="English face" hint="Used for Latin letters, numbers and punctuation.">
          <Select
            value={slot.latinId}
            onChange={(e) => onChange({ latinId: e.target.value })}
          >
            <option value="">Built-in (system default)</option>
            {LATIN_FONTS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}{f.hasBlack ? "" : " — no 900 weight"}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Bangla face" hint="Also draws ৳ on every amount, in both languages.">
          <Select
            value={slot.banglaId}
            onChange={(e) => onChange({ banglaId: e.target.value })}
          >
            <option value="">Built-in (the device&apos;s own Bangla font)</option>
            {BANGLA_FONTS.map((f) => (
              // Disabled, not hidden: "Shadhinata 2.0 — font file not installed" tells whoever
              // asked for it where it went. Silently omitting it would read as a missing feature.
              <option key={f.id} value={f.id} disabled={f.unavailable}>
                {f.name}
                {f.unavailable ? " — font file not installed" : f.hasBlack ? "" : " — no 900 weight"}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="rounded-xl border border-line/[0.1] bg-surface-2 px-4 py-3">
        <p className="text-[10px] font-bold uppercase tracking-wider text-faint">Preview</p>
        <p className="mt-1.5 text-lg font-bold text-heading" style={{ fontFamily: stack || undefined }}>
          Bari360 · ভাড়া মাস্টার · ৳12,500
        </p>
        <p className="mt-0.5 text-sm text-fg" style={{ fontFamily: stack || undefined }}>
          Rent due today · আজ ভাড়া দেওয়ার শেষ দিন
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <CustomFontPicker
          label="Custom English font"
          value={slot.customLatin}
          onChange={(customLatin) => onChange({ customLatin })}
        />
        <CustomFontPicker
          label="Custom Bangla font"
          value={slot.customBangla}
          onChange={(customBangla) => onChange({ customBangla })}
        />
      </div>
    </div>
  );
}

/**
 * Upload a font file, or paste a link to one. Either way it ends up as a URL.
 *
 * THE TEST BUTTON IS NOT OPTIONAL, and it is the reason this is a component rather than two
 * text inputs. A cross-origin font whose host sends no Access-Control-Allow-Origin fails
 * SILENTLY: the browser simply moves to the next family in the stack, and the admin sees the
 * old font with no error anywhere. No server-side check can find this — a fetch from our
 * server does not enforce CORS, only a browser does. So the browser has to be the one to try
 * it, here, before it can be saved. FontFace.load() rejects on CORS, on a 404, and on a file
 * that is not a font.
 */
function CustomFontPicker({
  label, value, onChange,
}: {
  label: string;
  value: CustomFontView | null;
  onChange: (v: CustomFontView | null) => void;
}) {
  const [url, setUrl] = useState(value?.url ?? "");
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<"idle" | "ok" | "bad">(value ? "ok" : "idle");

  // A URL that has not been proven to load must not be saveable, so editing resets the proof.
  function edit(next: string) {
    setUrl(next);
    setState("idle");
    if (value) onChange(null);
  }

  async function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-picking the same file
    if (!file) return;
    try {
      setBusy(true);
      // Our own bucket, so CORS is already right — but it still goes through the same test
      // below rather than being trusted, because a truncated upload looks fine until it renders.
      const uploaded = await uploadFile(file, { role: "owner", folder: "fonts" });
      setUrl(uploaded);
      setState("idle");
      await verify(uploaded, file.name);
    } catch (err: any) { toast.error(err.message); }
    finally { setBusy(false); }
  }

  async function verify(candidate: string, originalName?: string) {
    const trimmed = candidate.trim();
    if (!isSafeFontUrl(trimmed)) {
      setState("bad");
      toast.error("That must be an https link ending in .woff2, .woff, .ttf or .otf, with no spaces or quotes.");
      return;
    }
    const format = fontFormatFor(trimmed);
    if (!format) { setState("bad"); return; }

    try {
      setBusy(true);
      // Loaded under a throwaway family name so a failed test cannot leave anything behind.
      const probe = new FontFace("Bari360 Font Probe", `url("${trimmed}")`);
      await probe.load();
      setState("ok");
      onChange({ url: trimmed, format, originalName: originalName ?? value?.originalName ?? "" });
      toast.success("Font loads correctly.");
    } catch {
      setState("bad");
      onChange(null);
      toast.error("That font would not load. The file may be missing, not a font, or its host may not allow other sites to use it.");
    } finally { setBusy(false); }
  }

  return (
    <Field
      label={label}
      hint={
        state === "ok" ? "Tested and working — it overrides the picker above."
          : state === "bad" ? "Not usable. Fix the link, or test again."
          : "Optional. Upload a file or paste a link, then test it."
      }
    >
      <div className="space-y-2">
        <TextInput
          value={url}
          placeholder="https://example.com/my-font.woff2"
          onChange={(e) => edit(e.target.value)}
        />
        <div className="flex flex-wrap items-center gap-2">
          <label className={cn(
            "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line/[0.12] bg-overlay/[0.06] px-3 py-1.5 text-xs font-semibold text-fg hover:bg-overlay/[0.1]",
            busy && "pointer-events-none opacity-50",
          )}>
            {busy ? <Spinner className="h-3.5 w-3.5" /> : <Upload className="h-3.5 w-3.5" />}
            Upload file
            <input type="file" className="hidden" accept=".woff2,.woff,.ttf,.otf" onChange={onPickFile} />
          </label>
          <Button variant="ghost" size="sm" disabled={busy || !url.trim()} onClick={() => verify(url)}>
            Test this font
          </Button>
          {state === "ok" && <Check className="h-4 w-4 text-success" />}
          {state === "bad" && <X className="h-4 w-4 text-danger" />}
          {value && (
            <Button variant="ghost" size="sm" onClick={() => { setUrl(""); setState("idle"); onChange(null); }}>
              Remove
            </Button>
          )}
        </div>
      </div>
    </Field>
  );
}

/**
 * System maintenance window. While it is on, every owner and tenant gets a blocking modal on
 * app open (components/maintenance-gate.tsx). The admin is never blocked — otherwise turning
 * it back off would need a database edit.
 */
/* ============================================================ BANNERS TAB */
// Login banners and app-open announcements live in their own top-level Banners menu, as two
// sub-tabs of one tabular manager. Both keep their own endpoint, upload folder and copy; both
// share PopupListEditor so the table, placement rules and two-image upload behave identically.
function BannersTab() {
  const [which, setWhich] = useState<"login" | "announcement">("login");
  return (
    <div className="space-y-4">
      <PageHeader title="Banners" subtitle="Login banners and in-app announcements — manage both from one place." />
      <div className="flex gap-1 rounded-xl bg-overlay/[0.04] p-1 w-fit">
        {(["login", "announcement"] as const).map((k) => (
          <button key={k} type="button" onClick={() => setWhich(k)}
            className={
              "flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition " +
              (which === k ? "bg-primary text-btn-ink shadow-sm" : "text-muted hover:text-fg")
            }>
            {k === "login" ? <LogIn className="h-4 w-4" /> : <Megaphone className="h-4 w-4" />}
            {k === "login" ? "Login banners" : "Announcements"}
          </button>
        ))}
      </div>
      {/* Keep both mounted so unsaved edits survive switching between the two lists. */}
      <div className={which === "login" ? "" : "hidden"}><LoginPopupCard /></div>
      <div className={which === "announcement" ? "" : "hidden"}><AnnouncementCard /></div>
    </div>
  );
}

function AnnouncementCard() {
  return (
    <PopupListEditor
      endpoint="/api/super-admin/announcement"
      uploadFolder="announcements"
      icon={Megaphone}
      heading="Announcements"
      blurb="Owners and tenants see these every time they open the app, until you hide them. Choose Both, Mobile only or Desktop only; wide (16:9) and portrait (9:16) images load fast on each screen. You never see them — use Preview."
      saveLabel="Save announcements"
      titlePlaceholder={{ en: "e.g. Eid holiday support hours", bn: "যেমন: ঈদের ছুটিতে সহায়তার সময়" }}
      bodyPlaceholder={{ en: "What you want everyone to know.", bn: "যা সবাইকে জানাতে চান।" }}
    />
  );
}

function LoginPopupCard() {
  return (
    <PopupListEditor
      endpoint="/api/super-admin/login-popup"
      uploadFolder="login-popup"
      icon={LogIn}
      heading="Login banners"
      blurb="Shown on the sign-in screen every time it is opened, on the devices you choose. Signed-in users never see them. Upload a wide image for desktop and a 9:16 portrait for phones."
      saveLabel="Save banners"
      titlePlaceholder={{ en: "e.g. Manage your rent in one place", bn: "যেমন: এক জায়গায় ভাড়ার হিসাব" }}
      bodyPlaceholder={{ en: "What you want visitors to know.", bn: "দর্শনার্থীদের যা জানাতে চান।" }}
    />
  );
}

/* ------------------------------------------------------------ LEGAL DOCUMENTS */

// Edit the Terms and the Privacy Policy without a developer, a build step and a deploy.
//
// WHAT IS SAVED IS AN OVERRIDE. The authored markdown in ../legal/ is compiled into the app and
// remains the built-in fallback: no saved row means "the compiled text is what the public sees",
// and Revert puts it back.
//
// THE EDITOR IS PRE-FILLED with that built-in text (content/legal/source.ts — the raw markdown,
// emitted alongside the parsed generated.ts, because the parser has no inverse and the source
// cannot be recovered from blocks). An empty box was the original design and it was unusable:
// these are 25,000-word documents, so "edit one sentence" meant retyping all of them.
//
// The cost of pre-filling is that "never edited" and "edited to exactly the same words" stop
// being distinguishable by looking at the box, and a save of identical text would silently
// freeze a snapshot that no longer tracks the .md files. Two things hold that line instead:
// the Built-in / Edited badge reads the DATABASE rather than the textarea, and Publish is
// disabled while the draft still matches the built-in text byte for byte.
//
// The preview renders through the real LegalDocument component and the real parser, so what the
// admin approves is literally what /terms will show. Same reasoning as AnnouncementCard importing
// AnnouncementModal from the runtime component.
//
// ⚠️ The EFFECTIVE DATE is not decoration. It is written to app_settings.terms_version, which is
// what /api/app/terms-version serves and what every terms_acceptances row records. Until this
// card existed nothing in either repo wrote that key. Whether a change is material enough to
// warrant a new edition is a judgement, so it is a field the admin sets rather than an automatic
// stamp: a typo fix should be able to keep the old date.
const LEGAL_EDITOR_DOCS = [
  { doc: "terms" as const, lang: "en" as const, label: "Terms — English", key: "termsEn" as const },
  { doc: "terms" as const, lang: "bn" as const, label: "Terms — Bangla", key: "termsBn" as const },
  { doc: "privacy" as const, lang: "en" as const, label: "Privacy — English", key: "privacyEn" as const },
  { doc: "privacy" as const, lang: "bn" as const, label: "Privacy — Bangla", key: "privacyBn" as const },
  // About us is informational, not binding. It rides this editor because it is the same problem —
  // a long bilingual document that must be editable without a deploy — but the Effective date
  // above does NOT govern it, and nothing consents to it.
  { doc: "about" as const, lang: "en" as const, label: "About — English", key: "aboutEn" as const },
  { doc: "about" as const, lang: "bn" as const, label: "About — Bangla", key: "aboutBn" as const },
];

function LegalDocsCard() {
  const [saved, setSaved] = useState<Record<string, { markdown: string | null; updatedAt: string }>>({});
  const [termsVersion, setTermsVersion] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [which, setWhich] = useState(0);
  const [draft, setDraft] = useState("");
  const [builtIn, setBuiltIn] = useState<Record<string, string>>({});
  const [previewing, setPreviewing] = useState(false);

  const active = LEGAL_EDITOR_DOCS[which];
  const settingsKey = `${active.doc}_${active.lang}`;

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await rentMasterFetch<{
        data: { docs: Record<string, { markdown: string | null; updatedAt: string }>; termsVersion: string };
      }>("/api/super-admin/legal", { role: "admin" });
      setSaved(res.data?.docs || {});
      setTermsVersion(res.data?.termsVersion || "");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);
  // Dynamic so 150 KB of legal prose stays out of this page's first chunk — the console is
  // opened many times a day and this card is read a handful of times a year.
  useEffect(() => {
    let alive = true;
    void import("../../content/legal/source").then((m) => { if (alive) setBuiltIn(m.LEGAL_SOURCE); });
    return () => { alive = false; };
  }, []);
  // Switching documents re-seeds the editor from what is stored for THAT one; an unsaved draft
  // for the previous document is discarded rather than carried across and saved onto the wrong
  // one, which for these four files would be an expensive mistake.
  useEffect(() => {
    setDraft(saved[settingsKey]?.markdown || builtIn[active.key] || "");
  }, [saved, settingsKey, builtIn, active.key]);

  const compiled = LEGAL_DOCS[active.key];
  const builtInMd = builtIn[active.key] || "";
  const hasOverride = !!saved[settingsKey]?.markdown;
  // Publishing this would store an override identical to the shipped text — a snapshot that then
  // stops tracking the .md files while looking like a deliberate edit. Blocked rather than warned.
  const unchanged = !!builtInMd && draft.trim() === builtInMd.trim();
  // What the public would see if this draft were published: the draft when there is one, the
  // compiled document when there is not.
  const previewDoc: LegalDoc = draft.trim() ? (extract(draft) as LegalDoc) : compiled;

  async function save(markdown: string | null) {
    try {
      setSaving(true);
      const res = await rentMasterFetch<{ message?: string }>("/api/super-admin/legal", {
        method: "PATCH",
        role: "admin",
        body: JSON.stringify({ doc: active.doc, lang: active.lang, markdown }),
      });
      toast.success(res.message || "Saved.");
      await load();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function saveVersion() {
    try {
      setSaving(true);
      await rentMasterFetch("/api/super-admin/legal", {
        method: "PATCH",
        role: "admin",
        body: JSON.stringify({ effectiveDate: termsVersion }),
      });
      toast.success("Effective date updated.");
      await load();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function reset() {
    const ok = await confirmDialog({
      title: "Revert to the built-in text?",
      message: `The saved ${active.label} will be deleted and the version compiled into the app will be published instead. This cannot be undone.`,
      confirmLabel: "Revert",
      danger: true,
    });
    if (!ok) return;
    setDraft(builtInMd);
    await save(null);
  }

  return (
    <Card className="p-6">
      <div className="mb-1 flex items-center gap-2">
        <ScrollText className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-bold text-heading">Terms, Privacy &amp; About us</h3>
      </div>
      <p className="mb-5 text-xs text-muted">
        Published at /terms, /privacy and /about, readable without an account. Each document opens
        with the text that is live right now — edit it and publish, or revert to the version built
        into the app. The effective date below governs the Terms and Privacy Policy only; About us
        is informational and nobody consents to it.
      </p>

      {loading ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : (
        <div className="space-y-4">
          {/* The effective date governs all four documents, so it sits above the selector. */}
          <div className="rounded-xl border border-line/[0.08] bg-overlay/[0.02] p-4">
            <Field label="Effective date (the edition consent is recorded against)">
              <div className="flex gap-2">
                <TextInput
                  value={termsVersion}
                  maxLength={60}
                  placeholder="2026-08-26"
                  onChange={(e) => setTermsVersion(e.target.value)}
                />
                <Button variant="secondary" loading={saving} onClick={saveVersion}>Save date</Button>
              </div>
            </Field>
            <p className="mt-2 text-[11px] text-subtle">
              Shown on the signup consent line and stored on every acceptance. Change it when the
              wording changes materially; leave it alone for a typo fix.
            </p>
          </div>

          <div className="flex flex-wrap gap-1 rounded-xl bg-overlay/[0.04] p-1">
            {LEGAL_EDITOR_DOCS.map((d, i) => (
              <button
                key={d.label}
                type="button"
                onClick={() => setWhich(i)}
                className={
                  "flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition " +
                  (which === i ? "bg-primary text-btn-ink shadow-sm" : "text-muted hover:text-fg")
                }
              >
                {d.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-[11px]">
            {hasOverride ? (
              <>
                <Badge tone="emerald">Edited</Badge>
                <span className="text-subtle">
                  Saved {saved[settingsKey]?.updatedAt ? formatDate(saved[settingsKey].updatedAt) : "—"}
                </span>
              </>
            ) : (
              <>
                <Badge tone="slate">Built-in</Badge>
                <span className="text-subtle">Publishing the version compiled into the app.</span>
              </>
            )}
          </div>

          <TextArea
            rows={18}
            value={draft}
            spellCheck={false}
            placeholder="Loading the current text…"
            onChange={(e) => setDraft(e.target.value)}
            className="font-mono text-xs leading-relaxed"
          />
          <p className="text-[11px] text-subtle">
            Markdown: <code>#</code> headings, <code>**bold**</code>, <code>[links](/terms)</code>,
            <code>- bullets</code>, <code>1. numbered</code>, <code>|tables|</code> and{" "}
            <code>---</code> rules. Anything else is a paragraph.
          </p>
          {unchanged && (
            <p className="text-[11px] text-subtle">
              This is the text built into the app, word for word. Change something to enable Publish.
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <Button loading={saving} disabled={!draft.trim() || unchanged} onClick={() => save(draft)}>
              Publish
            </Button>
            <Button variant="secondary" onClick={() => setPreviewing(true)}>Preview</Button>
            {hasOverride && (
              <>
                {/* Pull the shipped text back in to compare against, or to start over from. */}
                <Button variant="secondary" disabled={!builtInMd} onClick={() => setDraft(builtInMd)}>
                  Load built-in text
                </Button>
                <Button variant="danger" loading={saving} onClick={reset}>
                  Revert to built-in
                </Button>
              </>
            )}
          </div>
        </div>
      )}

      {previewing && (
        <Modal open onClose={() => setPreviewing(false)} size="lg" title="Preview"
          subtitle="Rendered exactly as the public page renders it.">
          <div className="max-h-[65vh] overflow-y-auto pr-1">
            <LegalDocument doc={previewDoc} />
          </div>
        </Modal>
      )}
    </Card>
  );
}

function MaintenanceCard() {
  const [mode, setMode] = useState<MaintenanceMode | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // The <input type="datetime-local"> value is local wall-clock with no zone; the API stores
  // UTC ISO. These two convert between them without dragging in a date library.
  function toLocalInput(iso: string | null): string {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  function fromLocalInput(value: string): string | null {
    if (!value) return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }

  const [enabled, setEnabled] = useState(false);
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await rentMasterFetch<{ data: MaintenanceMode }>("/api/super-admin/maintenance", { role: "admin" });
        const m = res.data;
        setMode(m);
        setEnabled(!!m.enabled);
        setStartAt(toLocalInput(m.startAt));
        setEndAt(toLocalInput(m.endAt));
        setMessage(m.message || "");
      } catch (e: any) { toast.error(e.message); }
      finally { setLoading(false); }
    })();
  }, []);

  async function save(nextEnabled = enabled) {
    try {
      setSaving(true);
      const res = await rentMasterFetch<{ data: MaintenanceMode }>("/api/super-admin/maintenance", {
        method: "PATCH", role: "admin",
        body: JSON.stringify({
          enabled: nextEnabled,
          startAt: fromLocalInput(startAt),
          endAt: fromLocalInput(endAt),
          message,
        }),
      });
      setMode(res.data);
      setEnabled(!!res.data.enabled);
      toast.success(res.data.enabled ? "Maintenance mode is ON." : "Maintenance mode is off.");
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  return (
    <Card className="p-6">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-warning/10 p-2 text-warning"><Wrench className="h-4 w-4" /></div>
          <div>
            <h3 className="text-sm font-bold text-heading">System maintenance</h3>
            <p className="text-xs text-subtle">
              Owners and tenants see a blocking notice on app open. You are never blocked.
            </p>
          </div>
        </div>
        <Badge tone={mode?.enabled ? "rose" : "emerald"}>{mode?.enabled ? "ON" : "Off"}</Badge>
      </div>

      {loading ? (
        <p className="text-sm text-subtle">Loading…</p>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); void save(); }} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="From" hint="Shown to users. Leave blank for “until further notice”.">
              <TextInput type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} />
            </Field>
            <Field label="To">
              <TextInput type="datetime-local" value={endAt} onChange={(e) => setEndAt(e.target.value)} />
            </Field>
          </div>
          <Field label="Message" hint="Leave blank for the default wording.">
            <TextArea rows={3} value={message} onChange={(e) => setMessage(e.target.value)}
              placeholder="e.g. We're upgrading the billing engine. The app will be back shortly." />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="secondary" loading={saving}>Save window</Button>
            {mode?.enabled ? (
              <Button type="button" variant="secondary" icon={Power} loading={saving} onClick={() => save(false)}>
                Turn maintenance off
              </Button>
            ) : (
              <Button type="button" variant="danger" icon={Power} loading={saving} onClick={() => save(true)}>
                Turn maintenance on
              </Button>
            )}
          </div>
        </form>
      )}
    </Card>
  );
}

/* ============================================================ CIRCULATE TAB */

// The audiences the super-admin can address, in the order they're offered.
const CIRCULATE_AUDIENCES: { scope: NoticeScope; label: string; hint: string }[] = [
  { scope: "everyone", label: "Owners and tenants", hint: "everyone on the platform" },
  { scope: "all_owners", label: "All owners", hint: "every owner account" },
  { scope: "all_tenants", label: "All tenants", hint: "every tenant on the platform" },
  { scope: "individual_owner", label: "A specific owner", hint: "one owner account" },
];

type CirculateMode = "notice" | "welcome";

function CirculateModeSwitch({ mode, onChange }: { mode: CirculateMode; onChange: (m: CirculateMode) => void }) {
  const tabs: { key: CirculateMode; label: string; hint: string }[] = [
    { key: "notice", label: "One-off notice", hint: "Announce something to a chosen audience" },
    { key: "welcome", label: "Welcome new users", hint: "Greet people who joined recently" },
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {tabs.map((t) => (
        <button key={t.key} onClick={() => onChange(t.key)} title={t.hint}
          className={cn(
            "rounded-xl px-4 py-2 text-sm font-semibold transition",
            mode === t.key ? "bg-primary text-btn-ink" : "bg-overlay/[0.04] text-muted hover:text-fg"
          )}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Welcome broadcast. Manual only — the admin sends it when they choose; there is no cron.
 *
 * Every send is recorded server-side, so already-welcomed people are skipped and pressing
 * Send twice does not double-message anyone. The count is fetched as a dry run first, so the
 * blast radius is visible on the button before anything goes out.
 */
/** Optional click-through controls, shared by the one-off notice form and the welcome form. */
function NoticeActionFields({
  audience, clickable, actionUrl, onChange,
}: {
  audience: NoticeAudience;
  clickable: boolean;
  actionUrl: string;
  onChange: (clickable: boolean, actionUrl: string) => void;
}) {
  return (
    <div className="space-y-3 rounded-xl border border-line/[0.08] bg-overlay/[0.02] p-4">
      <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-fg">
        <input type="checkbox" checked={clickable}
          onChange={(e) => onChange(e.target.checked, actionUrl)} />
        Make this notice clickable
      </label>
      <p className="text-xs text-muted">
        Readers will see a “Tap to open” sign on the notice. Turn this on only when you want them
        taken straight to a menu.
      </p>
      {clickable && (
        <Field label="Open which menu?" required
          hint="Only destinations that exist for the audience you chose are offered.">
          <Select value={actionUrl} onChange={(e) => onChange(true, e.target.value)}>
            <option value="">Choose a menu…</option>
            {NOTICE_TARGET_OPTIONS[audience].map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </Select>
        </Field>
      )}
    </div>
  );
}

function WelcomePanel() {
  const AUDIENCES = [
    { key: "both", label: "New owners and tenants" },
    { key: "new_owners", label: "New owners only" },
    { key: "new_tenants", label: "New tenants only" },
  ];
  const WINDOWS = [
    { key: "7", label: "Joined in the last 7 days" },
    { key: "30", label: "Joined in the last 30 days" },
    { key: "0", label: "Anyone never welcomed" },
  ];

  const [audience, setAudience] = useState("both");
  const [days, setDays] = useState("7");
  const [title, setTitle] = useState("Welcome to Bari360 👋");
  const [content, setContent] = useState("");
  const [clickable, setClickable] = useState(false);
  const [actionUrl, setActionUrl] = useState("");
  const [preview, setPreview] = useState<{ count: number; dedupeAvailable: boolean } | null>(null);
  const [checking, setChecking] = useState(true);
  const [sending, setSending] = useState(false);

  // Dry run whenever the audience changes, so the button always states the real reach.
  useEffect(() => {
    let cancelled = false;
    setActionUrl(""); // destinations differ by audience — never carry one across a switch
    (async () => {
      try {
        setChecking(true);
        const res = await rentMasterFetch<{ count: number; dedupeAvailable: boolean }>(
          `/api/super-admin/welcome?audience=${audience}&days=${days}`, { role: "admin" });
        if (!cancelled) setPreview({ count: res.count, dedupeAvailable: res.dedupeAvailable });
      } catch {
        if (!cancelled) setPreview(null);
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();
    return () => { cancelled = true; };
  }, [audience, days]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (clickable && !actionUrl) {
      toast.error("Choose which menu the tapped notice should open.");
      return;
    }
    if (!(await confirmDialog({
      title: "Send welcome message?",
      message: `This sends an in-app notice and a push notification to ${preview?.count ?? 0} user${preview?.count === 1 ? "" : "s"}.`,
      confirmLabel: "Send",
    }))) return;
    try {
      setSending(true);
      const res = await rentMasterFetch<{ message: string }>("/api/super-admin/welcome", {
        method: "POST", role: "admin",
        body: JSON.stringify({
          title, content, audience, days: Number(days), clickable, actionUrl: clickable ? actionUrl : null,
        }),
      });
      toast.success(res.message);
      setContent("");
      setPreview((p) => (p ? { ...p, count: 0 } : p));
    } catch (e: any) { toast.error(e.message); }
    finally { setSending(false); }
  }

  const count = preview?.count ?? 0;

  return (
    <Card className="max-w-2xl p-6">
      <form onSubmit={send} className="space-y-4">
        <Field label="Who to welcome" required>
          <Select value={audience} onChange={(e) => setAudience(e.target.value)}>
            {AUDIENCES.map((a) => <option key={a.key} value={a.key}>{a.label}</option>)}
          </Select>
        </Field>
        <Field label="How recently they joined" required
          hint="People who have already been welcomed are always skipped, so sending again is safe.">
          <Select value={days} onChange={(e) => setDays(e.target.value)}>
            {WINDOWS.map((w) => <option key={w.key} value={w.key}>{w.label}</option>)}
          </Select>
        </Field>

        {preview && !preview.dedupeAvailable && (
          <Alert>
            The welcome log table is missing, so already-welcomed users cannot be skipped and a
            second send would message people twice. Run <code>ADD_PRESENCE.sql</code> first.
          </Alert>
        )}

        <Field label="Title" required>
          <TextInput required value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Message" required>
          <TextArea required rows={5} placeholder="Write the welcome message…"
            value={content} onChange={(e) => setContent(e.target.value)} />
        </Field>

        <NoticeActionFields
          audience={noticeAudienceForWelcome(audience)}
          clickable={clickable} actionUrl={actionUrl}
          onChange={(c, u) => { setClickable(c); setActionUrl(u); }}
        />

        <Button type="submit" loading={sending} icon={Megaphone} className="w-full"
          disabled={checking || count === 0}>
          {checking ? "Checking who's new…"
            : count === 0 ? "Nobody new to welcome"
            : `Send welcome to ${count} user${count === 1 ? "" : "s"}`}
        </Button>
        <p className="text-center text-xs text-subtle">
          Sends an in-app notice and a push notification.
        </p>
      </form>
    </Card>
  );
}

function CirculateTab({ owners }: { owners: AdminOwner[] }) {
  const [mode, setMode] = useState<CirculateMode>("notice");
  const [form, setForm] = useState<{
    scope: NoticeScope; targetOwnerId: string; title: string; content: string;
  }>({ scope: "everyone", targetOwnerId: "", title: "", content: "" });
  const [saving, setSaving] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [clickable, setClickable] = useState(false);
  const [actionUrl, setActionUrl] = useState("");

  const audience = CIRCULATE_AUDIENCES.find((a) => a.scope === form.scope)!;
  const selectedOwner = owners.find((o) => o.id === form.targetOwnerId);
  const audienceLabel =
    form.scope === "individual_owner"
      ? selectedOwner ? (selectedOwner.name || selectedOwner.email) : "the selected owner"
      : audience.hint;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (form.scope === "individual_owner" && !form.targetOwnerId) {
      toast.error("Choose which owner should receive this notice.");
      return;
    }
    if (clickable && !actionUrl) {
      toast.error("Choose which menu the tapped notice should open.");
      return;
    }
    try {
      setSaving(true);
      const res = await rentMasterFetch("/api/admin/notices", {
        method: "POST", role: "admin",
        body: JSON.stringify({
          senderType: "system_admin",
          targetScope: form.scope,
          targetOwnerId: form.scope === "individual_owner" ? form.targetOwnerId : null,
          title: form.title, content: form.content,
          clickable, actionUrl: clickable ? actionUrl : null,
        }),
      });
      if (res.success) {
        setSentTo(audienceLabel);
        setForm({ ...form, title: "", content: "" });
        toast.success(`Notice circulated to ${audienceLabel}.`);
      }
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  if (mode === "welcome") {
    return (
      <div className="space-y-6">
        <PageHeader title="Circulate" subtitle="Broadcast an announcement, or welcome the people who just joined." />
        <CirculateModeSwitch mode={mode} onChange={setMode} />
        <WelcomePanel />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Circulate" subtitle="Broadcast an announcement, or welcome the people who just joined." />
      <CirculateModeSwitch mode={mode} onChange={setMode} />
      {sentTo && (
        <Alert>
          Notice circulated to {sentTo}.{" "}
          <button className="underline" onClick={() => setSentTo(null)}>Send another</button>
        </Alert>
      )}
      <Card className="max-w-2xl p-6">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Send to" required>
            <Select value={form.scope}
              onChange={(e) => {
                setForm({ ...form, scope: e.target.value as NoticeScope, targetOwnerId: "" });
                setActionUrl(""); // destinations are audience-specific
              }}>
              {CIRCULATE_AUDIENCES.map((a) => (
                <option key={a.scope} value={a.scope}>{a.label}</option>
              ))}
            </Select>
          </Field>

          {form.scope === "individual_owner" && (
            <Field label="Owner" required hint="Only this owner sees the notice — their tenants do not.">
              <Select required value={form.targetOwnerId}
                onChange={(e) => setForm({ ...form, targetOwnerId: e.target.value })}>
                <option value="">Choose an owner…</option>
                {owners.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name ? `${o.name} — ${o.email}` : o.email}
                  </option>
                ))}
              </Select>
            </Field>
          )}

          <Field label="Title" required>
            <TextInput required placeholder="e.g. Scheduled maintenance window" value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          <Field label="Message" required>
            <TextArea required rows={5} placeholder="Write your announcement…" value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })} />
          </Field>

          <NoticeActionFields
            audience={noticeAudienceForScope(form.scope)}
            clickable={clickable} actionUrl={actionUrl}
            onChange={(c, u) => { setClickable(c); setActionUrl(u); }}
          />

          <Button type="submit" loading={saving} icon={Inbox} className="w-full">
            Circulate to {audienceLabel}
          </Button>
        </form>
      </Card>
    </div>
  );
}

/* ============================================================ EMAILS */
type EmailPreview = {
  success: boolean;
  mode: string;
  count: number;
  willSend: number;
  cap: number;
  skippedSystem: number;
  ready: boolean;
  sample: { email: string; name: string | null }[];
};

function EmailsTab({ owners }: { owners: AdminOwner[] }) {
  const [mode, setMode] = useState("specific");
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [custom, setCustom] = useState("");
  const [days, setDays] = useState("30");
  const [subjectEn, setSubjectEn] = useState("");
  const [bodyEn, setBodyEn] = useState("");
  const [subjectBn, setSubjectBn] = useState("");
  const [bodyBn, setBodyBn] = useState("");
  const [showBn, setShowBn] = useState(false);
  const [preview, setPreview] = useState<EmailPreview | null>(null);
  const [checking, setChecking] = useState(false);
  const [sending, setSending] = useState(false);
  const [attachments, setAttachments] = useState<{ name: string; path: string; size: number; isImage: boolean }[]>([]);
  const [inline, setInline] = useState<number[]>([]);
  const [uploadingFile, setUploadingFile] = useState(false);

  const ids = selected.join(",");
  const selectable = owners.filter((o) => o.email && !isSystemLogin(o.email));
  const q = search.trim().toLowerCase();
  const shown = q
    ? selectable.filter((o) => [o.name, o.email, o.phone].some((v) => String(v || "").toLowerCase().includes(q)))
    : selectable;

  // Dry run whenever the recipient selection changes. Sending never happens without a preview.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setChecking(true);
        const qs = new URLSearchParams({ mode, ids, emails: custom, inactiveDays: days });
        const res = await rentMasterFetch<EmailPreview>(`/api/super-admin/emails?${qs}`, { role: "admin" });
        if (!cancelled) setPreview(res);
      } catch {
        if (!cancelled) setPreview(null);
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();
    return () => { cancelled = true; };
  }, [mode, ids, custom, days]);

  function toggle(id: string) {
    setSelected((s) => s.includes(id) ? s.filter((x) => x !== id) : [...s, id]);
  }

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    e.target.value = ""; // allow picking the same file again after removing it
    if (!files.length) return;
    try {
      setUploadingFile(true);
      const next = [...attachments];
      for (const f of files) {
        if (next.length >= 3) { toast.error("You can attach at most 3 files."); break; }
        if (!/^image\/(png|jpeg|jpg|webp|gif)$/.test(f.type) && f.type !== "application/pdf") {
          toast.error("Only images and PDFs can be attached."); continue;
        }
        if (f.size > 5 * 1024 * 1024) { toast.error(`${f.name} is over the 5MB limit.`); continue; }
        if (next.reduce((s, a) => s + a.size, 0) + f.size > 8 * 1024 * 1024) {
          toast.error("Attachments exceed 8MB in total."); break;
        }
        const meta = await uploadFileMeta(f, { folder: "email-attachments" });
        next.push({ name: f.name, path: meta.path, size: f.size, isImage: f.type.startsWith("image/") });
      }
      setAttachments(next);
    } catch (e: any) { toast.error(e.message); }
    finally { setUploadingFile(false); }
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!subjectEn.trim() || !bodyEn.trim()) {
      toast.error("Write a subject and a message first."); return;
    }
    if (preview && !preview.ready) {
      toast.error("Email delivery is not switched on. Configure Brevo in Settings first."); return;
    }
    if (!preview?.willSend) {
      toast.error("There is nobody to send this to."); return;
    }
    if (!(await confirmDialog({
      title: "Send this email?",
      message: `This will email ${preview.willSend} recipient${preview.willSend === 1 ? "" : "s"}.{name} is replaced with each person's name.`,
      confirmLabel: "Send emails",
    }))) return;
    try {
      setSending(true);
      const res = await rentMasterFetch<{ message: string }>("/api/super-admin/emails", {
        method: "POST", role: "admin",
        body: JSON.stringify({
          mode, ids: selected, emails: custom, inactiveDays: Number(days),
          subjectEn, bodyEn,
          subjectBn: showBn ? subjectBn : null,
          bodyBn: showBn ? bodyBn : null,
          attachments: attachments.map(({ name, path }) => ({ name, path })),
          inlineIndices: inline,
        }),
      });
      toast.success(res.message);
    } catch (e: any) { toast.error(e.message); }
    finally { setSending(false); }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Emails" subtitle="Send a welcome or follow-up email to one person or a chosen group." />
      <Card className="max-w-3xl p-6">
        <form onSubmit={send} className="space-y-5">
          <Field label="Send to" required
            hint="Tenants sign in with a phone number and have no email address, so they are not listed.">
            <Select value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="specific">Selected users</option>
              <option value="all">All users</option>
              <option value="inactive">Users who have not signed in lately</option>
              <option value="custom">Custom email list</option>
            </Select>
          </Field>

          {mode === "specific" && (
            <div className="space-y-2">
              <SearchInput value={search} onChange={setSearch} placeholder="Find a user by name or email" />
              <div className="max-h-64 space-y-1 overflow-y-auto rounded-xl border border-line/[0.08] p-2">
                {shown.length === 0 && <p className="p-2 text-sm text-muted">No users match that search.</p>}
                {shown.map((o) => (
                  <label key={o.id}
                    className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-overlay/[0.03]">
                    <input type="checkbox" checked={selected.includes(o.id)} onChange={() => toggle(o.id)} />
                    <span className="min-w-0 flex-1 truncate text-fg">
                      {o.name || o.email}{" "}
                      <span className="text-xs text-subtle">{o.name ? `— ${o.email}` : ""}</span>
                    </span>
                    <Badge tone="slate">{o.role}</Badge>
                  </label>
                ))}
              </div>
              <p className="text-xs text-subtle">{selected.length} selected</p>
            </div>
          )}

          {mode === "inactive" && (
            <Field label="Days since last sign-in" required hint="People who never signed in are included.">
              <TextInput type="number" min={1} max={3650} value={days}
                onChange={(e) => setDays(e.target.value)} />
            </Field>
          )}

          {mode === "custom" && (
            <Field label="Email addresses" required
              hint="Separate addresses with commas, spaces or new lines.">
              <TextArea rows={4} value={custom} onChange={(e) => setCustom(e.target.value)}
                placeholder={"one@example.com\ntwo@example.com"} />
            </Field>
          )}

          <div className="rounded-xl border border-line/[0.08] bg-overlay/[0.02] p-4">
            {checking ? (
              <p className="text-sm text-muted">Checking recipients…</p>
            ) : preview ? (
              <div className="space-y-2 text-sm">
                <p className="font-semibold text-heading">
                  Will send to {preview.willSend} recipient{preview.willSend === 1 ? "" : "s"}
                  {preview.count > preview.willSend ? ` (${preview.count - preview.willSend} over the limit)` : ""}.
                </p>
                {preview.skippedSystem > 0 && (
                  <p className="text-xs text-warning">
                    {preview.skippedSystem} building login ID{preview.skippedSystem === 1 ? "" : "s"}
                    {" "}cannot receive email and will be skipped.
                  </p>
                )}
                {preview.sample.length > 0 && (
                  <p className="text-xs text-muted">
                    For example: {preview.sample.map((r) => r.email).join(", ")}
                  </p>
                )}
                {!preview.ready && (
                  <Alert>
                    Email delivery is switched off. Add a key and sender in Settings → Email before sending.
                  </Alert>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted">Could not check recipients.</p>
            )}
          </div>

          <Field label="Subject (English)" required>
            <TextInput required value={subjectEn} onChange={(e) => setSubjectEn(e.target.value)}
              placeholder="Welcome to Bari360" />
          </Field>
          <Field label="Message (English)" required
            hint="Use {name} to greet each person by name. Blank lines make new paragraphs.">
            <TextArea required rows={6} value={bodyEn} onChange={(e) => setBodyEn(e.target.value)}
              placeholder={"Hi {name},\n\nWelcome to Bari360 — here is what you can do next.\n\n— The team"} />
          </Field>

          <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-fg">
            <input type="checkbox" checked={showBn} onChange={(e) => setShowBn(e.target.checked)} />
            Add a Bangla version
          </label>
          {showBn && (
            <div className="space-y-4">
              <Field label="Subject (Bangla)">
                <TextInput value={subjectBn} onChange={(e) => setSubjectBn(e.target.value)} />
              </Field>
              <Field label="Message (Bangla)" hint="Left blank, readers get the English text in both halves.">
                <TextArea rows={6} value={bodyBn} onChange={(e) => setBodyBn(e.target.value)} />
              </Field>
            </div>
          )}

          <div className="space-y-2">
            <span className="block text-sm font-semibold text-fg">Attachments</span>
            <p className="text-xs text-muted">
              Images or PDFs, up to 3 files and 8MB in total. Every file stays attached as a copy.
              Tick “Show in message” to also display an image inside the email; put {"{{image:1}}"}
              in your message to choose where it goes, otherwise it is added at the end.
            </p>
            <label className="inline-flex cursor-pointer items-center rounded-lg border border-line/[0.08] bg-overlay/[0.03] px-3 py-2 text-xs font-semibold text-fg hover:border-primary/40">
              {uploadingFile ? "Uploading…" : "Add image or PDF"}
              <input type="file" accept="image/png,image/jpeg,image/webp,image/gif,application/pdf"
                multiple className="hidden" disabled={uploadingFile} onChange={onFiles} />
            </label>
            {attachments.length > 0 && (
              <div className="space-y-1">
                {attachments.map((a, i) => (
                  <div key={a.path} className="flex flex-wrap items-center gap-2 rounded-lg bg-overlay/[0.03] px-3 py-2 text-sm">
                    <span className="min-w-0 flex-1 truncate text-fg">
                      {a.name} <span className="text-xs text-subtle">({i + 1})</span>
                    </span>
                    {a.isImage && (
                      <label className="flex cursor-pointer items-center gap-1.5 text-xs text-fg">
                        <input type="checkbox" checked={inline.includes(i + 1)}
                          onChange={(e) => setInline((list) => e.target.checked
                            ? [...list, i + 1]
                            : list.filter((n) => n !== i + 1))} />
                        Show in message
                      </label>
                    )}
                    <span className="text-xs text-subtle">{(a.size / 1024 / 1024).toFixed(1)} MB</span>
                    <Button type="button" size="sm" variant="secondary"
                      onClick={() => {
                        setAttachments((list) => list.filter((x) => x.path !== a.path));
                        setInline((list) => list.filter((n) => n !== i + 1)
                          .map((n) => n > i + 1 ? n - 1 : n));
                      }}>
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Button type="submit" loading={sending} icon={Send} className="w-full"
            disabled={checking || uploadingFile || !preview?.willSend || !!preview && !preview.ready}>
            Send emails
          </Button>
        </form>
      </Card>
    </div>
  );
}

/* ============================================================ CREATE OWNER */
function CreateOwnerModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: () => void }) {
  const empty = { email: "", pass: "", name: "", phone: "", role: "owner", buildingName: "", buildingHouseNo: "" };
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  // The login that was actually issued. Held after a successful create instead of closing
  // straight away: a toast would take the only copy of it with it when it faded.
  const [issued, setIssued] = useState<{ name: string; loginId: string } | null>(null);
  const isBuildingAdmin = form.role === "building_admin";

  // Live preview of the generated identifier. Shown as they type so the normalisation is never
  // a surprise — "Ground floor left" visibly collapses to "groundfl" before anyone commits.
  const preview = isBuildingAdmin ? buildingAdminLoginId(form.buildingHouseNo, form.phone) : null;

  function close() {
    setIssued(null);
    onClose();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    // A building admin never types an address — theirs is derived from the house number and
    // mobile, both of which the backend re-derives and re-validates.
    let email = "";
    if (!isBuildingAdmin) {
      const parsedEmail = validateEmail(form.email, { required: true });
      if (!parsedEmail.ok) { toast.error(parsedEmail.error); return; }
      email = parsedEmail.value;
    }
    const parsedPhone = validatePhone(form.phone, { required: isBuildingAdmin });
    if (!parsedPhone.ok) { toast.error(parsedPhone.error); return; }
    if (isBuildingAdmin && preview && !preview.ok) { toast.error(preview.error); return; }
    // Same floor the public signup enforces. This path used to accept any password at all,
    // which meant the weakest accounts in the system were the ones an admin created.
    if (form.pass.length < 8) { toast.error("Password must be at least 8 characters."); return; }
    try {
      setSaving(true);
      const res = await rentMasterFetch("/api/super-admin/owners", {
        method: "POST", role: "admin",
        body: JSON.stringify({ ...form, email, phone: parsedPhone.value }),
      });
      if (res.success) {
        const name = form.name;
        setForm(empty);
        onCreated();
        // The backend creates the building and assigns the Whole Building plan best-effort, and
        // reports anything it could not finish. Surfacing those is the difference between "the
        // account exists" and "the account works".
        if (res.warnings?.length) res.warnings.forEach((w: string) => toast.warning(w));

        // A generated login has to be read off the screen and passed on by hand, so the modal
        // stays open holding it. A typed email is already known to the admin — close as before.
        if (isBuildingAdmin && res.loginId) {
          setIssued({ name, loginId: res.loginId });
        } else {
          onClose();
          if (!res.warnings?.length) toast.success("Owner account created.");
        }
      }
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  if (issued) {
    return (
      <Modal open={open} onClose={close} title="Account created" subtitle="Pass these on — the login is not emailed.">
        <div className="space-y-4">
          <div className="rounded-xl border border-line/[0.08] bg-overlay/[0.02] p-4">
            <p className="text-[11px] uppercase tracking-wide text-muted">Login ID for {issued.name}</p>
            <p className="mt-1 font-mono text-sm break-all text-heading">{issued.loginId}</p>
          </div>
          <p className="text-sm text-muted">
            This is what they sign in with. It has no inbox, so nothing was sent to it — give them
            this and the password you set, and reset the password from their row if they lose it.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" onClick={() => {
              navigator.clipboard?.writeText(issued.loginId);
              toast.success("Copied.");
            }}>Copy login ID</Button>
            <Button onClick={close}>Done</Button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal open={open} onClose={close} title="Create owner account" subtitle="A new login is provisioned immediately.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Full name" required>
          <TextInput required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          {isBuildingAdmin ? (
            <Field label="House number" required hint="Every login in this building starts with it.">
              <TextInput required placeholder="12/A" value={form.buildingHouseNo}
                onChange={(e) => setForm({ ...form, buildingHouseNo: e.target.value })} />
            </Field>
          ) : (
            <EmailField label="Email" required value={form.email}
              onChange={(v) => setForm({ ...form, email: v })} />
          )}
          <PhoneField label="Phone" required={isBuildingAdmin} value={form.phone}
            onChange={(v) => setForm({ ...form, phone: v })} />
        </div>
        {isBuildingAdmin && preview?.ok && (
          <div className="rounded-lg border border-line/[0.08] bg-overlay/[0.02] px-3 py-2 text-sm">
            <span className="text-muted">Login: </span>
            <span className="font-mono break-all text-heading">{preview.value}</span>
            <span className="block text-xs text-muted">Confirmed when the account is created.</span>
          </div>
        )}
        <div className="grid grid-cols-2 gap-4">
          <Field label="Temporary password" required hint="At least 8 characters.">
            <TextInput required minLength={8} value={form.pass} onChange={(e) => setForm({ ...form, pass: e.target.value })} />
          </Field>
          <Field label="Role">
            <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="owner">Owner</option>
              <option value="building_admin">Building Admin</option>
              <option value="admin">Admin</option>
            </Select>
          </Field>
        </div>
        {isBuildingAdmin && (
          <Field
            label="Building name"
            required
            hint="Their building is created with this name and put on the Whole Building plan. They can edit the address and letterhead themselves."
          >
            <TextInput required value={form.buildingName}
              onChange={(e) => setForm({ ...form, buildingName: e.target.value })} />
          </Field>
        )}
        <Button type="submit" loading={saving} className="w-full">Create account</Button>
      </form>
    </Modal>
  );
}

/* ============================================================ OWNER DETAIL */
function OwnerDetailModal({
  ownerId, tiers, onClose, onChanged,
}: {
  ownerId: string | null; tiers: SubscriptionTier[]; onClose: () => void; onChanged: () => void;
}) {
  const [detail, setDetail] = useState<AdminOwnerDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState({ name: "", phone: "", email: "" });
  const [newPass, setNewPass] = useState("");
  const [tierId, setTierId] = useState("");

  async function load() {
    if (!ownerId) return;
    setLoading(true);
    try {
      const res = await rentMasterFetch(`/api/super-admin/owners/${ownerId}`, { role: "admin" });
      setDetail(res.data);
      setEdit({ name: res.data?.name || "", phone: res.data?.phone || "", email: res.data?.email || "" });
    } catch (e: any) { toast.error(e.message); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    if (ownerId) { setDetail(null); setNewPass(""); setTierId(""); load(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownerId]);

  async function patch(body: any, after?: () => void) {
    if (!ownerId) return;
    setBusy(true);
    try {
      const res = await rentMasterFetch(`/api/super-admin/owners/${ownerId}`, {
        method: "PATCH", role: "admin", body: JSON.stringify(body),
      });
      after?.();
      await load();
      onChanged();
      toast.success(res?.message || "Owner updated.");
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  }

  async function assignPlan() {
    if (!ownerId || !tierId) return;
    setBusy(true);
    try {
      const tier = tiers.find((t) => t.id === tierId);
      await rentMasterFetch("/api/super-admin/subscriptions", {
        method: "POST", role: "admin",
        // No durationDays: the server derives the tenure from the tier itself. This used to
        // hardcode 30, so assigning a yearly plan gave the owner a month.
        body: JSON.stringify({ ownerId, tierId, amountPaid: tier ? discountedPrice(tier) : 0 }),
      });
      await load();
      onChanged();
      toast.success(`Plan assigned${tier ? `: ${tier.name}` : ""}.`);
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  }

  return (
    <Modal open={!!ownerId} onClose={onClose} size="lg" title="Manage owner"
      subtitle={detail?.email || undefined}>
      {loading || !detail ? (
        <p className="py-8 text-center text-sm text-muted">Loading…</p>
      ) : (
        <div className="space-y-6">
          {/* Status + stats */}
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={detail.suspended ? "rose" : "emerald"}>{detail.suspended ? "Suspended" : "Active"}</Badge>
            {detail.permissions_revoked && <Badge tone="amber">Permissions revoked</Badge>}
            <Badge tone={detail.role === "admin" ? "amber" : "slate"}>{detail.role}</Badge>
            <span className="ml-auto text-xs text-subtle">Joined {formatDate(detail.created_at)}</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <MiniStat icon={Building2} label="Properties" value={detail.propertyCount} />
            <MiniStat icon={Users} label="Tenants" value={detail.tenantCount} />
          </div>

          {/* Presence. `last_sign_in_at` has been on this payload all along but was never
              shown anywhere; `online` / devices come from the heartbeat. */}
          <Section title="Activity">
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted">Status</span>
                <PresenceCell online={detail.online} lastSeenAt={detail.last_seen_at} lastSignInAt={detail.last_sign_in_at} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Last signed in</span>
                <span className="text-fg">
                  {detail.last_sign_in_at ? formatDateTime(detail.last_sign_in_at) : "Never"}
                </span>
              </div>
              {detail.devices && detail.devices.length > 0 ? (
                <div className="space-y-1.5 pt-1">
                  <div className="text-xs font-bold uppercase tracking-wider text-muted">
                    Devices ({detail.devices.length})
                  </div>
                  {detail.devices.map((d) => (
                    <div key={d.deviceId}
                      className="flex items-center justify-between rounded-lg border border-line/[0.06] bg-overlay/[0.02] px-3 py-2">
                      <span className="flex items-center gap-2 text-xs font-semibold text-fg">
                        {d.platform === "android"
                          ? <Smartphone className="h-3.5 w-3.5 text-success" />
                          : <Globe className="h-3.5 w-3.5 text-muted" />}
                        {d.platform === "android" ? "Android app" : "Web browser"}
                      </span>
                      <span className="text-xs text-subtle">
                        {d.online ? "Online now" : timeAgo(d.lastSeenAt)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="pt-1 text-xs text-faint">
                  No device activity recorded yet. (Requires ADD_PRESENCE.sql.)
                </p>
              )}
            </div>
          </Section>

          {/* Edit details */}
          <Section title="Details">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Name"><TextInput value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
              <PhoneField label="Phone" value={edit.phone} onChange={(v) => setEdit({ ...edit, phone: v })} />
            </div>
            <Button size="sm" variant="secondary" loading={busy} onClick={() => {
              const parsed = validatePhone(edit.phone);
              if (!parsed.ok) { toast.error(parsed.error); return; }
              patch({ name: edit.name, phone: parsed.value });
            }}>Save details</Button>
          </Section>

          {/* Sign-in email. System-issued building logins are deliberately frozen: that string is
              the login ID and isSystemLogin() silently changes mail/reset behaviour. */}
          <Section title="Sign-in email">
            {isSystemLogin(detail.email) ? (
              <p className="text-xs text-subtle">
                This account signs in with a system login ID. It cannot be changed here — contact support.
              </p>
            ) : (
              <>
                <div className="flex gap-2">
                  <EmailField label="New email" value={edit.email} required
                    onChange={(v) => setEdit({ ...edit, email: v })} className="flex-1" />
                  <Button size="sm" icon={Mail} variant="secondary" loading={busy}
                    onClick={() => {
                      const parsed = validateEmail(edit.email, { required: true });
                      if (!parsed.ok) { toast.error(parsed.error); return; }
                      patch({ email: parsed.value });
                    }}>Change email</Button>
                </div>
                <p className="mt-2 text-xs text-subtle">
                  The change takes effect immediately at sign-in. Both the old and the new mailbox
                  get a security notice.
                </p>
              </>
            )}
          </Section>

          {/* Subscription */}
          <Section title="Subscription">
            {detail.subscription?.status === "active" ? (
              <div className="flex items-center justify-between rounded-lg border border-line/[0.06] bg-overlay/[0.02] px-3 py-2 text-sm">
                <span className="text-fg">
                  {detail.subscription.subscription_tiers?.name || detail.subscription.tier_id}
                  {/* A null expiry means a perpetual (free) plan — it is no longer written as a
                      far-future sentinel date, which is what used to render as "2126". */}
                  <span className="ml-2 text-xs text-subtle">
                    {detail.subscription.expiry_date ? `exp ${formatDate(detail.subscription.expiry_date)}` : "never expires"}
                  </span>
                </span>
                <Button size="sm" variant="danger" loading={busy} onClick={() => patch({ action: "cancel_subscription" })}>Cancel</Button>
              </div>
            ) : (
              <p className="text-xs text-subtle">No active plan.</p>
            )}
            <div className="flex gap-2">
              <Select value={tierId} onChange={(e) => setTierId(e.target.value)} className="flex-1">
                <option value="">Assign a plan…</option>
                {tiers.filter((t) => t.is_active !== false).map((t) => (
                  <option key={t.id} value={t.id}>{t.name} · {formatCurrency(discountedPrice(t))}</option>
                ))}
              </Select>
              <Button size="sm" icon={CircleDollarSign} loading={busy} disabled={!tierId} onClick={assignPlan}>Assign</Button>
            </div>
          </Section>

          {/* Reset password */}
          <Section title="Reset password">
            <div className="flex gap-2">
              <TextInput placeholder="New password" value={newPass} onChange={(e) => setNewPass(e.target.value)} className="flex-1" />
              <Button size="sm" icon={KeyRound} variant="secondary" loading={busy} disabled={!newPass}
                onClick={() => patch({ password: newPass }, () => setNewPass(""))}>Reset</Button>
            </div>
            {isSystemLogin(detail.email) && (
              <p className="mt-2 text-xs text-muted">
                This account signs in with a system login ID and has no inbox, so it cannot reset
                its own password — this is the only way. Send the new one to them yourself.
              </p>
            )}
          </Section>

          {/* Paid add-ons */}
          <Section title="Add-ons">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-fg">
                    <HardHat className="h-4 w-4 text-subtle" /> Staff management
                  </div>
                  <div className="mt-0.5 text-xs text-subtle">
                    {detail.staff_included_in_plan
                      ? "Included with this owner's plan — no override needed."
                      : detail.staff_addon
                        ? `Granted as an add-on${detail.staff_addon_granted_at ? ` on ${formatDate(detail.staff_addon_granted_at)}` : ""}.`
                        : "Not enabled. Turn on once the owner has bought the add-on."}
                  </div>
                </div>
                {detail.staff_included_in_plan ? (
                  <Badge tone="emerald">Included in plan</Badge>
                ) : (
                  <Button size="sm" variant={detail.staff_addon ? "secondary" : "success"}
                    icon={detail.staff_addon ? ShieldOff : ShieldCheck} loading={busy}
                    onClick={() => patch({ action: detail.staff_addon ? "disable_staff_addon" : "enable_staff_addon" })}>
                    {detail.staff_addon ? "Disable Staff" : "Enable Staff"}
                  </Button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t border-line/[0.06] pt-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-fg">
                    <Wallet className="h-4 w-4 text-subtle" /> Accounts &amp; bookkeeping
                  </div>
                  <div className="mt-0.5 text-xs text-subtle">
                    {detail.accounts_included_in_plan
                      ? "Included with this owner's plan — no override needed."
                      : detail.accounts_addon
                        ? `Granted as an add-on${detail.accounts_addon_granted_at ? ` on ${formatDate(detail.accounts_addon_granted_at)}` : ""}.`
                        : "Not enabled. Turn on once the owner has bought the add-on."}
                  </div>
                </div>
                {detail.accounts_included_in_plan ? (
                  <Badge tone="emerald">Included in plan</Badge>
                ) : (
                  <Button size="sm" variant={detail.accounts_addon ? "secondary" : "success"}
                    icon={detail.accounts_addon ? ShieldOff : ShieldCheck} loading={busy}
                    onClick={() => patch({ action: detail.accounts_addon ? "disable_accounts_addon" : "enable_accounts_addon" })}>
                    {detail.accounts_addon ? "Disable Accounts" : "Enable Accounts"}
                  </Button>
                )}
              </div>

              {/* One-shot opt-in, not a paid add-on — lives in owner_addons beside them, but the
                  backend refuses it for system logins, so don't offer it here either. */}
              {!isSystemLogin(detail.email) && (
                <div className="flex flex-wrap items-center gap-3 border-t border-line/[0.06] pt-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-sm font-semibold text-fg">
                      <KeyRound className="h-4 w-4 text-subtle" /> Self-service email change
                    </div>
                    <div className="mt-0.5 text-xs text-subtle">
                      {detail.email_change_allowed
                        ? "On — this owner can change their own sign-in email once from Settings."
                        : "Off — only an administrator can change their sign-in email."}
                    </div>
                  </div>
                  <Button size="sm" variant={detail.email_change_allowed ? "secondary" : "success"}
                    icon={detail.email_change_allowed ? ShieldOff : ShieldCheck} loading={busy}
                    onClick={() => patch({ action: detail.email_change_allowed ? "disable_self_email_change" : "enable_self_email_change" })}>
                    {detail.email_change_allowed ? "Turn off" : "Allow once"}
                  </Button>
                </div>
              )}
            </div>
          </Section>

          {/* Access controls */}
          <Section title="Access & permissions">
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant={detail.suspended ? "success" : "secondary"} icon={detail.suspended ? RotateCcw : Ban} loading={busy}
                onClick={() => patch({ action: detail.suspended ? "reactivate" : "suspend" })}>
                {detail.suspended ? "Restore access" : "Suspend access"}
              </Button>
              <Button size="sm" variant="secondary" icon={detail.permissions_revoked ? ShieldCheck : ShieldOff} loading={busy}
                onClick={() => patch({ action: detail.permissions_revoked ? "grant_permission" : "revoke_permission" })}>
                {detail.permissions_revoked ? "Grant permissions" : "Revoke permissions"}
              </Button>
              <Button size="sm" variant="danger" icon={Trash2} loading={busy}
                onClick={async () => {
                  // The counts are already on `detail` here — spell out the blast radius,
                  // since deleting an owner cascades through everything they own.
                  const p = detail.propertyCount ?? 0, t = detail.tenantCount ?? 0;
                  const scope = (p || t)
                    ? ` This also permanently deletes ${p} propert${p === 1 ? "y" : "ies"} and ${t} tenant${t === 1 ? "" : "s"}, with all their invoices, documents and records.`
                    : "";
                  if (await confirmDialog({ title: "Delete account?", message: `Delete this account permanently?${scope} This cannot be undone.`, confirmLabel: "Delete", danger: true })) deleteThis();
                }}>
                Delete account
              </Button>
            </div>
          </Section>
        </div>
      )}
    </Modal>
  );

  async function deleteThis() {
    if (!ownerId) return;
    setBusy(true);
    try {
      await rentMasterFetch(`/api/super-admin/owners/${ownerId}`, { method: "DELETE", role: "admin" });
      onChanged();
      onClose();
      toast.success("Owner account deleted.");
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  }
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2 rounded-xl border border-line/[0.06] bg-overlay/[0.02] p-4">
      <div className="text-[11px] font-bold uppercase tracking-wider text-subtle">{title}</div>
      {children}
    </div>
  );
}

function MiniStat({ icon: Icon, label, value }: { icon: typeof Building2; label: string; value: number }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line/[0.06] bg-overlay/[0.02] p-3">
      <div className="rounded-lg bg-overlay/[0.04] p-2 text-warning"><Icon className="h-4 w-4" /></div>
      <div>
        <div className="text-lg font-black text-heading">{value}</div>
        <div className="text-[10px] uppercase tracking-wider text-subtle">{label}</div>
      </div>
    </div>
  );
}
