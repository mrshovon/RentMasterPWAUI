"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  LayoutDashboard, Building2, Users, ReceiptText, Wrench, Megaphone,
  Plus, MapPin, KeyRound, Phone, CircleDollarSign, Home, TriangleAlert,
  CheckCircle2, Send, Circle, Inbox, Pencil, DoorOpen, FileText, Trash2, Upload, Download, X, History,
  Receipt, PenLine, Gem, Crown, Sparkles, ArrowUpCircle, Infinity as InfinityIcon, CalendarClock, Copy, RotateCcw,
  LifeBuoy, MessageSquare, Lock, Settings, MessageCircle, HardHat, Wallet, Info, Share2, CreditCard,
  ClipboardList, Ticket,
} from "lucide-react";
import { cn } from "../../lib/cn";
import { rentMasterFetch, uploadFile } from "../../lib/api-service";
import { validateEmail, validatePhone } from "../../lib/validate";
import { toast } from "../../components/toast";
import { confirmDialog } from "../../components/confirm";
import { buildReceiptHtml } from "../../lib/receipt";
import { ReceiptModal } from "../../components/receipt-modal";
import { resolveReceiptMessage, normalizeWhatsappPhone, openWhatsapp } from "../../lib/whatsapp";
import { useSessionGuard } from "../../lib/use-session";
import { usePresenceHeartbeat } from "../../lib/presence";
import { PLAN_ADDONS, addonsOnTier } from "../../lib/addons";
import { isContactTier, discountedPrice, tenureLabel } from "../../lib/plan-format";
import { useTabState } from "../../lib/use-tab";
import { usePendingAction } from "../../lib/use-pending";
import { usePlan } from "../../lib/use-plan";
import { useRevalidateOnFocus } from "../../lib/use-revalidate";
import { PlanEventGate } from "../../components/plan-event-gate";
import {
  Property, Tenant, BillingLedger, BillingPayment, MaintenanceLog, Notice,
  PaymentStatus, PriorityLevel, ResolutionStatus, Document, OccupancyHistory, RentRevision,
  PlanState, PlanUsage, SubscriptionResponse, SubscriptionTier,
  SupportTicket, TicketStatus, TicketCategory,
  PaymentSubmission, PaymentConfig, CouponQuote, AvailableCoupon,
  Reminder, ReminderRecurrence,
} from "../../types/api";
import { formatCurrency, formatMonth, formatDate, ordinalDay } from "../../lib/format";
import { DashboardShell, NavItem } from "../../components/shell";
import { AttachmentStrip } from "../../components/attachments";
import { StaffTab } from "../../components/staff-tab";
import { AccountsTab } from "../../components/accounts-tab";
import { ServiceChargeTab } from "../../components/service-charge-tab";
import { AppSettingsCard } from "../../components/app-settings-card";
import { SignaturePad } from "../../components/signature-pad";
import { useT, useLang } from "../../lib/i18n";
import { translateNoticeText } from "../../lib/notice-i18n";
import { useUnreadNotices } from "../../lib/notices-seen";
import { OwnerProfileCard } from "../../components/profile-card";
import { PaymentClaimsPanel } from "../../components/payment-claims-panel";
import { openNoticeTarget } from "../../lib/notice-nav";
import { OnboardingChecklist, type OnboardingStepView } from "../../components/onboarding-checklist";
import { useOnboardingDismiss } from "../../lib/onboarding";
import { HelpCard } from "../../components/help-card";
import { TenantReportsTab } from "../../components/tenant-reports-tab";
import { TenantOnboarding } from "../../components/tenant-onboarding";
import { OnboardingPendingBanner } from "../../components/onboarding-pending-banner";
import { useOnboardingSummary } from "../../lib/onboarding-summary";
import { PayToSettingsCard } from "../../components/pay-to-settings-card";
import { DataTable } from "../../components/data-table";
import {
  Card, StatCard, Badge, Button, Modal, Field, TextInput, TextArea, Select,
  PageHeader, EmptyState, Alert, FullScreenLoader, SearchInput, Spinner, PasswordInput,
  ContactIcon, EmailField, PhoneField, SectionBanner, MetricCard, HubTile,
} from "../../components/ui";

const priorityTone: Record<PriorityLevel, "slate" | "amber" | "rose"> = {
  low: "slate", medium: "amber", high: "rose", urgent: "rose",
};
const statusTone: Record<PaymentStatus, "emerald" | "amber" | "cyan" | "rose"> = {
  paid: "emerald", sent: "amber", partial: "cyan", unpaid: "rose",
};
const maintStatusTone: Record<ResolutionStatus, "amber" | "cyan" | "emerald"> = {
  reported: "amber", in_progress: "cyan", resolved: "emerald",
};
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

export default function OwnerDashboard() {
  const t = useT();
  const lang = useLang();
  const { session, checkingSession, logout } = useSessionGuard("owner");
  usePresenceHeartbeat(!checkingSession);
  const { isPending, run } = usePendingAction();
  const [tab, setTab] = useTabState("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [properties, setProperties] = useState<Property[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [ledgers, setLedgers] = useState<BillingLedger[]>([]);
  // Every installment the owner has recorded, filtered per invoice where it's needed — same
  // shape as staff-tab's staff + payments pair.
  const [payments, setPayments] = useState<BillingPayment[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceLog[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  // Plan state is NOT plain useState any more: it revalidates on focus, on a visible-only poll,
  // and the instant the server refuses a write on entitlement grounds. See lib/use-plan.ts —
  // before that, an owner's perks only ever changed at login.
  const { plan, refreshPlan: loadPlan, clearPendingEvent } = usePlan();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);

  // Modals
  const [ticketOpen, setTicketOpen] = useState(false);
  const [propOpen, setPropOpen] = useState(false);
  const [tenantOpen, setTenantOpen] = useState(false);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [reminderTemplate, setReminderTemplate] = useState<string>("");
  const [editProp, setEditProp] = useState<Property | null>(null);
  const [editTenant, setEditTenant] = useState<Tenant | null>(null);
  const [chargeProp, setChargeProp] = useState<Property | null>(null);
  const [editMaint, setEditMaint] = useState<MaintenanceLog | null>(null);
  const [docsTenant, setDocsTenant] = useState<Tenant | null>(null);
  const [historyProp, setHistoryProp] = useState<Property | null>(null);
  const [ownerSignature, setOwnerSignature] = useState<string | null>(null);
  const [sigOpen, setSigOpen] = useState(false);
  const [whatsappTemplate, setWhatsappTemplate] = useState<string>("");
  // Whether the owner has put in account/QR/instructions for tenants to pay. Part of the
  // first-use checklist; read from the same settings call that loads the message templates.
  const [payToReady, setPayToReady] = useState(false);
  const [receipt, setReceipt] = useState<{ html: string; phone: string | null; message: string; fileName: string } | null>(null);
  const [revealPasscode, setRevealPasscode] = useState<{ name: string; code: string } | null>(null);
  // Invoice awaiting a "payment received" entry, and the one whose installments are being reviewed.
  const [payFor, setPayFor] = useState<BillingLedger | null>(null);
  const [historyFor, setHistoryFor] = useState<BillingLedger | null>(null);
  // Staff add-on enquiry (opened from the locked Staff tab).
  const [staffContactOpen, setStaffContactOpen] = useState(false);
  // Accounts add-on enquiry (opened from the locked Accounts tab).
  const [accountsContactOpen, setAccountsContactOpen] = useState(false);

  // Reset a tenant's login passcode (random; shown once). Passcodes are not derivable
  // from the phone number, so a fresh one must be generated and shared explicitly.
  async function resetTenantPasscode(t: Tenant) {
    if (!(await confirmDialog({
      title: "Reset passcode?",
      message: `Generate a new login passcode for ${t.name}? Their current passcode will stop working.`,
      confirmLabel: "Reset",
    }))) return;
    await run(`passcode:${t.id}`, async () => {
      try {
        const res = await rentMasterFetch<{ passcode?: string }>(`/api/admin/tenants/${t.id}`, {
          method: "PATCH", role: "owner", body: JSON.stringify({ resetPasscode: true }),
        });
        if (res.passcode) setRevealPasscode({ name: t.name, code: res.passcode });
        toast.success("Passcode reset.");
      } catch (e: any) { toast.error(e.message); }
    });
  }

  // The tenant never signed up — the owner created them. A WhatsApp invite carrying a FRESH
  // passcode is the single biggest thing that gets a new tenant into the app, so it is one tap
  // from the tenant row. Resetting here is deliberate: passcodes are hashed, not recoverable.
  async function inviteTenant(tn: Tenant) {
    if (!(await confirmDialog({
      title: t("Invite tenant on WhatsApp?"),
      message: t("This generates a fresh passcode for {0} and opens WhatsApp with their login details.")
        .replace("{0}", tn.name || ""),
      confirmLabel: t("Invite"),
    }))) return;
    await run(`invite:${tn.id}`, async () => {
      try {
        const res = await rentMasterFetch<{ passcode?: string }>(`/api/admin/tenants/${tn.id}`, {
          method: "PATCH", role: "owner", body: JSON.stringify({ resetPasscode: true }),
        });
        if (!res.passcode) {
          toast.error(t("Could not get a passcode. Use Reset passcode and try again."));
          return;
        }
        const phone = normalizeWhatsappPhone(tn.phone);
        if (!phone) {
          setRevealPasscode({ name: tn.name, code: res.passcode });
          toast.error(t("This phone number cannot receive WhatsApp. Showing the passcode here instead."));
          return;
        }
        const text = t("Hello {tenant}, your Bari360 login is phone {phone} and passcode {code}. Open the app to see your rent: {url}")
          .replace("{tenant}", tn.name || "")
          .replace("{phone}", tn.phone || "")
          .replace("{code}", res.passcode)
          .replace("{url}", process.env.NEXT_PUBLIC_APP_URL || "https://www.bari360.space");
        openWhatsapp(phone, text);
        toast.success(t("Invite opened in WhatsApp."));
      } catch (e: any) { toast.error(e.message); }
    });
  }

  // Unassigned tenants can't reach the resident portal by default; this is the owner's
  // per-tenant exception. Optimistic with rollback, like setPaymentStatus below.
  async function toggleTenantLogin(t: Tenant) {
    const next = !t.allow_login_unassigned;
    const prev = tenants;
    setTenants((xs) => xs.map((x) => (x.id === t.id ? { ...x, allow_login_unassigned: next } : x)));
    try {
      await rentMasterFetch(`/api/admin/tenants/${t.id}`, {
        method: "PATCH", role: "owner",
        body: JSON.stringify({ allowLoginUnassigned: next }),
      });
      toast.success(next
        ? `${t.name} can sign in while unassigned.`
        : `${t.name} is blocked from signing in.`);
    } catch (e: any) {
      setTenants(prev); // rollback
      toast.error(`Could not update login access: ${e.message}`);
    }
  }

  // `first` blanks the screen with a spinner; a background revalidation must not, or returning to
  // the tab would flash an empty dashboard over data that is already correct.
  const loadAll = useCallback(async (first = false) => {
    {
      try {
        if (first) setLoading(true);
        const [p, t, b, m, n, s, rm, bp] = await Promise.allSettled([
          rentMasterFetch("/api/admin/properties", { role: "owner" }),
          rentMasterFetch("/api/admin/tenants", { role: "owner" }),
          rentMasterFetch("/api/admin/billing", { role: "owner" }),
          rentMasterFetch("/api/admin/maintenance", { role: "owner" }),
          rentMasterFetch("/api/admin/notices", { role: "owner" }),
          rentMasterFetch("/api/admin/support-tickets", { role: "owner" }),
          rentMasterFetch("/api/admin/reminders", { role: "owner" }),
          rentMasterFetch("/api/admin/billing/payments", { role: "owner" }),
        ]);
        if (p.status === "fulfilled") setProperties(p.value.data || []);
        if (t.status === "fulfilled") setTenants(t.value.data || []);
        if (b.status === "fulfilled") setLedgers(b.value.data || []);
        if (bp.status === "fulfilled") setPayments(bp.value.data || []);
        if (m.status === "fulfilled") setMaintenance(m.value.data || []);
        if (n.status === "fulfilled") setNotices(n.value.data || []);
        if (s.status === "fulfilled") setTickets(s.value.data || []);
        if (rm.status === "fulfilled") setReminders(rm.value.data || []);
        const firstErr = [p, t, b, m, n, s].find((r) => r.status === "rejected");
        if (firstErr && firstErr.status === "rejected")
          setError((firstErr.reason as Error).message);
      } finally {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => { void loadAll(true); }, [loadAll]);

  // These lists were loaded once and never again. On a phone — where this app is installed and
  // "closing" it means backgrounding it — that meant coming back to a snapshot from hours ago.
  // 30s-throttled, so rapid app switching costs nothing.
  useRevalidateOnFocus(() => { void loadAll(); });

  // Client-side pre-check before opening create modals. The server enforces these
  // authoritatively too — this is a friendlier early exit that routes to the Plan tab.
  function planBlockReason(kind: "property" | "tenant"): string | null {
    if (!plan) return null; // not loaded yet — let the server decide
    const s = plan.subscription;
    if (s.status === "locked") {
      return s.lockReason === "revoked"
        ? "Your management permissions have been revoked by an administrator. Contact support to restore access."
        : "Your subscription has lapsed. Renew your plan to continue managing your properties.";
    }
    // A plan that ran out drops the owner to Free rather than locking them (lib/subscription.ts),
    // so `status` reads "active" here. Saying "you've reached your Free Baseline limit" without
    // mentioning why they are on it would be baffling to someone who was paying last week.
    if (s.downgradedFrom) {
      const u0 = kind === "property" ? plan.usage.properties : plan.usage.tenants;
      if (u0.limit !== -1 && u0.current >= u0.limit) {
        return `Your ${s.downgradedFrom.tierName} plan has ended, so you're on the free plan — ${u0.limit} ${kind === "property" ? "properties" : "tenants"}. Choose a plan to add more.`;
      }
    }
    const u = kind === "property" ? plan.usage.properties : plan.usage.tenants;
    if (u.limit !== -1 && u.current >= u.limit) {
      return `You've reached your ${s.tierName} limit of ${u.limit} ${kind === "property" ? "properties" : "tenants"}. Upgrade your plan to add more.`;
    }
    return null;
  }
  function guardedOpen(kind: "property" | "tenant", open: () => void) {
    const reason = planBlockReason(kind);
    if (reason) { toast.warning(reason); setTab("plan"); return; }
    open();
  }

  // ---- Derived metrics ----
  const metrics = useMemo(() => {
    // occupied still means "has a tenant". Self-occupied units are NOT vacancies — counting them as
    // such told an owner they had empty flats losing them money when in fact they live there.
    const occupied = properties.filter((p) => !p.is_vacant).length;
    const selfOccupied = properties.filter((p) => p.is_vacant && p.is_self_occupied).length;
    const vacant = properties.length - occupied - selfOccupied;
    const monthlyRevenue = tenants.reduce((s, t) => s + Number(t.monthly_rent || 0), 0);
    // What is still OWED — a partly-paid invoice contributes only its remaining balance.
    const outstanding = ledgers
      .filter((l) => l.payment_status !== "paid")
      .reduce((s, l) => s + Math.max(0, Number(l.total_payable || 0) - Number(l.amount_paid || 0)), 0);
    const unpaidCount = ledgers.filter((l) => l.payment_status !== "paid").length;
    const openTickets = maintenance.filter((m) => m.resolution_status !== "resolved").length;
    const openSupport = tickets.filter((t) => t.status !== "done").length;
    const pendingReminders = reminders.filter((r) => r.status === "pending").length;
    // lettable = everything the owner could put a tenant in. A self-occupied flat is not a
    // vacancy and must not drag the occupancy percentage down.
    const lettable = Math.max(0, properties.length - selfOccupied);
    return { occupied, selfOccupied, vacant, lettable, monthlyRevenue, outstanding, unpaidCount, openTickets, openSupport, pendingReminders };
  }, [properties, tenants, ledgers, maintenance, tickets, reminders]);

  // Badge shows what's NEW — admin bulletins, and the row a tenant generates by flagging rent
  // as sent. Cleared by opening the tab.
  const { summary: onboardingSummary, refresh: refreshOnboarding } = useOnboardingSummary();
  const { unreadCount, markAllSeen } = useUnreadNotices(
    notices,
    session?.userId && `owner:${session.userId}`,
  );
  useEffect(() => {
    if (tab === "notices") markAllSeen();
  }, [tab, markAllSeen]);

  const nav: NavItem[] = [
    { key: "overview", label: t("Overview"), icon: LayoutDashboard },
    { key: "properties", label: t("Properties"), icon: Building2, badge: properties.length },
    { key: "tenants", label: t("Tenants"), icon: Users, badge: tenants.length },
    { key: "billing", label: t("Billing"), icon: ReceiptText, badge: metrics.unpaidCount },
    { key: "maintenance", label: t("Requests"), icon: Wrench, badge: metrics.openTickets },
    { key: "notices", label: t("Notices"), icon: Megaphone, badge: unreadCount },
    { key: "reminders", label: t("Reminders"), icon: CalendarClock, badge: metrics.pendingReminders },
    // Always listed: when the add-on is off the tab explains the feature rather than hiding it.
    // The crown says so up front, instead of the tab looking free until you open it.
    { key: "staff", label: t("Staff"), icon: HardHat, locked: !plan?.features?.staff?.enabled },
    { key: "accounts", label: t("Accounts"), icon: Wallet, locked: !plan?.features?.accounts?.enabled },
    // Only for a flat owner inside a Whole Building plan. Everyone else has no such invoices, so
    // the tab would be an empty screen asking to be understood.
    ...(plan?.building ? [{ key: "service-charge", label: t("Service charge"), icon: ReceiptText }] : []),
    { key: "plan", label: t("Plan"), icon: Gem },
    { key: "reports", label: t("Reports"), icon: FileText },
    { key: "onboarding", label: t("Onboarding"), icon: ClipboardList,
      badge: (onboardingSummary?.pendingCount || 0) + (onboardingSummary?.deleteRequests || 0) },
    { key: "support", label: t("Support"), icon: LifeBuoy, badge: metrics.openSupport },
    { key: "settings", label: t("Settings"), icon: Settings },
  ];

  // ---- Status mutation (PATCH) ----
  // Only 'unpaid' and 'sent' come through here now. 'unpaid' clears every recorded payment
  // server-side, so the caller must confirm first. Recording money uses recordPayment below.
  async function setPaymentStatus(id: string, paymentStatus: PaymentStatus) {
    const prev = ledgers;
    setLedgers((ls) => ls.map((l) => (l.id === id ? { ...l, payment_status: paymentStatus } : l)));
    try {
      const res = await rentMasterFetch<{ data: BillingLedger }>(`/api/admin/billing/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ paymentStatus }),
        role: "owner",
      });
      // The server re-derives the invoice from its payments; take its answer over the guess.
      if (res.data) setLedgers((ls) => ls.map((l) => (l.id === id ? { ...l, ...res.data } : l)));
      if (paymentStatus === "unpaid") setPayments((ps) => ps.filter((p) => p.ledger_id !== id));
      toast.success(`Invoice marked ${paymentStatus}.`);
    } catch (e: any) {
      setLedgers(prev); // rollback
      toast.error(`Status update failed: ${e.message}`);
    }
  }

  // ---- Record one installment against an invoice ----
  // Rent often arrives in parts, so this appends to the payment log rather than flipping a flag.
  // The server derives the invoice's status from the log and hands the updated row back.
  async function recordPayment(ledgerId: string, amount: number, paidOn: string) {
    const res = await rentMasterFetch<{ data: BillingPayment; ledger: BillingLedger }>(
      "/api/admin/billing/payments",
      { method: "POST", role: "owner", body: JSON.stringify({ ledgerId, amount, paidOn }) }
    );
    setPayments((ps) => [...ps, res.data]);
    if (res.ledger) setLedgers((ls) => ls.map((l) => (l.id === ledgerId ? { ...l, ...res.ledger } : l)));
    toast.success(`${formatCurrency(amount)} recorded for ${formatDate(paidOn)}.`);
  }

  // ---- Back to unpaid: wipes the payment log, so ask first when there's anything to lose ----
  async function clearPayments(l: BillingLedger) {
    const recorded = payments.filter((p) => p.ledger_id === l.id);
    if (recorded.length > 0 && !(await confirmDialog({
      title: "Mark as unpaid?",
      message: `This deletes ${recorded.length} recorded payment${recorded.length === 1 ? "" : "s"} totalling ${formatCurrency(Number(l.amount_paid || 0))} for this invoice.`,
      confirmLabel: "Delete payments",
      danger: true,
    }))) return;
    await setPaymentStatus(l.id, "unpaid");
  }

  // ---- Delete a mis-entered installment ----
  async function deletePayment(p: BillingPayment) {
    const res = await rentMasterFetch<{ ledger: BillingLedger }>(`/api/admin/billing/payments/${p.id}`, {
      method: "DELETE", role: "owner",
    });
    setPayments((ps) => ps.filter((x) => x.id !== p.id));
    if (res.ledger) setLedgers((ls) => ls.map((l) => (l.id === p.ledger_id ? { ...l, ...res.ledger } : l)));
    toast.success("Payment deleted.");
  }

  // Load the owner's saved signature (from auth metadata) for receipts.
  useEffect(() => {
    (async () => {
      try {
        const res = await rentMasterFetch("/api/admin/owner/signature", { role: "owner" });
        setOwnerSignature(res.signatureUrl || null);
      } catch { /* ignore */ }
    })();
  }, []);

  // Load the owner's message templates (WhatsApp receipt + rent reminder) from Settings/auth metadata.
  const loadWhatsappTemplate = async () => {
    try {
      const res = await rentMasterFetch<{
        whatsappMessageTemplate: string | null;
        reminderMessageTemplate: string | null;
        rentPayTo?: { account?: string | null; qrUrl?: string | null; instructions?: string | null };
      }>("/api/admin/owner/settings", { role: "owner" });
      setWhatsappTemplate(res.whatsappMessageTemplate || "");
      setReminderTemplate(res.reminderMessageTemplate || "");
      const payTo = res.rentPayTo;
      setPayToReady(!!(payTo?.account || payTo?.qrUrl || payTo?.instructions));
    } catch { /* non-fatal — Settings tab shows an empty field */ }
  };
  useEffect(() => { loadWhatsappTemplate(); }, []);

  // Reload just the reminders list (after create/cancel/delete).
  const loadReminders = async () => {
    try {
      const res = await rentMasterFetch<{ data: Reminder[] }>("/api/admin/reminders", { role: "owner" });
      setReminders(res.data || []);
    } catch { /* non-fatal */ }
  };

  /** This invoice's installments, oldest first — the order the receipt numbers them in. */
  function paymentsFor(ledgerId: string) {
    return payments
      .filter((p) => p.ledger_id === ledgerId)
      .sort((a, b) => a.paid_on.localeCompare(b.paid_on));
  }

  // Build a receipt (paid OR due) and open the preview, ready to share via WhatsApp.
  // `copy` picks which side's document it is: the owner's own record, or the tenant's copy —
  // same figures, same signature, only the label at the top differs. The tenant copy is offered
  // by the UI only once the invoice is settled; see BillingTab.
  function openReceipt(l: BillingLedger, copy: "owner" | "tenant") {
    // Named `tenant`, not `t`: `t` is the translator in this scope, and shadowing it here is how
    // the receipt's copy label silently stopped being translatable.
    const tenant = tenants.find((x) => x.id === l.tenant_id);
    const prop = properties.find((p) => p.id === l.property_id);
    const tenantName = l.tenants?.name || tenant?.name || "Tenant";
    const html = buildReceiptHtml({
      copyLabel: copy === "tenant" ? t("Tenant Copy") : t("Owner Copy"),
      // A property can carry its own name for receipts (a building or business name); the
      // account name is the fallback.
      ownerName: prop?.receipt_name || session?.name || "Owner",
      propertyAddress: prop?.address || null,
      refNo: l.property_id,
      billingMonth: l.billing_month,
      tenantName,
      houseRent: l.rent_amount,
      serviceCharge: l.service_charge,
      extraCharge: l.extra_charge,
      discount: l.discount,
      total: l.total_payable,
      paymentStatus: l.payment_status,
      paidAt: l.paid_at,
      dueDay: tenant?.due_date,
      payments: paymentsFor(l.id).map((p) => ({ paidOn: p.paid_on, amount: Number(p.amount) })),
      amountPaid: Number(l.amount_paid || 0),
      note: l.extra_charge_remarks,
      signatureUrl: ownerSignature,
    });
    const message = resolveReceiptMessage(whatsappTemplate, {
      tenant: tenantName,
      month: formatMonth(l.billing_month),
      amount: formatCurrency(l.total_payable),
      status: l.payment_status,
      property: prop?.name || "",
    });
    setReceipt({ html, phone: l.tenants?.phone || tenant?.phone || null, message, fileName: `rent-receipt-${l.billing_month}` });
  }

  // ---- "I live here" / "Mark available" ----
  // Optimistic with a rollback, exactly like vacateProperty below: the badge is the whole point of
  // the action, so it should change under the finger rather than after a round trip.
  async function setSelfOccupied(p: Property, next: boolean) {
    const prev = properties;
    setProperties((xs) => xs.map((x) => (x.id === p.id ? { ...x, is_self_occupied: next } : x)));
    try {
      await rentMasterFetch(`/api/admin/properties/${p.id}`, {
        method: "PATCH", body: JSON.stringify({ isSelfOccupied: next }), role: "owner",
      });
      toast.success(next ? t("Marked as self-occupied.") : t("Marked as available to let."));
    } catch (e: any) {
      setProperties(prev);
      toast.error(e.message);
    }
  }

  // ---- Vacate a property (archives occupancy on the backend) ----
  async function vacateProperty(p: Property) {
    if (!(await confirmDialog({
      title: "Vacate property?",
      message: `Mark "${p.name}" as vacant? The current occupancy will be archived.`,
      confirmLabel: "Vacate",
      danger: true,
    }))) return;
    const prev = properties;
    setProperties((xs) => xs.map((x) => (x.id === p.id ? { ...x, is_vacant: true } : x)));
    try {
      await rentMasterFetch(`/api/admin/properties/${p.id}`, {
        method: "PATCH", body: JSON.stringify({ vacate: true }), role: "owner",
      });
      toast.success(`"${p.name}" marked vacant; occupancy archived.`);
    } catch (e: any) {
      setProperties(prev); // rollback
      toast.error(`Vacate failed: ${e.message}`);
    }
  }

  if (checkingSession || loading)
    return <FullScreenLoader label="Loading your portfolio…" sub="Syncing properties, tenants & ledgers" />;

  return (
    <DashboardShell
      brand="owner"
      roleLabel={t("Owner Console")}
      sessionName={session?.name}
      sessionId={session?.userId}
      nav={nav}
      active={tab}
      onNavigate={setTab}
      onLogout={logout}
    >
      {error && <div className="mb-6"><Alert>{error}</Alert></div>}

      {plan && <PlanBanner plan={plan} onRenew={() => setTab("plan")} />}
      <OnboardingPendingBanner role="owner" summary={onboardingSummary} onNavigate={setTab} />

      {/* Shown once per lifecycle transition, then acknowledged server-side. Mounted here rather
          than in app/layout.tsx because it is owner-only and needs the plan state. */}
      {plan && (
        <PlanEventGate
          event={plan.pendingEvent}
          freeLimits={plan.subscription.limits}
          onDismissed={clearPendingEvent}
          onChoosePlan={() => setTab("plan")}
        />
      )}

      {tab === "overview" && (
        <OverviewTab
          properties={properties}
          tenants={tenants}
          ledgers={ledgers}
          metrics={metrics}
          plan={plan}
          nav={nav}
          onNavigate={setTab}
          sessionName={session?.name}
          onQuickInvoice={() => setInvoiceOpen(true)}
          onAddProperty={() => guardedOpen("property", () => setPropOpen(true))}
          onAddTenant={() => guardedOpen("tenant", () => setTenantOpen(true))}
          payToReady={payToReady}
        />
      )}

      {tab === "properties" && (
        <PropertiesTab
          properties={properties}
          disabledIds={plan?.disabled.propertyIds || []}
          onUpgrade={() => setTab("plan")}
          onAdd={() => guardedOpen("property", () => setPropOpen(true))}
          onEdit={setEditProp}
          onVacate={vacateProperty}
          onSelfOccupy={setSelfOccupied}
          onCharges={setChargeProp}
          onHistory={setHistoryProp}
        />
      )}

      {tab === "tenants" && (
        <TenantsTab
          tenants={tenants}
          properties={properties}
          disabledIds={plan?.disabled.tenantIds || []}
          onUpgrade={() => setTab("plan")}
          onAdd={() => guardedOpen("tenant", () => setTenantOpen(true))}
          onEdit={setEditTenant}
          onDocs={setDocsTenant}
          onResetPasscode={resetTenantPasscode}
          onInvite={inviteTenant}
          onToggleLogin={toggleTenantLogin}
          isPending={isPending}
        />
      )}

      {tab === "plan" && (
        <PlanTab plan={plan} onReload={loadPlan} ownerName={session?.name || null} />
      )}

      {tab === "billing" && (
        <BillingTab
          ledgers={ledgers}
          payments={payments}
          outstanding={metrics.outstanding}
          onCreate={() => setInvoiceOpen(true)}
          onUnpaid={clearPayments}
          onSent={setPaymentStatus}
          onPaid={setPayFor}
          onHistory={setHistoryFor}
          onReceipt={(l) => openReceipt(l, "owner")}
          onTenantCopy={(l) => openReceipt(l, "tenant")}
          onSignature={() => setSigOpen(true)}
          hasSignature={!!ownerSignature}
        />
      )}

      {tab === "maintenance" && <MaintenanceTab logs={maintenance} onUpdate={setEditMaint} />}

      {tab === "notices" && (
        <NoticesTab notices={notices} onCreate={() => setNoticeOpen(true)} />
      )}

      {tab === "reminders" && (
        <RemindersTab
          reminders={reminders}
          tenants={tenants}
          onCreate={() => setReminderOpen(true)}
          onChanged={loadReminders}
        />
      )}

      {tab === "staff" && (
        <StaffTab
          enabled={!!plan?.features?.staff?.enabled}
          properties={properties}
          onContact={() => setStaffContactOpen(true)}
        />
      )}

      {tab === "accounts" && (
        <AccountsTab
          enabled={!!plan?.features?.accounts?.enabled}
          properties={properties}
          onContact={() => setAccountsContactOpen(true)}
        />
      )}

      {tab === "service-charge" && <ServiceChargeTab />}

      {tab === "reports" && <TenantReportsTab properties={properties} tenants={tenants} />}

      {tab === "onboarding" && (
        <TenantOnboarding audience="owner" tenants={tenants} onChanged={refreshOnboarding} />
      )}

      {tab === "support" && (
        <SupportTab tickets={tickets} onCreate={() => setTicketOpen(true)} />
      )}

      {tab === "settings" && (
        <SettingsTab
          template={whatsappTemplate}
          onTemplateSaved={setWhatsappTemplate}
          reminderTemplate={reminderTemplate}
          onReminderTemplateSaved={setReminderTemplate}
          onPayToSaved={loadWhatsappTemplate}
        />
      )}

      {/* ---------- Modals ---------- */}
      <ContactModal
        open={staffContactOpen}
        subject="Enquiry about the Staff add-on"
        prefill="I'd like to enable the Staff add-on on my account. Please get in touch."
        ownerName={session?.name || null}
        onClose={() => setStaffContactOpen(false)}
      />
      <ContactModal
        open={accountsContactOpen}
        subject="Enquiry about the Accounts add-on"
        prefill="I'd like to enable the Accounts add-on on my account. Please get in touch."
        ownerName={session?.name || null}
        onClose={() => setAccountsContactOpen(false)}
      />
      <RaiseTicketModal
        open={ticketOpen}
        onClose={() => setTicketOpen(false)}
        onCreated={(t) => setTickets((x) => [t, ...x])}
      />
      <PropertyModal
        open={propOpen}
        onClose={() => setPropOpen(false)}
        onCreated={(p) => { setProperties((x) => [p, ...x]); loadPlan(); }}
      />
      <TenantModal
        open={tenantOpen}
        onClose={() => setTenantOpen(false)}
        properties={properties}
        onCreated={(t, passcode) => {
          setTenants((x) => [t, ...x]);
          setProperties((x) => x.map((p) => (p.id === t.property_id ? { ...p, is_vacant: false } : p)));
          loadPlan();
          if (passcode) setRevealPasscode({ name: t.name, code: passcode });
        }}
      />
      <InvoiceModal
        open={invoiceOpen}
        onClose={() => setInvoiceOpen(false)}
        tenants={tenants}
        onCreated={(l) => setLedgers((x) => [l, ...x])}
      />
      <PaymentReceivedModal
        ledger={payFor}
        dueDay={tenants.find((x) => x.id === payFor?.tenant_id)?.due_date ?? null}
        onClose={() => setPayFor(null)}
        onConfirm={recordPayment}
      />
      <PaymentHistoryModal
        ledger={historyFor}
        payments={historyFor ? paymentsFor(historyFor.id) : []}
        dueDay={tenants.find((x) => x.id === historyFor?.tenant_id)?.due_date ?? null}
        onClose={() => setHistoryFor(null)}
        onDelete={deletePayment}
      />
      <NoticeModal
        open={noticeOpen}
        onClose={() => setNoticeOpen(false)}
        tenants={tenants}
        onCreated={(n) => setNotices((x) => [n, ...x])}
      />
      <ReminderModal
        open={reminderOpen}
        onClose={() => setReminderOpen(false)}
        tenants={tenants}
        template={reminderTemplate}
        onCreated={loadReminders}
      />
      <EditPropertyModal
        property={editProp}
        onClose={() => setEditProp(null)}
        onSaved={(p) => setProperties((xs) => xs.map((x) => (x.id === p.id ? { ...x, ...p } : x)))}
      />
      <EditTenantModal
        tenant={editTenant}
        properties={properties}
        onClose={() => setEditTenant(null)}
        onSaved={(t) => {
          const previousPropertyId = tenants.find((x) => x.id === t.id)?.property_id ?? null;
          setTenants((xs) =>
            xs.map((x) =>
              x.id === t.id
                // Re-derive the property join: the PATCH response doesn't embed it, and a
                // move makes the old one stale.
                ? { ...x, ...t, properties: properties.find((p) => p.id === t.property_id) ?? null }
                : x
            )
          );
          if (previousPropertyId !== t.property_id) {
            setProperties((ps) =>
              ps.map((p) =>
                p.id === t.property_id ? { ...p, is_vacant: false }
                  : p.id === previousPropertyId ? { ...p, is_vacant: true }
                    : p
              )
            );
          }
        }}
      />
      <ServiceChargeModal property={chargeProp} onClose={() => setChargeProp(null)} />
      <MaintenanceStatusModal
        log={editMaint}
        onClose={() => setEditMaint(null)}
        onSaved={(m) => setMaintenance((xs) => xs.map((x) => (x.id === m.id ? { ...x, ...m } : x)))}
      />
      <OwnerDocumentsModal tenant={docsTenant} onClose={() => setDocsTenant(null)} />
      <PropertyHistoryModal property={historyProp} onClose={() => setHistoryProp(null)} />
      <SignatureModal open={sigOpen} onClose={() => setSigOpen(false)} current={ownerSignature} onSaved={setOwnerSignature} />
      <ReceiptModal open={!!receipt} onClose={() => setReceipt(null)}
        html={receipt?.html || ""} phone={receipt?.phone} message={receipt?.message}
        fileName={receipt?.fileName} />

      <Modal open={!!revealPasscode} onClose={() => setRevealPasscode(null)} title="Tenant login passcode">
        <div className="space-y-5">
          <p className="text-sm text-fg">
            {t("Share this passcode with {0} so they can sign in to the resident portal. For security it won't be shown again — you can reset it anytime.")
              .replace("{0}", revealPasscode?.name || "")}
          </p>
          <div className="flex items-center justify-between rounded-xl border border-success/20 bg-success/[0.06] px-4 py-4">
            <span className="flex items-center gap-2 font-mono text-2xl font-black tracking-[0.3em] text-success">
              <KeyRound className="h-5 w-5" />{revealPasscode?.code}
            </span>
            <Button size="sm" variant="secondary" icon={Copy}
              onClick={() => { navigator.clipboard?.writeText(revealPasscode?.code || ""); toast.success("Passcode copied."); }}>
              Copy
            </Button>
          </div>
          <Button className="w-full" onClick={() => setRevealPasscode(null)}>Done</Button>
        </div>
      </Modal>
    </DashboardShell>
  );
}

/* ============================================================ PLAN */
// isContactTier / discountedPrice / tenureLabel now live in lib/plan-format.ts (imported above).
// The public /plans page shows the same tiers to someone who has not signed up, and a marketing
// page quoting a different figure from the one an owner is charged is the drift worth preventing —
// discountedPrice() especially, which exists because owners were once shown the undiscounted
// price on a discounted plan.

function planStatusBadge(s: PlanState): { tone: "emerald" | "amber" | "rose"; label: string } {
  if (s.status === "locked") return { tone: "rose", label: s.lockReason === "revoked" ? "Revoked" : "Lapsed" };
  // Checked BEFORE `status`, because a downgraded owner is genuinely active again — on the free
  // plan. Reporting that as plain "Active" would hide the only thing that changed.
  if (s.downgradedFrom) return { tone: "amber", label: "Plan ended" };
  if (s.status === "grace") return { tone: "amber", label: "In grace" };
  if (s.warnExpiringSoon) return { tone: "amber", label: "Expiring soon" };
  return { tone: "emerald", label: "Active" };
}

function PlanBanner({ plan, onRenew }: { plan: SubscriptionResponse; onRenew: () => void }) {
  const t = useT();
  const s = plan.subscription;
  let tone: "rose" | "amber" | null = null;
  let msg = "";

  // A flat owner inside a Whole Building plan inherits their building's billing state, lock
  // included — the building is the paying customer (lib/subscription.ts). So they need the same
  // warnings, but never the same instruction: telling someone to "renew your plan" when the
  // route to do it is 403'd for them (BUILDING_MANAGED_PLAN) is a dead end. Point them at their
  // building administrator instead.
  const managed = !!plan.building;
  const building = plan.building?.name || t("your building");

  if (managed && (s.status === "locked" || s.status === "grace" || s.warnExpiringSoon || s.unpaidWindow)) {
    if (s.status === "locked") {
      tone = "rose";
      msg = t("{0}'s plan has lapsed, so your account is view-only. Ask your building administrator to renew it — nothing has been deleted.")
        .replace("{0}", building);
    } else if (s.status === "grace") {
      tone = "amber";
      msg = t(s.daysLeftInGrace === 1
        ? "{0}'s plan has expired. {1} day left before your account becomes view-only."
        : "{0}'s plan has expired. {1} days left before your account becomes view-only.")
        .replace("{0}", building).replace("{1}", String(s.daysLeftInGrace));
    } else if (s.unpaidWindow) {
      tone = "amber";
      msg = t(s.daysToPay === 1
        ? "{0}'s plan is awaiting payment. {1} day left before your account becomes view-only."
        : "{0}'s plan is awaiting payment. {1} days left before your account becomes view-only.")
        .replace("{0}", building).replace("{1}", String(s.daysToPay));
    } else {
      tone = "amber";
      msg = t(s.daysUntilExpiry === 1
        ? "{0}'s plan expires in {1} day. Your building administrator renews it."
        : "{0}'s plan expires in {1} days. Your building administrator renews it.")
        .replace("{0}", building).replace("{1}", String(s.daysUntilExpiry));
    }
    const cls = tone === "rose"
      ? "border-danger/30 bg-danger/10 text-danger"
      : "border-warning/30 bg-warning/10 text-warning";
    return (
      <div className={`mb-6 flex items-start gap-2 rounded-xl border px-4 py-3 text-sm ${cls}`}>
        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{msg}</span>
      </div>
    );
  }

  if (s.status === "locked") {
    tone = "rose";
    msg = t(s.lockReason === "revoked"
      ? "Your management permissions have been revoked by an administrator. Contact support to restore access."
      : "Your subscription has lapsed. Renew your plan to regain access — you can still view your data.");
  } else if (s.downgradedFrom) {
    tone = "amber";
    msg = t("Your {0} plan has ended, so you're on the free plan — {1} properties and {2} tenants. Nothing was deleted; anything beyond that is view-only.")
      .replace("{0}", t(s.downgradedFrom.tierName))
      .replace("{1}", String(s.limits.maxProperties))
      .replace("{2}", String(s.limits.maxTenants));
  } else if (s.status === "grace") {
    tone = "amber";
    msg = t(s.daysLeftInGrace === 1
      ? "Your {0} plan expired. {1} day of grace left to renew before management is locked."
      : "Your {0} plan expired. {1} days of grace left to renew before management is locked.")
      .replace("{0}", t(s.tierName)).replace("{1}", String(s.daysLeftInGrace));
  } else if (s.warnExpiringSoon) {
    tone = "amber";
    msg = t(s.daysUntilExpiry === 1
      ? "Your {0} plan expires in {1} day. Renew to avoid interruption."
      : "Your {0} plan expires in {1} days. Renew to avoid interruption.")
      .replace("{0}", t(s.tierName)).replace("{1}", String(s.daysUntilExpiry));
  }
  if (!tone) return null;
  const cls = tone === "rose"
    ? "border-danger/30 bg-danger/10 text-danger"
    : "border-warning/30 bg-warning/10 text-warning";
  return (
    <div className={`mb-6 flex flex-col gap-3 rounded-xl border px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${cls}`}>
      <div className="flex items-start gap-2 text-sm">
        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{msg}</span>
      </div>
      <Button size="sm" variant={tone === "rose" ? "danger" : "secondary"} icon={ArrowUpCircle} onClick={onRenew} className="shrink-0">
        {s.status === "locked" ? "Renew now" : "Manage plan"}
      </Button>
    </div>
  );
}

function UsageMeter({ label, current, limit, icon: Icon }: { label: string; current: number; limit: number; icon: any }) {
  const t = useT();
  const unlimited = limit === -1;
  const pct = unlimited ? 0 : Math.min(100, limit === 0 ? 100 : Math.round((current / limit) * 100));
  const atCap = !unlimited && current >= limit;
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted">
          <Icon className="h-4 w-4" /> {t(label)}
        </div>
        <div className="text-sm font-black text-heading">
          {current} / {unlimited ? <InfinityIcon className="inline h-4 w-4 align-middle" /> : limit}
        </div>
      </div>
      {!unlimited && (
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-overlay/[0.06]">
          <div className={`h-full rounded-full ${atCap ? "bg-danger" : "bg-primary"}`} style={{ width: `${pct}%` }} />
        </div>
      )}
      {unlimited && <div className="mt-3 text-xs text-success">{t("Unlimited on your plan")}</div>}
      {atCap && <div className="mt-2 text-xs text-danger">{t("Limit reached — upgrade to add more.")}</div>}
    </Card>
  );
}

// The Plan tab for a flat owner inside a Whole Building plan. Deliberately has no price, no tier
// list and no payment button: the building administrator is billed, not this owner. See
// GET /api/admin/subscription, which returns `building` and an empty `availableTiers` for them.
function BuildingManagedPlan({ plan }: { plan: SubscriptionResponse }) {
  const t = useT();
  const b = plan.building!;
  const s = plan.subscription;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Your plan"
        subtitle="This account is covered by your building's plan."
      />

      <Card className="p-5">
        <div className="flex items-start gap-4">
          <div className="rounded-xl bg-primary/10 p-3">
            <Building2 className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-heading">{t(s.tierName)}</h3>
            <p className="mt-1 text-sm text-muted">
              {t("Your building administrator manages and pays for this plan.")}
            </p>
            {b.unitLabel && (
              <p className="mt-2 text-sm text-fg">
                <span className="text-muted">{t("Your flat")}: </span>
                <strong className="text-heading">{b.unitLabel}</strong>
              </p>
            )}
          </div>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <UsageMeter label="Properties" current={plan.usage.properties.current} limit={plan.usage.properties.limit} icon={Building2} />
        <UsageMeter label="Tenants" current={plan.usage.tenants.current} limit={plan.usage.tenants.limit} icon={Users} />
      </div>

      <Card className="p-5">
        <p className="text-sm text-muted">
          {t("There is nothing to pay and nothing to renew here. To change what your account can do, speak to your building administrator.")}
        </p>
      </Card>
    </div>
  );
}

function PlanTab({ plan, onReload, ownerName }: { plan: SubscriptionResponse | null; onReload: () => Promise<void>; ownerName: string | null }) {
  const t = useT();
  const [busy, setBusy] = useState<string | null>(null);
  const [contactTier, setContactTier] = useState<SubscriptionTier | null>(null);
  const [paymentTier, setPaymentTier] = useState<SubscriptionTier | null>(null);
  const [payments, setPayments] = useState<PaymentSubmission[]>([]);

  // The owner's own payment submissions, so we can show a pending badge / rejection remarks.
  async function loadPayments() {
    try {
      const res = await rentMasterFetch<{ data: PaymentSubmission[] }>("/api/admin/payments", { role: "owner" });
      setPayments(res.data || []);
    } catch { /* non-fatal */ }
  }
  useEffect(() => { loadPayments(); }, []);

  if (!plan) {
    return (
      <EmptyState icon={Gem} title="Loading your plan…" hint="Fetching your subscription details."
        action={<Button size="sm" variant="secondary" onClick={onReload}>Retry</Button>} />
    );
  }

  // A flat owner inside a Whole Building plan has no plan of their own to manage — their building
  // administrator is the billing party. They get a plain statement of who covers them instead of
  // a price list. The server refuses the switch and the payment anyway (403 BUILDING_MANAGED_PLAN);
  // this only stops the UI offering buttons that can only fail.
  if (plan.building) {
    return <BuildingManagedPlan plan={plan} />;
  }

  const s = plan.subscription;
  const badge = planStatusBadge(s);
  const pendingPayment = payments.find((p) => p.status === "pending") || null;

  // ⚠️ A PENDING ROW IS NOT THE SAME AS MONEY RECEIVED.
  // The gateway checkout writes its row BEFORE redirecting to UddoktaPay, so an owner who backed
  // out — or just closed the tab — leaves one behind with nothing attached to it. Telling them
  // "we've received your payment, our team will review it" about that row is simply false, and it
  // is what this whole fix exists to stop.
  //
  // gateway_invoice_id is the test, because it is written only at fulfilment: present means the
  // gateway bound a real invoice to this row. A manual bKash row has no invoice id and never will,
  // but it is real by construction — the owner typed a transaction id off their own statement.
  const awaitingReview =
    pendingPayment && (pendingPayment.provider !== "uddoktapay" || !!pendingPayment.gateway_invoice_id)
      ? pendingPayment
      : null;
  // Gateway rows carry their identifier in a different column, and a manual row's may be absent on
  // an old record. Never interpolate this blind — String(null) printed the literal "txn null".
  const awaitingTxn = awaitingReview?.gateway_txn_id || awaitingReview?.txn_id || null;

  // Show the most recent rejection only if nothing newer (pending/approved) supersedes it.
  const latestPayment = payments[0] || null;
  const rejectedPayment = latestPayment?.status === "rejected" ? latestPayment : null;

  // Free tiers activate instantly; paid tiers go to the payment screen — online through the
  // gateway, or bKash then admin approval. Custom tiers use Contact us (their own button).
  async function choose(tier: SubscriptionTier) {
    if (Number(tier.price) > 0) {
      // Only block on a payment that genuinely blocks. An unfinished gateway attempt does not:
      // the checkout route retires a stale one and lets this through, so refusing here would be
      // the client inventing a lockout the server no longer has.
      if (awaitingReview) { toast.warning("You already have a payment awaiting approval."); return; }
      setPaymentTier(tier);
      return;
    }
    const isCurrent = tier.id === s.tierId;
    if (!(await confirmDialog({
      title: t(isCurrent ? "Renew {0}?" : "Switch to {0}?").replace("{0}", t(tier.name)),
      message: "Free plan — activation is instant.",
      confirmLabel: t(isCurrent ? "Renew" : "Switch"),
    }))) return;
    try {
      setBusy(tier.id);
      const res = await rentMasterFetch<{ success: boolean; message: string }>("/api/admin/subscription", {
        method: "POST", role: "owner", body: JSON.stringify({ tierId: tier.id }),
      });
      await onReload();
      toast.success(res.message || t("Plan updated."));
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(null); }
  }

  return (
    <div className="space-y-8">
      <PageHeader title="Your plan" subtitle="Manage your subscription, limits and renewals." />

      {/* Current plan summary */}
      <Card className="p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-tr from-primary to-accent text-btn-ink">
              {s.isFree ? <Sparkles className="h-5 w-5" /> : <Crown className="h-5 w-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-black text-heading">{t(s.tierName)}</span>
                <Badge tone={badge.tone}>{badge.label}</Badge>
              </div>
              <div className="text-xs text-muted">
                {s.isFree
                  ? t("Free · never expires")
                  : `${formatCurrency(s.price)} / ${t(s.interval)}`}
              </div>
            </div>
          </div>
          {!s.isFree && (
            <div className="flex items-center gap-2 text-sm text-fg">
              <CalendarClock className="h-4 w-4 text-subtle" />
              {s.status === "grace"
                ? <span className="text-warning">{t("Expired · {0}d grace left").replace("{0}", String(s.daysLeftInGrace))}</span>
                : s.status === "locked"
                  ? <span className="text-danger">{t("Lapsed on {0}").replace("{0}", formatDate(s.expiryDate))}</span>
                  : <span>
                      {t("Renews / expires {0}").replace("{0}", formatDate(s.expiryDate))}
                      {s.warnExpiringSoon ? ` · ${t("{0}d left").replace("{0}", String(s.daysUntilExpiry))}` : ""}
                    </span>}
            </div>
          )}
        </div>
      </Card>

      {/* Payment awaiting approval. Only for money that actually moved — see awaitingReview. */}
      {awaitingReview && (
        <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
          <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
          <div>
            <div className="font-bold text-warning">{t("Payment awaiting approval")}</div>
            <p className="mt-0.5 text-warning/90">
              {/* Two keys rather than one with an empty slot: a gateway payment has no typed
                  transaction id to quote, and "txn —" is noise in a sentence meant to reassure. */}
              {awaitingTxn
                ? t("We've received your payment for the {0} plan ({1}, txn {2}). Our team will review and activate it shortly.")
                    .replace("{0}", t(awaitingReview.tier_name || awaitingReview.tier_id))
                    .replace("{1}", formatCurrency(Number(awaitingReview.amount || 0)))
                    .replace("{2}", awaitingTxn)
                : t("We've received your payment for the {0} plan ({1}). Our team will review and activate it shortly.")
                    .replace("{0}", t(awaitingReview.tier_name || awaitingReview.tier_id))
                    .replace("{1}", formatCurrency(Number(awaitingReview.amount || 0)))}
            </p>
          </div>
        </div>
      )}

      {/* Last payment was rejected */}
      {!awaitingReview && rejectedPayment && (
        <div className="flex items-start gap-3 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
          <div>
            <div className="font-bold text-danger">{t("Your last payment could not be approved")}</div>
            <p className="mt-0.5 text-danger/90">
              {rejectedPayment.admin_notes
                ? t("Reason: {0}").replace("{0}", String(rejectedPayment.admin_notes))
                : t("Please review your payment details and try again.")}
              {" "}{t("You can submit a new payment below.")}
            </p>
          </div>
        </div>
      )}

      {/* Usage */}
      <div className="grid gap-4 sm:grid-cols-2">
        <UsageMeter label="Properties" current={plan.usage.properties.current} limit={plan.usage.properties.limit} icon={Building2} />
        <UsageMeter label="Tenants" current={plan.usage.tenants.current} limit={plan.usage.tenants.limit} icon={Users} />
      </div>

      {/* Available plans */}
      <div className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted">{t("Available plans")}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {[...plan.availableTiers]
            .sort((a, b) => (isContactTier(a) ? 1 : 0) - (isContactTier(b) ? 1 : 0) || Number(a.price) - Number(b.price))
            .map((tier) => {
            const isCurrent = tier.id === s.tierId;
            const contact = isContactTier(tier);
            const unlimitedP = tier.max_properties_allowed === -1;
            const unlimitedT = tier.max_tenants_allowed === -1;
            const pOver = !unlimitedP && plan.usage.properties.current > tier.max_properties_allowed;
            const tOver = !unlimitedT && plan.usage.tenants.current > tier.max_tenants_allowed;
            const blockedDowngrade = !isCurrent && (pOver || tOver);
            return (
              <Card key={tier.id} className={`p-6 ${isCurrent ? "border-primary/40" : ""} ${contact ? "border-accent/30" : ""}`}>
                <div className="flex items-center justify-between">
                  <div className="text-base font-black text-heading">{t(tier.name)}</div>
                  {isCurrent ? <Badge tone="indigo">Current</Badge> : contact ? <Badge tone="cyan">Custom</Badge> : null}
                </div>
                {/* A hidden plan only ever reaches this list as the owner's OWN plan (the server
                    filters the rest out), so say why nobody else is offered it. */}
                {tier.is_public === false && (
                  <p className="mt-1 text-xs text-subtle">{t("Arranged for your account — not publicly listed.")}</p>
                )}
                <div className="mt-1 text-2xl font-black text-heading">
                  {contact ? t("Contact us") : tier.price > 0 ? formatCurrency(discountedPrice(tier)) : t("Free")}
                  {!contact && tier.price > 0 && <span className="text-sm font-medium text-muted"> / {t(tenureLabel(tier))}</span>}
                </div>
                {/* Show the saving when the admin has put a discount on this plan. */}
                {!contact && tier.price > 0 && Number(tier.discount_percent || 0) > 0 && (
                  <div className="mt-1 flex items-center gap-2 text-xs">
                    <span className="text-subtle line-through">{formatCurrency(tier.price)}</span>
                    <Badge tone="emerald">{t("Save {0}%").replace("{0}", String(Number(tier.discount_percent)))}</Badge>
                  </div>
                )}
                {/* Database text: the English string is its own key -- see app/plans/page.tsx. */}
                {tier.description && <p className="mt-2 text-xs text-muted">{t(tier.description)}</p>}
                <ul className="mt-4 space-y-1.5 text-sm text-fg">
                  {contact ? (
                    <>
                      <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" />{t("Custom build for your entire building")}</li>
                      <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" />{t("Unlimited flats, owners & tenants")}</li>
                      <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" />{t("1 year free software maintenance & support")}</li>
                      <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" />{t("Custom features built for your building")}</li>
                      <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" />{t("Free app updates & new features")}</li>
                      <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" />{t("Content update support included")}</li>
                      <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" />{t("Your own domain name on request")}</li>
                      <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" />{t("Monthly or yearly contract from year 2")}</li>
                    </>
                  ) : (
                    <>
                      <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" />
                        {unlimitedP
                          ? t("Unlimited properties")
                          : t(tier.max_properties_allowed === 1 ? "Up to {0} property" : "Up to {0} properties")
                              .replace("{0}", String(tier.max_properties_allowed))}</li>
                      <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" />
                        {unlimitedT
                          ? t("Unlimited tenants")
                          : t(tier.max_tenants_allowed === 1 ? "Up to {0} tenant" : "Up to {0} tenants")
                              .replace("{0}", String(tier.max_tenants_allowed))}</li>
                      {/* Optional modules this plan bundles — no separate purchase needed. */}
                      {PLAN_ADDONS.filter((a) => addonsOnTier(tier).includes(a.key)).map((a) => (
                        <li key={a.key} className="flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-success" />{t(a.label)} {t("included")}
                        </li>
                      ))}
                      {/* A trial: say so up front, not only once the button is greyed out. */}
                      {tier.is_recurring === false && (
                        <li className="flex items-center gap-2 text-muted">
                          <Info className="h-4 w-4 text-subtle" />{t("One-time plan — can't be renewed")}
                        </li>
                      )}
                    </>
                  )}
                </ul>
                <div className="mt-5">
                  {contact ? (
                    <Button className="w-full" icon={ContactIcon} onClick={() => setContactTier(tier)}>
                      {t("Contact us")}
                    </Button>
                  ) : isCurrent && s.isFree ? (
                    <Button variant="secondary" className="w-full" disabled>{t("Current plan")}</Button>
                  ) : tier.oneTimeUsed ? (
                    /* A one-time plan they've already had. While they're still on it that means
                       "Current plan" with no Renew; once it has lapsed, it stays listed but
                       greyed so they can see why it isn't on offer. */
                    <>
                      <Button variant="secondary" className="w-full" disabled>
                        {isCurrent ? "Current plan" : "Already used"}
                      </Button>
                      <p className="mt-2 text-xs text-subtle">
                        {t(isCurrent
                          ? "This is a one-time plan. When it ends you'll move to the free plan — pick another plan to carry on."
                          : "You've already used this one-time plan.")}
                      </p>
                    </>
                  ) : blockedDowngrade ? (
                    <>
                      <Button variant="secondary" className="w-full" disabled>{t("Downgrade blocked")}</Button>
                      <p className="mt-2 text-xs text-danger">
                        {t("You use {0} properties / {1} tenants. Reduce to {2} / {3} first.")
                          .replace("{0}", String(plan.usage.properties.current))
                          .replace("{1}", String(plan.usage.tenants.current))
                          .replace("{2}", unlimitedP ? "∞" : String(tier.max_properties_allowed))
                          .replace("{3}", unlimitedT ? "∞" : String(tier.max_tenants_allowed))}
                      </p>
                    </>
                  ) : (
                    <Button
                      className="w-full"
                      variant={isCurrent ? "secondary" : tier.price > s.price ? "primary" : "secondary"}
                      icon={isCurrent ? undefined : ArrowUpCircle}
                      loading={busy === tier.id}
                      onClick={() => choose(tier)}
                    >
                      {t(isCurrent ? "Renew plan" : tier.price > s.price ? "Upgrade" : "Switch to this plan")}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
        <p className="text-xs text-subtle">
          {/* Was "activated after our team confirms your bKash payment", which stopped being true
              the day the gateway shipped — an online payment activates the plan itself. */}
          {t("Paying online activates your plan straight away. A bKash transfer is activated once our team confirms it. The free plan never expires; paid plans renew on their billing interval and get a {0}-day grace period after expiry. A one-time plan can only be taken once — when it ends you move to the free plan and choose again.")
            .replace("{0}", "10")}
        </p>
        {/* Same clarification as the public pricing page: on this card "maintenance" is the
            software contract, not the building's. */}
        {plan.availableTiers.some(isContactTier) && (
          <p className="text-xs text-subtle">{t("On the Whole Building plan, maintenance means maintenance and support of the Bari360 software — updates, fixes and help from our team. It is not building or property maintenance.")}</p>
        )}
      </div>

      <ContactModal open={!!contactTier} tier={contactTier} ownerName={ownerName} onClose={() => setContactTier(null)} />
      <PaymentModal
        tier={paymentTier}
        onClose={() => setPaymentTier(null)}
        onSubmitted={async () => { setPaymentTier(null); await loadPayments(); }}
      />
    </div>
  );
}

/* ============================================================ PAYMENT */
// Two ways to pay, and the admin decides which exist (Admin → Payment setup → Methods offered).
// This modal therefore has three shapes:
//   'manual'  — today's flow: pay-to details + a form for the transaction id.
//   'online'  — hand off to UddoktaPay; the plan activates by itself on the way back.
//   'choose'  — both are on, so ask first.
//
// `methods` comes from /api/admin/payment-config and is what actually WORKS, not what the admin
// intended: a gateway whose key has gone missing is reported as 'manual', so this component can
// never render a button that has nothing behind it.
function PaymentModal({
  tier, onClose, onSubmitted,
}: {
  tier: SubscriptionTier | null; onClose: () => void; onSubmitted: () => Promise<void>;
}) {
  const t = useT();
  const [config, setConfig] = useState<PaymentConfig | null>(null);
  const [senderMsisdn, setSenderMsisdn] = useState("");
  const [txnId, setTxnId] = useState("");
  const [amount, setAmount] = useState("");
  const [sending, setSending] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [couponQuote, setCouponQuote] = useState<CouponQuote | null>(null);
  const [couponPicker, setCouponPicker] = useState(false);
  const [available, setAvailable] = useState<AvailableCoupon[]>([]);
  const [loadingAvailable, setLoadingAvailable] = useState(false);
  const [applying, setApplying] = useState(false);
  const [redeeming, setRedeeming] = useState(false);
  // null until the config lands, so nothing flashes the wrong flow on open.
  const [picked, setPicked] = useState<"manual" | "online" | null>(null);
  const providerName = config?.provider || "bKash";

  const methods = config?.methods ?? "manual";
  // With only one method there is nothing to choose, so skip straight past the chooser.
  const view: "loading" | "choose" | "manual" | "online" =
    !config ? "loading"
    : methods === "manual" ? "manual"
    : methods === "uddoktapay" ? "online"
    : picked ?? "choose";

  useEffect(() => {
    setZoomed(false);
    setPicked(null);
    setCouponInput(""); setCouponQuote(null); setCouponPicker(false); setAvailable([]);
    if (!tier) return;
    setSenderMsisdn(""); setTxnId(""); setAmount(String(discountedPrice(tier)));
    (async () => {
      try {
        const res = await rentMasterFetch<{ data: PaymentConfig }>("/api/admin/payment-config", { role: "owner" });
        setConfig(res.data);
      } catch { setConfig(null); }
    })();
  }, [tier]);

  async function openPicker() {
    if (!tier) return;
    setCouponPicker(true);
    setLoadingAvailable(true);
    try {
      const res = await rentMasterFetch<{ data: { items: AvailableCoupon[] } }>(
        "/api/admin/coupons/available",
        { method: "POST", role: "owner", body: JSON.stringify({ tierId: tier.id }) },
      );
      setAvailable(res.data?.items || []);
    } catch (e: any) { toast.error(e.message); }
    finally { setLoadingAvailable(false); }
  }

  async function applyCoupon(codeArg?: string) {
    const code = (codeArg ?? couponInput).trim();
    if (!tier || !code) { toast.error(t("Enter a coupon code.")); return; }
    try {
      setApplying(true);
      const res = await rentMasterFetch<{ data: CouponQuote }>("/api/admin/coupons/apply", {
        method: "POST", role: "owner",
        body: JSON.stringify({ code, tierId: tier.id }),
      });
      setCouponQuote(res.data);
      setCouponInput(res.data.code);
      setAmount(String(res.data.payable));
      setCouponPicker(false);
      toast.success(t("Coupon applied — you saved {0}.").replace("{0}", formatCurrency(res.data.couponDiscount)));
    } catch (e: any) {
      setCouponQuote(null);
      setAmount(String(discountedPrice(tier)));
      toast.error(e.message);
    } finally { setApplying(false); }
  }

  function clearCoupon() {
    setCouponQuote(null);
    setCouponInput("");
    if (tier) setAmount(String(discountedPrice(tier)));
  }

  async function redeemCoupon() {
    if (!tier || !couponQuote) return;
    try {
      setRedeeming(true);
      await rentMasterFetch("/api/admin/payments/coupon-redeem", {
        method: "POST", role: "owner",
        body: JSON.stringify({ code: couponQuote.code, tierId: tier.id }),
      });
      toast.success(t("Coupon redeemed — your plan is now active."));
      await onSubmitted();
      onClose();
    } catch (e: any) { toast.error(e.message); }
    finally { setRedeeming(false); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    // The admin reconciles this against the bKash statement by number, so a typo here means a
    // payment that can't be matched and a plan that never activates.
    const parsedMsisdn = validatePhone(senderMsisdn, { required: true });
    if (!parsedMsisdn.ok) { toast.error(parsedMsisdn.error); return; }
    if (!txnId.trim()) { toast.error("Enter the bKash transaction id."); return; }
    try {
      setSending(true);
      await rentMasterFetch("/api/admin/payments", {
        method: "POST", role: "owner",
        body: JSON.stringify({
          tierId: tier?.id,
          amount: couponQuote ? couponQuote.payable : amount ? Number(amount) : undefined,
          ...(couponQuote ? { couponCode: couponQuote.code } : {}),
          senderMsisdn: parsedMsisdn.value,
          txnId: txnId.trim(),
        }),
      });
      toast.success("Payment submitted — we'll activate your plan once it's approved.");
      await onSubmitted();
    } catch (e: any) { toast.error(e.message); }
    finally { setSending(false); }
  }

  // Hand off to the gateway. `redirecting` is never cleared on success on purpose: the button
  // must stay busy until the browser actually leaves, or the owner taps it twice and starts two
  // checkouts — the second of which the server refuses with ALREADY_PENDING, leaving them stuck
  // behind their own abandoned payment.
  async function payOnline() {
    if (!tier) return;
    try {
      setRedirecting(true);
      const res = await rentMasterFetch<{ data: { paymentUrl: string } }>(
        "/api/admin/payments/uddoktapay/checkout",
        {
          method: "POST", role: "owner",
          body: JSON.stringify({ tierId: tier.id, ...(couponQuote ? { couponCode: couponQuote.code } : {}) }),
        },
      );
      if (!res.data?.paymentUrl) throw new Error(t("Online payment is not available right now."));
      // replace(), not href: the checkout is a dead end to come Back to — the return page is
      // where the browser should land, and a Back button pointing at a spent invoice is a trap.
      window.location.replace(res.data.paymentUrl);
    } catch (e: any) {
      toast.error(e.message);
      setRedirecting(false);
    }
  }

  const priceLabel = couponQuote
    ? formatCurrency(couponQuote.payable)
    : tier ? formatCurrency(discountedPrice(tier)) : "";

  return (
    <Modal open={!!tier} onClose={onClose}
      title={couponPicker ? "Choose a coupon" : "Complete your payment"}
      subtitle={tier ? `${tier.name} · ${formatCurrency(discountedPrice(tier))} / ${tenureLabel(tier)}` : undefined}>
      <div className="space-y-5">

        {couponPicker ? (
          /* ---- Coupon picker: active available codes + manual code entry ---- */
          <div className="space-y-4">
            <p className="text-xs text-muted">
              {t("Pick an offer below, or type a code you were given.")}
            </p>
            {loadingAvailable ? (
              <div className="flex items-center justify-center py-8"><Spinner className="h-6 w-6 text-primary" /></div>
            ) : available.length > 0 ? (
              <div className="space-y-2">
                {available.map((c) => (
                  <div key={c.code}
                    className="flex flex-wrap items-center gap-3 rounded-xl border border-line/[0.08] bg-overlay/[0.02] p-3.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Ticket className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-heading">{c.code}</span>
                        <Badge tone="emerald">
                          {c.discountType === "percent" ? `${c.discountValue}% off` : `${formatCurrency(c.discountValue)} off`}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-muted">
                        {t("Save {0} · Pay {1}").replace("{0}", formatCurrency(c.discount))
                          .replace("{1}", formatCurrency(c.payable))}
                        {c.usageMode === "single_per_user" ? ` · ${t("Once per owner")}` : ""}
                      </p>
                    </div>
                    <Button type="button" size="sm" loading={applying} onClick={() => void applyCoupon(c.code)}>
                      {t("Use")}
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-line/[0.12] bg-overlay/[0.02] px-4 py-6 text-center text-xs text-subtle">
                {t("No offers are listed for you right now. You can still enter a code below.")}
              </p>
            )}

            <div className="space-y-2 border-t border-line/[0.08] pt-4">
              <p className="text-xs font-bold text-heading">{t("Or enter a code")}</p>
              <div className="flex gap-2">
                <TextInput value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder={t("Enter coupon code")} />
                <Button type="button" loading={applying} variant="secondary" onClick={() => void applyCoupon()}>
                  {t("Apply")}
                </Button>
              </div>
            </div>
            <Button type="button" variant="ghost" onClick={() => setCouponPicker(false)} className="w-full">
              {t("Back")}
            </Button>
          </div>
        ) : (
          <>
        {view === "loading" && (
          <div className="flex items-center justify-center py-10"><Spinner className="h-6 w-6 text-primary" /></div>
        )}

        {/* ---- Applied coupon / entry point ---- */}
        {view !== "loading" && (
          <div className="space-y-2 rounded-xl border border-line/[0.08] bg-overlay/[0.02] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-heading">
                <Ticket className="h-4 w-4 text-primary" />
                {t("Have a coupon?")}
              </div>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => void openPicker()}
                  className="text-xs font-bold text-primary hover:underline">
                  {couponQuote ? t("Change coupon") : t("Browse coupons")}
                </button>
                {couponQuote && (
                  <Button type="button" variant="ghost" onClick={clearCoupon} aria-label={t("Remove coupon")}>
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
            {couponQuote && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-primary/10 px-3 py-2 text-xs">
                <span className="font-semibold text-primary">
                  {couponQuote.code} · {t("You save {0}").replace("{0}", formatCurrency(couponQuote.couponDiscount))}
                </span>
                <span className="font-bold text-heading">
                  {t("Payable")}: {formatCurrency(couponQuote.payable)}
                </span>
              </div>
            )}
          </div>
        )}

        {/* ---- 100% coupon: activate straight away, no payment needed ---- */}
        {view !== "loading" && couponQuote?.free && (
          <div className="space-y-3">
            <p className="text-xs text-muted">
              {t("This coupon covers the full price. Redeem it to activate your plan right away.")}
            </p>
            <Button onClick={redeemCoupon} loading={redeeming} icon={Ticket} className="w-full">
              {t("Redeem coupon")}
            </Button>
          </div>
        )}

        {/* ---- Both methods offered: ask which ---- */}
        {view === "choose" && !couponQuote?.free && (
          <div className="space-y-3">
            <p className="text-xs text-muted">{t("Choose how you would like to pay.")}</p>
            <button type="button" onClick={() => setPicked("online")}
              className="flex w-full items-center gap-3 rounded-xl border border-line/[0.1] bg-overlay/[0.02] p-4 text-left transition hover:border-primary/40">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <CreditCard className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-heading">{t("Pay online")}</span>
                <span className="mt-0.5 block text-[11px] text-subtle">
                  {t("Card, bKash, Nagad and more. Your plan turns on straight away.")}
                </span>
              </span>
            </button>
            <button type="button" onClick={() => setPicked("manual")}
              className="flex w-full items-center gap-3 rounded-xl border border-line/[0.1] bg-overlay/[0.02] p-4 text-left transition hover:border-primary/40">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-overlay/[0.06] text-muted">
                <Wallet className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-heading">
                  {t("Send the money yourself")}
                </span>
                <span className="mt-0.5 block text-[11px] text-subtle">
                  {t("Pay into our {0} number, then send us the transaction id. We activate it after checking.").replace("{0}", providerName)}
                </span>
              </span>
            </button>
          </div>
        )}

        {/* ---- Online ---- */}
        {view === "online" && !couponQuote?.free && (
          <div className="space-y-4">
            <div className="rounded-xl border border-line/[0.08] bg-overlay/[0.02] p-4 text-center">
              <div className="flex justify-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <CreditCard className="h-6 w-6" />
                </span>
              </div>
              <div className="mt-3 font-display text-2xl font-extrabold text-heading">{priceLabel}</div>
              <p className="mt-2 text-xs text-muted">
                {t("You will be taken to our payment partner to finish this securely. Your plan turns on as soon as the payment goes through.")}
              </p>
            </div>
            <Button onClick={payOnline} loading={redirecting} icon={CreditCard} className="w-full">
              Continue to payment
            </Button>
            {methods === "both" && (
              <Button variant="ghost" onClick={() => setPicked(null)} className="w-full">Choose another way to pay</Button>
            )}
          </div>
        )}

        {/* ---- Manual ---- */}
        {view === "manual" && !couponQuote?.free && (
        <>
        {/* Pay-to details */}

        <div className="rounded-xl border border-line/[0.08] bg-overlay/[0.02] p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-muted">{t("Pay with {0}").replace("{0}", providerName)}</div>
          {config?.qrUrl ? (
            <div className="mt-3 flex flex-col items-center gap-1">
              <button type="button" onClick={() => setZoomed(true)}
                className="rounded-lg ring-1 ring-line/10 transition hover:ring-primary/50"
                title={t("Tap to enlarge and scan")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={config.qrUrl} alt={`${providerName} QR code`} className="h-44 w-44 rounded-lg bg-white object-contain p-2" />
              </button>
              <span className="text-[11px] text-subtle">{t("Tap the QR to enlarge and scan")}</span>
            </div>
          ) : null}
          {config?.walletNumber ? (
            <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-overlay/[0.03] px-3 py-2">
              <div>
                <div className="text-[11px] text-subtle">{providerName} number</div>
                <div className="font-mono text-base font-bold text-heading">{config.walletNumber}</div>
              </div>
              <Button size="sm" variant="secondary" icon={Copy}
                onClick={() => { navigator.clipboard?.writeText(config.walletNumber); toast.success("Number copied."); }}>
                Copy
              </Button>
            </div>
          ) : null}
          {config?.instructions ? (
            <p className="mt-3 whitespace-pre-wrap text-xs text-muted">{config.instructions}</p>
          ) : null}
          {!config?.qrUrl && !config?.walletNumber && (
            <p className="mt-3 text-xs text-warning">{t("Payment details haven't been set up yet. Please contact us.")}</p>
          )}
        </div>

        {/* Enlarged QR lightbox — tap anywhere to close */}
        {zoomed && config?.qrUrl && (
          <div
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-black/80 p-6 backdrop-blur-sm"
            onClick={() => setZoomed(false)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={config.qrUrl} alt={`${providerName} QR code`}
              className="max-h-[80vh] w-auto max-w-[90vw] rounded-2xl bg-white object-contain p-4 shadow-2xl" />
            <span className="text-sm text-heading/80">{t("Tap anywhere to close")}</span>
          </div>
        )}

        {/* Proof of payment */}
        <form onSubmit={submit} className="space-y-4">
          <p className="text-xs text-muted">{t("After paying, enter your payment details below so we can verify and activate your plan.")}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <PhoneField label="Mobile number you paid from" required
              value={senderMsisdn} onChange={setSenderMsisdn} />
            <Field label="Amount (৳)">
              <TextInput type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={String(tier?.price ?? "")} />
            </Field>
          </div>
          <Field label="bKash transaction id" required>
            <TextInput value={txnId} onChange={(e) => setTxnId(e.target.value)} placeholder="e.g. 8N7A6B5C4D" required />
          </Field>
          <Button type="submit" loading={sending} icon={CircleDollarSign} className="w-full">Submit for approval</Button>
          {methods === "both" && (
            <Button variant="ghost" onClick={() => setPicked(null)} className="w-full">Choose another way to pay</Button>
          )}
        </form>
        </>
        )}
          </>
        )}
      </div>
    </Modal>
  );
}

/* ============================================================ CONTACT US */
// Shared enquiry form. Opened from the Plan tab for a "contact us" tier, and from the
// Staff tab to ask for the Staff add-on — hence `open` is explicit rather than derived
// from `tier`, and `subject`/`prefill` cover the tier-less case.
function ContactModal({
  open, tier, subject, prefill, ownerName, onClose,
}: {
  open: boolean;
  tier?: SubscriptionTier | null;
  subject?: string;
  prefill?: string;
  ownerName: string | null;
  onClose: () => void;
}) {
  const t = useT();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  // Prefill the sender name and a starter message whenever the modal opens.
  useEffect(() => {
    if (!open) return;
    setName(ownerName || "");
    setMessage(
      prefill ?? (tier ? t("I'm interested in the {plan} plan. Please get in touch.").replace("{plan}", t(tier.name)) : "")
    );
    setEmail(""); setPhone("");
  }, [open, tier, prefill, ownerName]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) { toast.error(t("Please add a message.")); return; }
    // Both optional — but this is how the team replies, so anything supplied must be reachable.
    const parsedEmail = validateEmail(email);
    if (!parsedEmail.ok) { toast.error(parsedEmail.error); return; }
    const parsedPhone = validatePhone(phone);
    if (!parsedPhone.ok) { toast.error(parsedPhone.error); return; }
    try {
      setSending(true);
      await rentMasterFetch("/api/admin/contact-messages", {
        method: "POST", role: "owner",
        body: JSON.stringify({
          name: name.trim(), email: parsedEmail.value, phone: parsedPhone.value,
          tierId: tier?.id, message: message.trim(),
        }),
      });
      toast.success(t("Thanks — our team will reach out to you soon."));
      onClose();
    } catch (e: any) { toast.error(e.message); }
    finally { setSending(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title="Contact us"
      subtitle={subject ?? (tier ? `${t("Enquiry about the")} ${t(tier.name)}` : undefined)}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Your name">
            <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
          </Field>
          <PhoneField label="Phone" value={phone} onChange={setPhone} />
        </div>
        <EmailField label="Email" value={email} onChange={setEmail} />
        <Field label="Message" required>
          <TextArea rows={4} required value={message} onChange={(e) => setMessage(e.target.value)}
            placeholder="Tell us about your building and what you need…" />
        </Field>
        <Button type="submit" loading={sending} icon={Send} className="w-full">Send enquiry</Button>
      </form>
    </Modal>
  );
}

/* ============================================================ OVERVIEW */
// The Overview is a HUB, not a report: a landlord strip, the two numbers that decide whether
// today needs any action, and a launcher for every other tab. It deliberately no longer repeats
// Properties/Tenants as headline statistics — those counts now ride on the tiles that open them,
// which is one place instead of two that can disagree.

/** Remembers whether the Overview body is expanded. Per browser, per device. */
const OVERVIEW_OPEN_KEY = "bari360-overview-open";

type TileTone = "neutral" | "primary" | "success" | "warning" | "danger";

function OverviewTab({
  properties, tenants, ledgers, metrics, plan, nav, onNavigate, onQuickInvoice, sessionName,
  onAddProperty, onAddTenant, payToReady,
}: {
  properties: Property[]; tenants: Tenant[]; ledgers: BillingLedger[];
  metrics: {
    occupied: number; selfOccupied: number; vacant: number; lettable: number;
    monthlyRevenue: number; outstanding: number; unpaidCount: number; openTickets: number;
  };
  plan: SubscriptionResponse | null;
  /** The shell's own nav array. The tile grid is built from it so the two can never disagree
   *  about what exists, what it is called, or what its badge says. */
  nav: NavItem[];
  onNavigate: (key: string) => void;
  onQuickInvoice: () => void;
  onAddProperty: () => void;
  onAddTenant: () => void;
  payToReady: boolean;
  sessionName?: string;
}) {
  const t = useT();
  const { dismissed: onboardingDismissed, dismiss: dismissOnboarding } = useOnboardingDismiss("owner");

  // Collapse state. Initialised to `true` and corrected on mount rather than read from storage
  // during render: reading localStorage while rendering desynchronises the server-rendered HTML
  // from the client's first paint. Someone who collapsed it sees one frame of the expanded
  // layout — a flicker of POSITION, which is why this can be a plain effect while the language
  // switch in lib/i18n.tsx needs a layout effect to avoid a flash of the wrong words.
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

  // Which number the Properties tile reports. A LENS on the same portfolio, not a filter: nothing
  // is hidden anywhere else on the screen, and the tile still opens the full Properties tab.
  const [lens, setLens] = useState<"all" | "occupied">("all");

  // Out of the LETTABLE units. A flat the owner lives in is not a unit they failed to fill, so
  // counting it against them makes the number mean nothing (see the metrics memo above).
  const occupancyPct = metrics.lettable
    ? Math.round((metrics.occupied / metrics.lettable) * 100)
    : 0;

  // Reuses the Plan tab's own status vocabulary rather than hard-coding a green "Active" pill —
  // an owner in grace or already lapsed must not be told they are fine on the very first row of
  // the dashboard. "Active" alone reads as a system state; here it is describing the person.
  const status = plan ? planStatusBadge(plan.subscription) : null;
  const statusLabel = !status ? "Landlord" : status.label === "Active" ? "Active Landlord" : status.label;

  // "Toky Manjil (1 unit)". Whole phrases either side of the assembly — a bare "unit" is not a
  // translatable string, and the parentheses are punctuation, not copy.
  const unitCount = t(properties.length === 1 ? "{0} unit" : "{0} units")
    .replace("{0}", String(properties.length));
  const portfolioLine = properties.length
    ? `${properties[0].name} (${unitCount})`
    : t("No properties yet");

  // How each tile presents itself, keyed by nav key. Everything else about a tile — its label,
  // icon, badge and locked flag — comes straight off the nav item.
  const tileMeta: Record<string, { sub: string; tone: TileTone; trailing?: ReactNode }> = {
    properties: {
      tone: "neutral",
      sub: lens === "occupied"
        ? t("{0} occupied").replace("{0}", String(metrics.occupied))
        : t("{0} registered").replace("{0}", String(properties.length)),
    },
    tenants: {
      tone: "neutral",
      sub: t(tenants.length === 1 ? "{0} resident" : "{0} residents").replace("{0}", String(tenants.length)),
    },
    billing: { tone: "danger", sub: t("{0} due").replace("{0}", formatCurrency(metrics.outstanding)) },
    maintenance: { tone: "warning", sub: t("{0} active").replace("{0}", String(metrics.openTickets)) },
    notices: { tone: "neutral", sub: t("Send alerts") },
    // NOT "auto SMS" — this app has no SMS transport at all. Reminders are scheduled push.
    reminders: { tone: "success", sub: t("Scheduled push") },
    staff: { tone: "neutral", sub: t("Guards & maids") },
    accounts: { tone: "primary", sub: t("Ledger & dues") },
    "service-charge": { tone: "neutral", sub: t("Building dues") },
    plan: { tone: "warning", sub: plan?.subscription.tierName ?? t("Your subscription") },
    support: {
      tone: "success",
      sub: t("24/7 Call line"),
      trailing: <Phone className="h-4 w-4 shrink-0 text-success" aria-hidden />,
    },
    settings: { tone: "neutral", sub: t("Preferences") },
  };

  // Every tab except this one. Order, labels, badges and the add-on crowns all come from nav,
  // whose order already matches the design.
  const tiles = nav.filter((n) => n.key !== "overview");

  // Completion is derived from real data, so the card can never claim a step is done when the
  // account has nothing to show. A dismissed card stays hidden on this device only.
  const onboardingSteps: OnboardingStepView[] = [
    {
      label: t("Add your first property"),
      help: t("A property is a unit you rent out. Add one before tenants or bills."),
      actionLabel: t("Add property"),
      done: properties.length > 0,
      onGo: onAddProperty,
    },
    {
      label: t("Add a tenant"),
      help: t("Tenants sign in with a phone number and passcode you give them."),
      actionLabel: t("Add tenant"),
      done: tenants.length > 0,
      onGo: onAddTenant,
    },
    {
      label: t("Create a rent invoice"),
      help: t("Bills the tenant for this month's rent."),
      actionLabel: t("Create invoice"),
      done: ledgers.length > 0,
      onGo: onQuickInvoice,
    },
    {
      label: t("Set payment details"),
      help: t("Add your account or QR so tenants know where to pay."),
      actionLabel: t("Set payment details"),
      done: payToReady,
      onGo: () => onNavigate("settings"),
    },
  ];

  return (
    <div className="space-y-3">
      {/* ---- Who is signed in, what they own, and the one action worth a shortcut ---- */}
      <Card className="flex items-center gap-3 p-3.5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Badge tone={status?.tone ?? "slate"}>{statusLabel}</Badge>
            {sessionName && (
              <span className="truncate text-sm font-bold text-heading">{sessionName}</span>
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
            <span className="truncate">{portfolioLine}</span>
            {properties.length > 0 && (
              <>
                {/* A drawn dot, not a &middot; character: a punctuation-only text node is copy
                    as far as check-i18n is concerned, and there is nothing here to translate. */}
                <span className="h-1 w-1 shrink-0 rounded-full bg-faint" aria-hidden />
                <span className="font-bold text-success">
                  {t("{0}% Occupied").replace("{0}", String(occupancyPct))}
                </span>
              </>
            )}
          </div>
        </div>
        <Button icon={Plus} onClick={onQuickInvoice} className="shrink-0 rounded-full">Invoice</Button>
      </Card>

      {!onboardingDismissed && (
        <OnboardingChecklist
          title={t("Get started with Bari360")}
          subtitle={t("Four quick steps to get your rent flowing. You can hide this at any time.")}
          steps={onboardingSteps}
          onDismiss={dismissOnboarding}
        />
      )}
      <HelpCard role="owner"
        description={t("Short guides on adding properties, tenants, invoices and getting paid.")} />

      {/* ---- The section header, which is also its collapse control ---- */}
      <SectionBanner
        title="Overview"
        badgeLabel="Live"
        subtitle="Summary of rent, properties & finances"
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
              label="Monthly rent"
              icon={CircleDollarSign}
              value={formatCurrency(metrics.monthlyRevenue)}
              sub={t("Expected / month")}
            />
            <MetricCard
              tone="danger"
              label="Outstanding"
              icon={TriangleAlert}
              value={formatCurrency(metrics.outstanding)}
              sub={t(metrics.unpaidCount === 1 ? "{0} unpaid invoice" : "{0} unpaid invoices")
                .replace("{0}", String(metrics.unpaidCount))}
            />
          </div>

          {/* ---- Occupancy, in one line, with the lens for the Properties tile ---- */}
          <Card className="flex items-center gap-2.5 p-3.5">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-success" aria-hidden />
            <span className="min-w-0 flex-1 text-[13px] font-bold text-heading">
              {t("Occupancy: {0}% ({1} of {2} units filled)")
                .replace("{0}", String(occupancyPct))
                .replace("{1}", String(metrics.occupied))
                .replace("{2}", String(metrics.lettable))}
            </span>
            <div className="flex shrink-0 rounded-full border border-success/30 bg-success/10 p-0.5 text-[10px] font-bold">
              {(["all", "occupied"] as const).map((key) => (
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
                  {t(key === "all" ? "All" : "Occupied")}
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
                  // The lens only ever changes what the Properties tile reports.
                  badge={item.key === "properties" && lens === "occupied" ? metrics.occupied : item.badge}
                  locked={item.locked}
                  trailing={meta?.trailing}
                  onClick={() => onNavigate(item.key)}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================ PROPERTIES */
function PropertiesTab({ properties, disabledIds, onUpgrade, onAdd, onEdit, onVacate, onSelfOccupy, onCharges, onHistory }: {
  properties: Property[]; disabledIds: string[]; onUpgrade: () => void; onAdd: () => void;
  onEdit: (p: Property) => void; onVacate: (p: Property) => void;
  onSelfOccupy: (p: Property, next: boolean) => void;
  onCharges: (p: Property) => void; onHistory: (p: Property) => void;
}) {
  const t = useT();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const filtered = q
    ? properties.filter((p) =>
        [p.name, p.address, p.flat_no, p.id].some((v) => String(v ?? "").toLowerCase().includes(q)))
    : properties;
  return (
    <div className="space-y-6">
      <PageHeader
        title="Properties"
        subtitle="Every unit in your real-estate inventory."
        action={<Button icon={Plus} onClick={onAdd}>Add property</Button>}
      />
      {properties.length === 0 ? (
        <EmptyState icon={Building2} title="No properties yet"
          hint="Register your first unit to start onboarding tenants and billing rent."
          action={<Button icon={Plus} onClick={onAdd}>Add property</Button>} />
      ) : (
        <>
        <SearchInput value={query} onChange={setQuery} placeholder="Search by name, address or flat…" />
        {filtered.length === 0 ? (
          <EmptyState icon={Building2} title="No matches" hint={`No properties match "${query}".`} />
        ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => {
            const disabled = disabledIds.includes(p.id);
            return (
            <Card key={p.id} hover={!disabled} className={`flex flex-col gap-4 p-5 ${disabled ? "opacity-60" : ""}`}>
              <div className="flex items-start justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Home className="h-5 w-5" />
                </div>
                {/* disabled > occupied > self-occupied > vacant. "Occupied" in Bangla is literally
                    "has been rented", so a self-occupied flat needs its own word, not that one. */}
                {disabled ? (
                  <Badge tone="rose">Disabled</Badge>
                ) : !p.is_vacant ? (
                  <Badge tone="emerald">Occupied</Badge>
                ) : p.is_self_occupied ? (
                  <Badge tone="indigo">Self-occupied</Badge>
                ) : (
                  <Badge tone="amber">Vacant</Badge>
                )}
              </div>
              <div>
                <h3 className="font-bold text-heading">{p.name}</h3>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                  <MapPin className="h-3.5 w-3.5" /> {p.address}
                </p>
              </div>
              <div className="flex items-center justify-between border-t border-line/[0.06] pt-3 text-xs text-subtle">
                <span>{t("Flat")} <span className="font-semibold text-fg">{p.flat_no}</span></span>
                <span className="font-mono">{p.id.slice(0, 8)}…</span>
              </div>
              {disabled ? (
                <Button size="sm" variant="secondary" icon={ArrowUpCircle} onClick={onUpgrade} className="w-full">
                  Upgrade to re-enable
                </Button>
              ) : (
                <>
                  <div className="flex gap-2">
                    <Button size="sm" variant="secondary" icon={Pencil} onClick={() => onEdit(p)} className="flex-1">Edit</Button>
                    <Button size="sm" variant="secondary" icon={CircleDollarSign} onClick={() => onCharges(p)} className="flex-1">Charges</Button>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" icon={History} onClick={() => onHistory(p)} className="flex-1">History</Button>
                    {!p.is_vacant && (
                      <Button size="sm" variant="ghost" icon={DoorOpen} onClick={() => onVacate(p)} className="flex-1">Vacate</Button>
                    )}
                    {/* Only a flat inside a building. A self-occupied unit has no tenant to vacate,
                        so it gets the opposite action instead. */}
                    {p.is_vacant && p.is_building_flat && (
                      <Button size="sm" variant="ghost" icon={Home}
                        onClick={() => onSelfOccupy(p, !p.is_self_occupied)} className="flex-1">
                        {t(p.is_self_occupied ? "Mark available" : "I live here")}
                      </Button>
                    )}
                  </div>
                </>
              )}
            </Card>
            );
          })}
        </div>
        )}
        </>
      )}
    </div>
  );
}

/* ============================================================ TENANTS */

// The tenant list renders twice — a desktop table and a mobile card list. These two controls live
// in both, so they're shared components: inlining them once let the mobile layout silently miss the
// login toggle and the passcode pending state entirely.

// Only meaningful for an unassigned tenant: with no property they're locked out of the resident
// portal by default, and this is the owner's per-tenant exception.
function LoginAccessToggle({ tenant, onToggle }: { tenant: Tenant; onToggle: (t: Tenant) => void }) {
  const allowed = tenant.allow_login_unassigned;
  return (
    <button
      onClick={() => onToggle(tenant)}
      title={allowed
        ? "Signed-in access is allowed. Click to block it."
        : "Blocked from signing in. Click to allow it anyway."}
      className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
        allowed
          ? "bg-success/10 text-success hover:bg-success/20"
          : "bg-danger/10 text-danger hover:bg-danger/20"
      }`}
    >
      {allowed
        ? <><KeyRound className="h-3 w-3" /> Login allowed</>
        : <><Lock className="h-3 w-3" /> Login blocked</>}
    </button>
  );
}

function ResetPasscodeButton({
  tenant, onReset, pending, label = "Reset",
}: { tenant: Tenant; onReset: (t: Tenant) => void; pending: boolean; label?: string }) {
  const t = useT();
  return (
    <button
      onClick={() => onReset(tenant)}
      disabled={pending}
      title={t("Generate a new login passcode")}
      className="inline-flex items-center gap-1.5 rounded-lg bg-overlay/[0.04] px-2 py-1 text-xs text-fg transition hover:bg-overlay/[0.08] hover:text-heading disabled:pointer-events-none disabled:opacity-50"
    >
      {pending ? <Spinner className="h-3 w-3" /> : <RotateCcw className="h-3 w-3" />} {label}
    </button>
  );
}

function TenantsTab({
  tenants, properties, disabledIds, onUpgrade, onAdd, onEdit, onDocs, onResetPasscode, onInvite, onToggleLogin,
  isPending,
}: {
  tenants: Tenant[]; properties: Property[]; disabledIds: string[]; onUpgrade: () => void; onAdd: () => void;
  onEdit: (t: Tenant) => void; onDocs: (t: Tenant) => void; onResetPasscode: (t: Tenant) => void;
  onInvite: (t: Tenant) => void;
  onToggleLogin: (t: Tenant) => void;
  isPending: (key: string) => boolean;
}) {
  const t = useT();
  const propName = (id: string | null) => (id ? properties.find((p) => p.id === id)?.name : undefined);
  const isDisabled = (id: string) => disabledIds.includes(id);
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const filtered = q
    ? tenants.filter((t) =>
        [t.name, t.phone, t.properties?.name ?? propName(t.property_id)].some((v) =>
          String(v ?? "").toLowerCase().includes(q)))
    : tenants;
  return (
    <div className="space-y-6">
      <PageHeader
        title="Tenants"
        subtitle="Onboarded residents and their access credentials."
        action={<Button icon={Plus} onClick={onAdd}>Onboard tenant</Button>}
      />
      {tenants.length === 0 ? (
        <EmptyState icon={Users} title="No tenants onboarded"
          hint="Add a tenant to a property. A temporary passcode (last 4 phone digits) is generated automatically."
          action={<Button icon={Plus} onClick={onAdd}>Onboard tenant</Button>} />
      ) : (
        <>
          <SearchInput value={query} onChange={setQuery} placeholder="Search by name, phone or property…" />
          {filtered.length === 0 ? (
            <EmptyState icon={Users} title="No matches" hint={`No tenants match "${query}".`} />
          ) : (
          <DataTable
            rows={filtered}
            rowKey={(tn) => tn.id}
            rowClassName={(tn) => (isDisabled(tn.id) ? "opacity-60" : undefined)}
            columns={[
              { key: "resident", label: "Resident", slot: "title",
                cell: (tn) => (
                  <>
                    <span className="flex items-center gap-2 font-semibold text-heading">
                      {tn.name}{isDisabled(tn.id) && <Badge tone="rose">Disabled</Badge>}
                    </span>
                    <span className="flex items-center gap-1 text-xs font-normal text-subtle">
                      <Phone className="h-3 w-3" /> {tn.phone}
                    </span>
                  </>
                ) },
              { key: "rent", label: "Rent", slot: "meta",
                cell: (tn) => (
                  <span className="font-semibold text-success">{formatCurrency(tn.monthly_rent)}</span>
                ) },
              // No slot: the cell can contain LoginAccessToggle, and nothing interactive may sit
              // inside the card's header button.
              { key: "property", label: "Property", className: "text-fg",
                cell: (tn) =>
                  tn.properties?.name ?? propName(tn.property_id) ?? (
                    // No property = no portal access by default. Offer the override here, where
                    // the owner can see *why* it applies.
                    <span className="inline-flex flex-col items-end gap-1.5 md:items-start">
                      <Badge tone="amber">Unassigned</Badge>
                      <LoginAccessToggle tenant={tn} onToggle={onToggleLogin} />
                    </span>
                  ) },
              { key: "due", label: "Due day", className: "text-fg",
                cell: (tn) => ordinalDay(tn.due_date) },
              { key: "passcode", label: "Passcode",
                cell: (tn) => (
                  <ResetPasscodeButton
                    tenant={tn}
                    onReset={onResetPasscode}
                    pending={isPending(`passcode:${tn.id}`)}
                  />
                ) },
            ]}
            actions={{
              label: "Actions",
              items: (tn) =>
                isDisabled(tn.id)
                  ? [{ label: "Upgrade", icon: ArrowUpCircle, tone: "neutral", onClick: onUpgrade }]
                  : [
                      { label: t("Invite on WhatsApp"), icon: Send, tone: "primary", onClick: () => onInvite(tn) },
                      { label: "Edit", icon: Pencil, tone: "neutral", onClick: () => onEdit(tn) },
                      { label: "Docs", icon: FileText, tone: "neutral", onClick: () => onDocs(tn) },
                    ],
            }}
          />
          )}
        </>
      )}
    </div>
  );
}

/* ============================================================ BILLING */
function BillingTab({
  ledgers, payments, outstanding, onCreate, onUnpaid, onSent, onPaid, onHistory,
  onReceipt, onTenantCopy, onSignature, hasSignature,
}: {
  ledgers: BillingLedger[]; payments: BillingPayment[]; outstanding: number;
  onCreate: () => void;
  onUnpaid: (l: BillingLedger) => void;
  onSent: (id: string, s: PaymentStatus) => void;
  onPaid: (l: BillingLedger) => void;
  onHistory: (l: BillingLedger) => void;
  onReceipt: (l: BillingLedger) => void;
  /** Offered only on a settled invoice — the tenant's own copy of the receipt, ready to send. */
  onTenantCopy: (l: BillingLedger) => void;
  onSignature: () => void; hasSignature: boolean;
}) {
  const t = useT();
  const paymentCount = (id: string) => payments.filter((p) => p.ledger_id === id).length;
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const filtered = q
    ? ledgers.filter((l) =>
        [l.tenants?.name, formatMonth(l.billing_month), l.billing_month, l.payment_status].some((v) =>
          String(v ?? "").toLowerCase().includes(q)))
    : ledgers;
  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing ledger"
        subtitle="Generate rent invoices and track payment status."
        action={
          <div className="flex gap-2">
            <Button variant="secondary" icon={PenLine} onClick={onSignature}>
              {hasSignature ? "Signature" : "Add signature"}
            </Button>
            <Button icon={Plus} onClick={onCreate}>Create invoice</Button>
          </div>
        }
      />
      <PaymentClaimsPanel source="rent" />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <StatCard label="Invoices" value={ledgers.length} accent="indigo" />
        <StatCard label="Outstanding" value={formatCurrency(outstanding)} accent="rose" />
        {/* Money actually received, including part-payments on invoices that aren't settled yet. */}
        <StatCard label="Collected"
          value={formatCurrency(ledgers.reduce((s, l) => s + Number(l.amount_paid || 0), 0))}
          accent="emerald" />
      </div>

      {ledgers.length === 0 ? (
        <EmptyState icon={ReceiptText} title="No invoices yet"
          hint="Create your first rent invoice for a tenant."
          action={<Button icon={Plus} onClick={onCreate}>Create invoice</Button>} />
      ) : (
        <>
        <SearchInput value={query} onChange={setQuery} placeholder="Search by tenant, month or status…" />
        {filtered.length === 0 ? (
          <EmptyState icon={ReceiptText} title="No matches" hint={`No invoices match "${query}".`} />
        ) : (
        <DataTable
          rows={filtered}
          rowKey={(l) => l.id}
          minWidth="min-w-[640px]"
          columns={[
            { key: "tenant", label: "Tenant / Month", slot: "title",
              cell: (l) => (
                <>
                  <span className="block font-semibold text-heading">{l.tenants?.name ?? "Tenant"}</span>
                  <span className="block text-xs font-normal text-subtle">{formatMonth(l.billing_month)}</span>
                </>
              ) },
            { key: "rent", label: "Rent", className: "text-fg",
              cell: (l) => formatCurrency(l.rent_amount) },
            { key: "extras", label: "Extras", className: "text-fg",
              cell: (l) => (
                <>
                  {formatCurrency(Number(l.service_charge) + Number(l.extra_charge))}
                  {Number(l.discount) > 0 && (
                    <span className="ml-1 text-xs text-success">−{formatCurrency(l.discount)}</span>
                  )}
                </>
              ) },
            { key: "total", label: "Total", slot: "meta",
              className: "font-bold text-heading",
              cell: (l) => <span className="font-bold text-heading">{formatCurrency(l.total_payable)}</span> },
            { key: "status", label: "Status", slot: "badge",
              cell: (l) => (
                <>
                  <span className="flex items-center gap-1.5">
                    <Badge tone={statusTone[l.payment_status]}>{l.payment_status}</Badge>
                    {/* Says why the buttons on this row are dead, so a locked invoice reads as
                        deliberate rather than broken. On a phone the same thing is said in words,
                        under the buttons — see the `hint` on the three status actions. */}
                    {l.payment_status === "paid" && (
                      <span title={t("Settled — this invoice is locked")} className="text-subtle">
                        <Lock className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </span>
                  {l.payment_status === "paid" && l.paid_at && (
                    <span className="mt-1 block text-xs text-subtle">
                      {t("on {0}").replace("{0}", formatDate(l.paid_at))}
                    </span>
                  )}
                  {l.payment_status === "partial" && (
                    <span className="mt-1 block text-xs text-subtle">
                      {t("{0} of {1}")
                        .replace("{0}", formatCurrency(l.amount_paid))
                        .replace("{1}", formatCurrency(l.total_payable))}
                    </span>
                  )}
                </>
              ) },
          ]}
          actions={{
            label: "Mark as",
            items: (l) => {
              // Settled = frozen. The status is a record of money the owner has confirmed, so from
              // here neither side may move it; only the history (read-only) and the receipts stay
              // live. Mirrored server-side — see SETTLED_INVOICE_ERROR.
              const locked = l.payment_status === "paid";
              const lockedHint = "Settled — this invoice is locked";
              const n = paymentCount(l.id);
              return [
                { label: "Receipt & share", icon: Receipt, tone: "primary", onClick: () => onReceipt(l) },
                // The tenant's own copy, sendable over WhatsApp. Only once the money is confirmed
                // — before that there is nothing to give a receipt for.
                locked && { label: "Share tenant copy", icon: Share2, tone: "success", onClick: () => onTenantCopy(l) },
                n > 0 && { label: "Payments", icon: History, tone: "neutral", count: n, onClick: () => onHistory(l) },
                { label: "Unpaid", icon: Circle, tone: "danger",
                  active: l.payment_status === "unpaid", disabled: locked, hint: lockedHint,
                  onClick: () => onUnpaid(l) },
                { label: "Sent", icon: Send, tone: "warning",
                  active: l.payment_status === "sent", disabled: locked, hint: lockedHint,
                  onClick: () => onSent(l.id, "sent") },
                // Asks for the amount and date, so rent paid in parts can be recorded part by
                // part — until the invoice settles, after which it is frozen (no late top-ups,
                // no corrections).
                { label: "Payment received", icon: CheckCircle2, tone: "success",
                  active: l.payment_status === "paid", disabled: locked, hint: lockedHint,
                  onClick: () => onPaid(l) },
              ];
            },
          }}
        />
        )}
        </>
      )}
    </div>
  );
}


/* ============================================================ MAINTENANCE */
function MaintenanceTab({ logs, onUpdate }: { logs: MaintenanceLog[]; onUpdate: (m: MaintenanceLog) => void }) {
  const t = useT();
  return (
    <div className="space-y-6">
      <PageHeader title="Maintenance requests" subtitle="Incident tickets reported across your portfolio." />
      {logs.length === 0 ? (
        <EmptyState icon={Wrench} title="No maintenance tickets" hint="When tenants report issues, they'll appear here." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {logs.map((m) => (
            <Card key={m.id} className="flex flex-col gap-3 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-warning/10 p-2 text-warning"><TriangleAlert className="h-4 w-4" /></div>
                  <h3 className="font-bold text-heading">{m.issue_title}</h3>
                </div>
                <Badge tone={priorityTone[m.priority_level]}>{m.priority_level}</Badge>
              </div>
              {m.issue_description && <p className="text-sm leading-relaxed text-muted">{m.issue_description}</p>}
              <AttachmentStrip raw={m.attachment_file_url} />
              {m.resolution_remarks && (
                <div className="rounded-lg border border-line/[0.06] bg-overlay/[0.03] px-3 py-2 text-xs text-fg">
                  <span className="font-semibold text-muted">{t("Owner note:")}</span>{m.resolution_remarks}
                </div>
              )}
              <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line/[0.06] pt-3 text-xs text-subtle">
                <span>{m.properties?.name ?? "Property"}</span>
                {m.tenants?.name && <span>· {m.tenants.name}</span>}
                <span>· {formatDate(m.created_at)}</span>
                <Badge tone={maintStatusTone[m.resolution_status]} className="ml-auto">
                  {m.resolution_status.replace("_", " ")}
                </Badge>
              </div>
              <Button size="sm" variant="secondary" icon={Pencil} onClick={() => onUpdate(m)} className="w-full">
                Update status
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================================ SUPPORT TICKETS */
function SupportTab({ tickets, onCreate }: { tickets: SupportTicket[]; onCreate: () => void }) {
  const t = useT();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Support"
        subtitle="Raise an issue or a question with the Bari360 admin team."
        action={<Button icon={Plus} onClick={onCreate}>Raise a ticket</Button>}
      />
      {tickets.length === 0 ? (
        <EmptyState
          icon={LifeBuoy}
          title="No support tickets"
          hint="Stuck on something? Raise a ticket and an admin will pick it up."
          action={<Button icon={Plus} onClick={onCreate}>Raise a ticket</Button>}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {tickets.map((tk) => (
            <Card key={tk.id} className="flex flex-col gap-3 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-primary/10 p-2 text-primary"><LifeBuoy className="h-4 w-4" /></div>
                  <div>
                    <h3 className="font-bold text-heading">{tk.subject}</h3>
                    <span className="text-[11px] font-semibold text-subtle">#{tk.ticket_no}</span>
                  </div>
                </div>
                <Badge tone={priorityTone[tk.priority]}>{tk.priority}</Badge>
              </div>
              <p className="text-sm leading-relaxed text-muted">{tk.description}</p>
              <AttachmentStrip raw={tk.attachment_file_url} />
              {tk.admin_remarks && (
                <div className="rounded-lg border border-primary/20 bg-primary/[0.06] px-3 py-2 text-xs text-fg">
                  <span className="flex items-center gap-1.5 font-semibold text-primary">
                    <MessageSquare className="h-3.5 w-3.5" /> {t("Admin response")}
                  </span>
                  <p className="mt-1 leading-relaxed">{tk.admin_remarks}</p>
                </div>
              )}
              <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line/[0.06] pt-3 text-xs text-subtle">
                <span>{ticketCategoryLabel[tk.category]}</span>
                <span>{t("· Raised {0}").replace("{0}", formatDate(tk.created_at))}</span>
                {tk.finished_at && <span>{t("· Closed {0}").replace("{0}", formatDate(tk.finished_at))}</span>}
                <Badge tone={ticketStatusTone[tk.status]} className="ml-auto">
                  {ticketStatusLabel[tk.status]}
                </Badge>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function RaiseTicketModal({
  open, onClose, onCreated,
}: {
  open: boolean; onClose: () => void; onCreated: (t: SupportTicket) => void;
}) {
  const t = useT();
  const empty = { subject: "", description: "", category: "other" as TicketCategory, priority: "medium" as PriorityLevel };
  const [form, setForm] = useState(empty);
  const [items, setItems] = useState<{ file: File; preview: string; key: string }[]>([]);
  const [saving, setSaving] = useState(false);

  function clearFiles() {
    setItems((prev) => { prev.forEach((it) => URL.revokeObjectURL(it.preview)); return []; });
  }
  function reset() { setForm(empty); clearFiles(); }

  function addFiles(list: FileList | null) {
    if (!list) return;
    const next: { file: File; preview: string; key: string }[] = [];
    for (const f of Array.from(list)) {
      if (!f.type.startsWith("image/")) { toast.warning(`"${f.name}" is not an image — skipped.`); continue; }
      if (f.size > 8 * 1024 * 1024) { toast.warning(`"${f.name}" is over 8MB — skipped.`); continue; }
      next.push({ file: f, preview: URL.createObjectURL(f), key: `${f.name}-${f.size}-${Math.random().toString(36).slice(2)}` });
    }
    if (next.length) setItems((prev) => [...prev, ...next]);
  }

  function removeItem(key: string) {
    setItems((prev) => {
      const target = prev.find((it) => it.key === key);
      if (target) URL.revokeObjectURL(target.preview);
      return prev.filter((it) => it.key !== key);
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      setSaving(true);
      const attachmentFileUrls = items.length
        ? await Promise.all(items.map((it) => uploadFile(it.file, { role: "owner", folder: "support" })))
        : [];

      const res = await rentMasterFetch("/api/admin/support-tickets", {
        method: "POST", role: "owner",
        body: JSON.stringify({ ...form, attachmentFileUrls }),
      });
      if (res.success) { onCreated(res.data); reset(); onClose(); toast.success("Ticket raised — an admin will pick it up."); }
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={() => { reset(); onClose(); }} title="Raise a ticket" subtitle="The Bari360 admin team will be notified.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Subject" required>
          <TextInput required placeholder="e.g. Locked out after renewing my plan" value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })} />
        </Field>
        <Field label="Description" required>
          <TextArea required rows={4} placeholder={t("Describe the issue in detail…")} value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Category">
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as TicketCategory })}>
              <option value="billing">{t("Billing")}</option>
              <option value="technical">{t("Technical")}</option>
              <option value="account">{t("Account")}</option>
              <option value="feature_request">{t("Feature request")}</option>
              <option value="other">{t("Other")}</option>
            </Select>
          </Field>
          <Field label="Priority">
            <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as PriorityLevel })}>
              <option value="low">{t("Low")}</option>
              <option value="medium">{t("Medium")}</option>
              <option value="high">{t("High")}</option>
              <option value="urgent">{t("Urgent")}</option>
            </Select>
          </Field>
        </div>
        <Field label="Screenshots" hint="Attach one or more images (max 8MB each).">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {items.map((it) => (
              <div key={it.key} className="relative aspect-square overflow-hidden rounded-xl border border-line/[0.08]">
                <img src={it.preview} alt={t("Attachment preview")} className="h-full w-full object-cover" />
                <button type="button" onClick={() => removeItem(it.key)}
                  className="absolute right-1 top-1 rounded-lg bg-black/60 p-1 text-heading transition hover:bg-black/80">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line/[0.12] bg-overlay/[0.02] text-center text-[11px] text-muted transition hover:border-primary/40 hover:text-fg">
              <Upload className="h-5 w-5" />
              <span>{items.length ? "Add more" : "Add image"}</span>
              <input type="file" accept="image/*" multiple className="hidden"
                onChange={(e) => { addFiles(e.target.files); e.currentTarget.value = ""; }} />
            </label>
          </div>
        </Field>
        <Button type="submit" loading={saving} className="w-full">
          {saving ? "Submitting…" : "Submit ticket"}
        </Button>
      </form>
    </Modal>
  );
}

/* ============================================================ NOTICES */
function NoticesTab({ notices, onCreate }: { notices: Notice[]; onCreate: () => void }) {
  const t = useT();
  const lang = useLang();
  // The badges read off scope AND sender together, never scope alone. `individual_owner` began
  // life meaning "a tenant flagged their rent as sent" and was labelled accordingly, but five
  // different things write it now — most visibly a building admin's notice fanned out to every
  // flat owner, which was showing up as "Payment update / You". The pair is unambiguous: the
  // owner's own NoticeModal can only pick tenant scopes (individual_owner is admin-only, see
  // ADMIN_ONLY_SCOPES in /api/admin/notices), so owner + individual_owner is the building admin.
  const scopeLabel = (n: Notice): string => {
    if (n.target_scope !== "individual_owner") {
      return ({ all_tenants: "All tenants", individual_tenant: "One tenant",
        all_owners: "All owners" } as Record<string, string>)[n.target_scope] ?? n.target_scope;
    }
    if (n.sender_type === "owner") return "Building notice";
    if (n.sender_type === "tenant") return "Payment update";
    return "For you";
  };
  const senderLabel = (n: Notice): string => {
    if (n.sender_type === "system_admin") return "System";
    if (n.sender_type === "tenant") return "Tenant";
    return n.target_scope === "individual_owner" ? "Building admin" : "You";
  };
  return (
    <div className="space-y-6">
      <PageHeader title="Notices" subtitle="Broadcast announcements to your tenants."
        action={<Button icon={Plus} onClick={onCreate}>{t("New notice")}</Button>} />
      {notices.length === 0 ? (
        <EmptyState icon={Megaphone} title="No notices yet" hint="Broadcast rent reminders, maintenance windows or building updates."
          action={<Button icon={Plus} onClick={onCreate}>{t("New notice")}</Button>} />
      ) : (
        <div className="space-y-4">
          {notices.map((n) => {
            const clickable = !!n.is_clickable && !!n.action_url;
            const body = (
              <>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-bold text-primary">{translateNoticeText(n.title, t)}</h3>
                  <span className="shrink-0 font-mono text-[10px] text-subtle">{formatDate(n.created_at, lang)}</span>
                </div>
                <p className="text-sm leading-relaxed text-fg">{translateNoticeText(n.content, t)}</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Badge tone="indigo">{t(scopeLabel(n))}</Badge>
                  <Badge tone="slate">{t(senderLabel(n))}</Badge>
                  {clickable && <Badge tone="cyan">{t("Tap to open")} →</Badge>}
                </div>
              </>
            );
            return (
              <Card key={n.id} className="space-y-2 p-5">
                {clickable ? (
                  <button type="button" className="w-full text-left"
                    onClick={() => openNoticeTarget(n.action_url!)}>
                    {body}
                  </button>
                ) : body}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============================================================ MODALS */
function PropertyModal({
  open, onClose, onCreated,
}: { open: boolean; onClose: () => void; onCreated: (p: Property) => void }) {
  const [form, setForm] = useState({ name: "", address: "", flatNo: "", receiptName: "" });
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await rentMasterFetch("/api/admin/properties", {
        method: "POST", role: "owner", body: JSON.stringify(form),
      });
      if (res.success) {
        onCreated(res.data);
        setForm({ name: "", address: "", flatNo: "", receiptName: "" });
        onClose();
        toast.success("Property added.");
      }
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title="Register property" subtitle="Add a new unit to your inventory.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Property name" required>
          <TextInput required placeholder="e.g. Grand Crimson Palace" value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Address" required>
          <TextInput required placeholder="e.g. 12 Gulshan Ave, Dhaka" value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })} />
        </Field>
        <Field label="Flat / Unit no." required>
          <TextInput required placeholder="e.g. 4B" value={form.flatNo}
            onChange={(e) => setForm({ ...form, flatNo: e.target.value })} />
        </Field>
        <Field label="Name on receipts" hint="Printed at the top of this property's receipts. Leave blank to use your account name.">
          <TextInput placeholder="e.g. Grand Crimson Holdings" value={form.receiptName}
            onChange={(e) => setForm({ ...form, receiptName: e.target.value })} />
        </Field>
        <Button type="submit" loading={saving} className="w-full">Save property</Button>
      </form>
    </Modal>
  );
}

function TenantModal({
  open, onClose, properties, onCreated,
}: {
  open: boolean; onClose: () => void; properties: Property[]; onCreated: (t: Tenant, passcode?: string) => void;
}) {
  const t = useT();
  const empty = {
    propertyId: "", name: "", phone: "", familyMembers: "1", nid: "",
    monthlyRent: "", dueDate: "5", rentedDate: "", serviceCharge: "0", advanceAmount: "0",
  };
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  // Available to let: no tenant AND not one the owner lives in themselves.
  const vacant = properties.filter((p) => p.is_vacant && !p.is_self_occupied);
  // The fallback below offers everything when nothing is vacant, so self-occupied has to be kept
  // out of THAT list too — otherwise the one case it matters in is the one that leaks it.
  const offerable = properties.filter((p) => !p.is_self_occupied);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    // The tenant signs in with this number, so an unusable one onboards someone who can never
    // log in — and the owner only finds out when the tenant tells them.
    const parsedPhone = validatePhone(form.phone, { required: true });
    if (!parsedPhone.ok) { toast.error(parsedPhone.error); return; }
    try {
      setSaving(true);
      const res = await rentMasterFetch("/api/admin/tenants", {
        method: "POST", role: "owner",
        body: JSON.stringify({
          propertyId: form.propertyId, name: form.name, phone: parsedPhone.value,
          familyMembers: Number(form.familyMembers) || 1, nid: form.nid || "",
          monthlyRent: form.monthlyRent, dueDate: form.dueDate,
          rentedDate: form.rentedDate || null,
          serviceCharge: Number(form.serviceCharge) || 0,
          advanceAmount: Number(form.advanceAmount) || 0,
        }),
      });
      if (res.success) { onCreated(res.data, res.passcode); setForm(empty); onClose(); toast.success("Tenant onboarded."); }
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} size="lg" title="Onboard tenant"
      subtitle="A secure login passcode is generated and shown to you once — share it with the tenant.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Property" required>
          <Select required value={form.propertyId} onChange={(e) => setForm({ ...form, propertyId: e.target.value })}>
            <option value="">{t("Select a property…")}</option>
            {(vacant.length ? vacant : offerable).map((p) => (
              <option key={p.id} value={p.id}>{`${p.name} · ${t("Flat")} ${p.flat_no}${p.is_vacant ? "" : ` (${t("occupied")})`}`}</option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Full name" required>
            <TextInput required placeholder="Shovon Rahman" value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <PhoneField label="Phone" required value={form.phone}
            onChange={(v) => setForm({ ...form, phone: v })} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Monthly rent (৳)" required>
            <TextInput required type="number" min="0" placeholder="15000" value={form.monthlyRent}
              onChange={(e) => setForm({ ...form, monthlyRent: e.target.value })} />
          </Field>
          <Field label="Rent due day" required hint="Day of month (1–31)">
            <TextInput required type="number" min="1" max="31" value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Service charge (৳)">
            <TextInput type="number" min="0" value={form.serviceCharge}
              onChange={(e) => setForm({ ...form, serviceCharge: e.target.value })} />
          </Field>
          <Field label="Advance / deposit (৳)">
            <TextInput type="number" min="0" value={form.advanceAmount}
              onChange={(e) => setForm({ ...form, advanceAmount: e.target.value })} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Family members">
            <TextInput type="number" min="1" value={form.familyMembers}
              onChange={(e) => setForm({ ...form, familyMembers: e.target.value })} />
          </Field>
          <Field label="Rented since">
            <TextInput type="date" value={form.rentedDate}
              onChange={(e) => setForm({ ...form, rentedDate: e.target.value })} />
          </Field>
        </div>
        <Field label="National ID (NID)" hint="Stored encrypted. Visible only to you.">
          <TextInput placeholder="NID number" value={form.nid}
            onChange={(e) => setForm({ ...form, nid: e.target.value })} />
        </Field>
        <Button type="submit" loading={saving} className="w-full">Onboard & generate passcode</Button>
      </form>
    </Modal>
  );
}

/**
 * "Payment received" — records ONE payment against an invoice, for an amount and a date the
 * OWNER chooses. Both fields matter for the same reason: rent is entered after the fact and
 * often arrives in parts, so neither "today" nor "the full amount" can be assumed. The amount
 * defaults to the balance still owed and the date to today, which is the common case in one click.
 */
function PaymentReceivedModal({
  ledger, dueDay, onClose, onConfirm,
}: {
  ledger: BillingLedger | null;
  dueDay: number | null;
  onClose: () => void;
  onConfirm: (ledgerId: string, amount: number, date: string) => Promise<void>;
}) {
  const t = useT();
  const today = new Date().toISOString().slice(0, 10);
  const total = Number(ledger?.total_payable || 0);
  const alreadyPaid = Number(ledger?.amount_paid || 0);
  const balance = Math.max(0, total - alreadyPaid);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today);
  const [saving, setSaving] = useState(false);

  // Re-seed whenever a different invoice is opened.
  useEffect(() => {
    if (!ledger) return;
    const owed = Math.max(0, Number(ledger.total_payable || 0) - Number(ledger.amount_paid || 0));
    setAmount(owed > 0 ? String(owed) : "");
    setDate(today);
  }, [ledger?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ledger || !date) return;
    const value = Number(amount);
    if (!(value > 0)) { toast.error("Enter an amount greater than zero."); return; }
    try {
      setSaving(true);
      await onConfirm(ledger.id, value, date);
      onClose();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={!!ledger}
      onClose={onClose}
      title="Payment received"
      subtitle="Record what was received and when — a part payment is fine."
    >
      {ledger && (
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2 rounded-xl border border-line/[0.06] bg-overlay/[0.03] px-4 py-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted">{ledger.tenants?.name ?? "Tenant"}</span>
              <span className="font-semibold text-heading">{formatMonth(ledger.billing_month)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted">{t("Invoice total")}</span>
              <span className="font-semibold text-heading">{formatCurrency(total)}</span>
            </div>
            {alreadyPaid > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-muted">{t("Already paid")}</span>
                <span className="font-semibold text-heading">{formatCurrency(alreadyPaid)}</span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-muted">{t("Balance")}</span>
              <span className={`font-black ${balance > 0 ? "text-danger" : "text-success"}`}>
                {formatCurrency(balance)}
              </span>
            </div>
          </div>

          {/* Neither of these is a <Field>: its label element wraps its children, and the quick
              buttons nested in a label would re-trigger the input on every click. */}
          <div className="space-y-1.5">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-muted">
              {t("Amount received")} <span className="text-danger">*</span>
            </span>
            <div className="flex gap-2">
              <TextInput
                required type="number" min="1" step="any" inputMode="decimal" placeholder="0"
                value={amount} onChange={(e) => setAmount(e.target.value)} className="flex-1"
              />
              {balance > 0 && (
                <Button type="button" variant="secondary" onClick={() => setAmount(String(balance))}>Full</Button>
              )}
            </div>
            <span className="block text-[11px] text-subtle">
              {balance > 0
                ? `Less than ${formatCurrency(balance)} marks this invoice partly paid.`
                : "This invoice is already settled — anything recorded here is on top of it."}
            </span>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-muted">
              {t("Payment date")} <span className="text-danger">*</span>
            </span>
            <div className="flex gap-2">
              <TextInput
                required type="date" value={date} max={today}
                onChange={(e) => setDate(e.target.value)} className="flex-1"
              />
              <Button type="button" variant="secondary" onClick={() => setDate(today)}>Today</Button>
            </div>
            <span className="block text-[11px] text-subtle">
              {dueDay
                ? `Rent for this month was due on the ${ordinalDay(dueDay)} — paying on or before that date counts as on time.`
                : "Pick the date the tenant actually paid."}
            </span>
          </div>

          <div className="flex gap-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={saving} className="flex-1">Record payment</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

/**
 * The installments recorded against one invoice, with the running balance. Also the undo path:
 * deleting a payment walks the invoice's status back down on its own — which is exactly why the
 * delete button disappears once the invoice is settled. Leaving it would make the status lock
 * bypassable in one click, and the server refuses the call anyway.
 */
function PaymentHistoryModal({
  ledger, payments, dueDay, onClose, onDelete,
}: {
  ledger: BillingLedger | null;
  payments: BillingPayment[];
  dueDay: number | null;
  onClose: () => void;
  onDelete: (p: BillingPayment) => Promise<void>;
}) {
  const t = useT();
  const [busy, setBusy] = useState<string | null>(null);
  const locked = ledger?.payment_status === "paid";
  const total = Number(ledger?.total_payable || 0);
  const paid = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
  const balance = Math.max(0, total - paid);

  /** Was this installment received after the month's due day? Mirrors the receipt's rule. */
  function isLate(p: BillingPayment) {
    if (!dueDay || !ledger) return false;
    const [y, m] = ledger.billing_month.split("-");
    if (!y || !m) return false;
    const lastDay = new Date(Number(y), Number(m), 0).getDate();
    return p.paid_on.slice(0, 10) > `${y}-${m}-${String(Math.min(dueDay, lastDay)).padStart(2, "0")}`;
  }

  async function remove(p: BillingPayment) {
    if (!(await confirmDialog({
      title: "Delete payment?",
      message: `Remove the ${formatCurrency(p.amount)} payment from ${formatDate(p.paid_on)}?`,
      confirmLabel: "Delete",
      danger: true,
    }))) return;
    try {
      setBusy(p.id);
      await onDelete(p);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <Modal open={!!ledger} onClose={onClose} size="lg" title="Payments"
      subtitle={ledger ? `${ledger.tenants?.name ?? "Tenant"} · ${formatMonth(ledger.billing_month)}` : undefined}>
      {ledger && (
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-xl border border-line/[0.06] bg-overlay/[0.02] px-4 py-3">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">
              {formatCurrency(paid)} of {formatCurrency(total)}
            </span>
            <span className={`text-lg font-extrabold ${balance > 0 ? "text-danger" : "text-success"}`}>
              {balance > 0 ? `${formatCurrency(balance)} due` : "Settled"}
            </span>
          </div>

          {payments.length === 0 ? (
            <EmptyState icon={History} title="No payments yet"
              hint="Payments you record for this invoice will appear here." />
          ) : (
            payments.map((p, i) => (
              <div key={p.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-line/[0.06] bg-overlay/[0.02] px-4 py-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-subtle">{ordinalDay(i + 1)}</span>
                    <span className="text-sm font-bold text-heading">{formatCurrency(p.amount)}</span>
                    {isLate(p) && <Badge tone="rose">late</Badge>}
                  </div>
                  <div className="mt-0.5 text-xs text-muted">{formatDate(p.paid_on)}</div>
                </div>
                {!locked && (
                  <button title={t("Delete")} disabled={busy === p.id} onClick={() => remove(p)}
                    className="rounded-lg p-1.5 text-danger transition hover:bg-danger/10 disabled:opacity-50">
                    {busy === p.id ? <Spinner className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
                  </button>
                )}
              </div>
            ))
          )}

          {locked && payments.length > 0 && (
            <p className="flex items-center justify-center gap-1.5 text-center text-xs text-subtle">
              <Lock className="h-3.5 w-3.5" />
              {t("This invoice is settled — payments can no longer be changed.")}
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}

function InvoiceModal({
  open, onClose, tenants, onCreated,
}: { open: boolean; onClose: () => void; tenants: Tenant[]; onCreated: (l: BillingLedger) => void }) {
  const t = useT();
  const thisMonth = new Date().toISOString().slice(0, 7);
  const empty = {
    tenantId: "", billingMonth: thisMonth, rentAmount: "", serviceCharge: "0",
    extraCharge: "0", extraChargeRemarks: "", discount: "0",
  };
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  // An invoice needs a property (the backend requires propertyId), so unassigned tenants
  // are not billable and would only cause confusion in the picker.
  const billable = tenants.filter((t) => t.property_id);
  const selected = billable.find((t) => t.id === form.tenantId);

  const total =
    (Number(form.rentAmount) || 0) + (Number(form.serviceCharge) || 0) +
    (Number(form.extraCharge) || 0) - (Number(form.discount) || 0);

  function pickTenant(id: string) {
    const t = billable.find((x) => x.id === id);
    setForm((f) => ({
      ...f, tenantId: id,
      rentAmount: t ? String(t.monthly_rent) : f.rentAmount,
      serviceCharge: t ? String(t.service_charge ?? 0) : f.serviceCharge,
    }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    try {
      setSaving(true);
      const res = await rentMasterFetch("/api/admin/billing", {
        method: "POST", role: "owner",
        body: JSON.stringify({
          tenantId: selected.id, propertyId: selected.property_id,
          billingMonth: form.billingMonth, rentAmount: form.rentAmount,
          serviceCharge: form.serviceCharge, extraCharge: form.extraCharge,
          extraChargeRemarks: form.extraChargeRemarks || null, discount: form.discount,
        }),
      });
      if (res.success) {
        // Enrich with tenant name for immediate table display
        onCreated({ ...res.data, tenants: { name: selected.name, phone: selected.phone } });
        setForm(empty); onClose();
        toast.success("Invoice created.");
      }
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} size="lg" title="Create invoice"
      subtitle="Generate a monthly rent invoice for a tenant.">
      {billable.length === 0 ? (
        <p className="text-sm text-muted">
          {tenants.length === 0
            ? "Onboard a tenant first to create invoices."
            : "None of your tenants are assigned to a property. Assign one from the Tenants tab to invoice them."}
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Tenant" required>
              <Select required value={form.tenantId} onChange={(e) => pickTenant(e.target.value)}>
                <option value="">{t("Select tenant…")}</option>
                {billable.map((t) => <option key={t.id} value={t.id}>{t.name} · {t.phone}</option>)}
              </Select>
            </Field>
            <Field label="Billing month" required>
              <TextInput required type="month" value={form.billingMonth}
                onChange={(e) => setForm({ ...form, billingMonth: e.target.value })} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Rent (৳)" required>
              <TextInput required type="number" min="0" value={form.rentAmount}
                onChange={(e) => setForm({ ...form, rentAmount: e.target.value })} />
            </Field>
            <Field label="Service charge (৳)">
              <TextInput type="number" min="0" value={form.serviceCharge}
                onChange={(e) => setForm({ ...form, serviceCharge: e.target.value })} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Extra charge (৳)">
              <TextInput type="number" min="0" value={form.extraCharge}
                onChange={(e) => setForm({ ...form, extraCharge: e.target.value })} />
            </Field>
            <Field label="Discount (৳)">
              <TextInput type="number" min="0" value={form.discount}
                onChange={(e) => setForm({ ...form, discount: e.target.value })} />
            </Field>
          </div>
          <Field label="Note" hint="Appears on the receipt — e.g. explain an extra charge.">
            <TextArea rows={2} placeholder={t("e.g. Extra charge is for the shared water-tank repair.")}
              value={form.extraChargeRemarks}
              onChange={(e) => setForm({ ...form, extraChargeRemarks: e.target.value })} />
          </Field>
          <div className="flex items-center justify-between rounded-xl border border-line/[0.06] bg-overlay/[0.03] px-4 py-3">
            <span className="text-sm font-semibold text-fg">{t("Total payable")}</span>
            <span className="text-xl font-black text-success">{formatCurrency(total)}</span>
          </div>
          <Button type="submit" loading={saving} className="w-full">Generate invoice</Button>
        </form>
      )}
    </Modal>
  );
}

function NoticeModal({
  open, onClose, tenants, onCreated,
}: { open: boolean; onClose: () => void; tenants: Tenant[]; onCreated: (n: Notice) => void }) {
  const t = useT();
  const empty = { targetScope: "all_tenants", targetTenantId: "", title: "", content: "" };
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await rentMasterFetch("/api/admin/notices", {
        method: "POST", role: "owner",
        body: JSON.stringify({
          senderType: "owner", targetScope: form.targetScope,
          targetTenantId: form.targetScope === "individual_tenant" ? form.targetTenantId : null,
          title: form.title, content: form.content,
        }),
      });
      if (res.success) { onCreated(res.data); setForm(empty); onClose(); toast.success("Notice sent."); }
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title="Broadcast notice" subtitle="Send an announcement to your tenants.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Audience" required>
          <Select value={form.targetScope} onChange={(e) => setForm({ ...form, targetScope: e.target.value })}>
            <option value="all_tenants">{t("All tenants")}</option>
            <option value="individual_tenant">{t("A specific tenant")}</option>
          </Select>
        </Field>
        {form.targetScope === "individual_tenant" && (
          <Field label="Tenant" required>
            <Select required value={form.targetTenantId}
              onChange={(e) => setForm({ ...form, targetTenantId: e.target.value })}>
              <option value="">{t("Select tenant…")}</option>
              {tenants.map((t) => <option key={t.id} value={t.id}>{t.name} · {t.phone}</option>)}
            </Select>
          </Field>
        )}
        <Field label="Title" required>
          <TextInput required placeholder="e.g. Water supply maintenance" value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </Field>
        <Field label="Message" required>
          <TextArea required rows={4} placeholder={t("Write your announcement…")} value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })} />
        </Field>
        <Button type="submit" loading={saving} icon={Inbox} className="w-full">Broadcast notice</Button>
      </form>
    </Modal>
  );
}

/* ============================================================ RENT REMINDERS */
const REMINDER_PLACEHOLDERS = ["{tenant}", "{amount}", "{property}", "{month}", "{due_date}"];

const reminderStatusTone: Record<Reminder["status"], "amber" | "emerald" | "slate"> = {
  pending: "amber", sent: "emerald", canceled: "slate",
};
const reminderStatusLabel: Record<Reminder["status"], string> = {
  pending: "Scheduled", sent: "Sent", canceled: "Canceled",
};

function RemindersTab({
  reminders, tenants, onCreate, onChanged,
}: {
  reminders: Reminder[]; tenants: Tenant[]; onCreate: () => void; onChanged: () => Promise<void>;
}) {
  const t = useT();
  const [busy, setBusy] = useState<string | null>(null);
  const nameById = useMemo(() => {
    const m: Record<string, string> = {};
    for (const t of tenants) m[t.id] = t.name;
    return m;
  }, [tenants]);

  function recipients(r: Reminder): string {
    if (r.target_all) return "All tenants";
    const names = r.tenant_ids.map((id) => nameById[id] || "tenant");
    if (names.length <= 2) return names.join(", ");
    return `${names.slice(0, 2).join(", ")} +${names.length - 2} more`;
  }

  async function act(id: string, action: "cancel" | "send_now" | "delete") {
    if (action === "cancel" && !(await confirmDialog({ title: "Cancel reminder?", message: "It won't be sent.", confirmLabel: "Cancel it", danger: true }))) return;
    if (action === "delete" && !(await confirmDialog({ title: "Delete reminder?", message: "This removes it permanently.", confirmLabel: "Delete", danger: true }))) return;
    try {
      setBusy(id);
      if (action === "delete") {
        await rentMasterFetch(`/api/admin/reminders/${id}`, { method: "DELETE", role: "owner" });
        toast.success("Reminder deleted.");
      } else {
        const res = await rentMasterFetch<{ delivered?: number }>(`/api/admin/reminders/${id}`, {
          method: "PATCH", role: "owner", body: JSON.stringify({ action }),
        });
        toast.success(action === "cancel" ? "Reminder canceled." : `Reminder sent to ${res.delivered ?? 0} tenant(s).`);
      }
      await onChanged();
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(null); }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Rent reminders" subtitle="Schedule reminders to your tenants — once or every month."
        action={<Button icon={Plus} onClick={onCreate}>New reminder</Button>} />

      {reminders.length === 0 ? (
        <EmptyState icon={CalendarClock} title="No reminders yet"
          hint="Create a reminder to nudge tenants about rent — pick tenants, write a message, set a date."
          action={<Button icon={Plus} onClick={onCreate}>New reminder</Button>} />
      ) : (
        <div className="space-y-3">
          {reminders.map((r) => (
            <Card key={r.id} className="p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-subtle">#{r.reminder_no}</span>
                    <Badge tone={reminderStatusTone[r.status]}>{reminderStatusLabel[r.status]}</Badge>
                    <Badge tone={r.recurrence === "monthly" ? "indigo" : "slate"}>
                      {r.recurrence === "monthly" ? "Monthly" : "One-time"}
                    </Badge>
                    <span className="flex items-center gap-1 text-xs text-muted">
                      <CalendarClock className="h-3.5 w-3.5" />
                      {r.status === "pending" ? "Next: " : ""}{formatDate(r.scheduled_date)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-fg">
                    <Users className="h-4 w-4 text-subtle" /> {recipients(r)}
                  </div>
                  <p className="max-w-2xl whitespace-pre-wrap text-sm text-muted">{r.message}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {r.status === "pending" && (
                    <>
                      <IconBtnOwner title="Send now" tone="emerald" icon={Send} loading={busy === r.id} onClick={() => act(r.id, "send_now")} />
                      <IconBtnOwner title="Cancel" tone="amber" icon={X} loading={busy === r.id} onClick={() => act(r.id, "cancel")} />
                    </>
                  )}
                  <IconBtnOwner title={t("Delete")} tone="rose" icon={Trash2} loading={busy === r.id} onClick={() => act(r.id, "delete")} />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// Small icon action button (local to the owner page).
function IconBtnOwner({
  title, tone, icon: Icon, onClick, loading,
}: {
  title: string; tone: "emerald" | "amber" | "rose"; icon: typeof Send; onClick: () => void; loading?: boolean;
}) {
  const tones = {
    emerald: "text-success hover:bg-success/10",
    amber: "text-warning hover:bg-warning/10",
    rose: "text-danger hover:bg-danger/10",
  };
  return (
    <button title={title} onClick={onClick} disabled={loading}
      className={`rounded-lg p-2 transition disabled:pointer-events-none disabled:opacity-50 ${tones[tone]}`}>
      {loading ? <Spinner className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
    </button>
  );
}

function ReminderModal({
  open, onClose, tenants, template, onCreated,
}: {
  open: boolean; onClose: () => void; tenants: Tenant[]; template: string; onCreated: () => Promise<void>;
}) {
  const t = useT();
  const todayIso = new Date().toISOString().slice(0, 10);
  const [targetAll, setTargetAll] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [scheduledDate, setScheduledDate] = useState(todayIso);
  const [recurrence, setRecurrence] = useState<ReminderRecurrence>("once");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setTargetAll(false); setSelected([]);
      setMessage(template || "Hello {tenant}, this is a reminder that your rent of {amount} for {month} is due. Please pay by the {due_date}.");
      setScheduledDate(new Date().toISOString().slice(0, 10));
      setRecurrence("once");
    }
  }, [open, template]);

  function toggle(id: string) {
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }
  function insert(token: string) { setMessage((m) => `${m}${m && !m.endsWith(" ") ? " " : ""}${token} `); }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) { toast.error("Write a message."); return; }
    if (!targetAll && selected.length === 0) { toast.error("Select at least one tenant (or choose All tenants)."); return; }
    try {
      setSaving(true);
      const res = await rentMasterFetch<{ delivered?: number }>("/api/admin/reminders", {
        method: "POST", role: "owner",
        body: JSON.stringify({ targetAll, tenantIds: selected, message: message.trim(), scheduledDate, recurrence }),
      });
      const sentNow = scheduledDate <= todayIso;
      toast.success(sentNow ? `Reminder sent to ${res.delivered ?? 0} tenant(s).` : "Reminder scheduled.");
      await onCreated();
      onClose();
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} size="lg" title="New rent reminder"
      subtitle="Pick tenants, write the message, and choose when it goes out.">
      <form onSubmit={submit} className="space-y-4">
        {/* Recipients */}
        <Field label="Recipients" required>
          <button type="button" onClick={() => setTargetAll((v) => !v)}
            className={`mb-2 flex w-full items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition ${
              targetAll ? "border-primary/40 bg-primary/10 text-primary" : "border-line/[0.08] text-fg hover:bg-overlay/[0.04]"
            }`}>
            {targetAll ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
            All tenants
          </button>
          {!targetAll && (
            <div className="max-h-52 space-y-1 overflow-y-auto rounded-xl border border-line/[0.06] bg-overlay/[0.02] p-2">
              {tenants.length === 0 && <p className="p-2 text-xs text-subtle">{t("No tenants yet.")}</p>}
              {tenants.map((t) => {
                const on = selected.includes(t.id);
                return (
                  <button type="button" key={t.id} onClick={() => toggle(t.id)}
                    className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
                      on ? "bg-success/10 text-success" : "text-fg hover:bg-overlay/[0.04]"
                    }`}>
                    {on ? <CheckCircle2 className="h-4 w-4 text-success" /> : <Circle className="h-4 w-4 text-subtle" />}
                    <span className="flex-1 text-left">{t.name}</span>
                    <span className="text-xs text-subtle">{t.phone}</span>
                  </button>
                );
              })}
            </div>
          )}
          {!targetAll && selected.length > 0 && (
            <p className="mt-1.5 text-xs text-subtle">{selected.length} selected</p>
          )}
        </Field>

        {/* Message + placeholders */}
        <Field label="Message" required>
          <TextArea required rows={4} value={message} onChange={(e) => setMessage(e.target.value)}
            placeholder="Write the reminder…" />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {REMINDER_PLACEHOLDERS.map((p) => (
              <button type="button" key={p} onClick={() => insert(p)}
                className="rounded-md bg-overlay/[0.05] px-2 py-1 font-mono text-[11px] text-fg transition hover:bg-overlay/[0.1]">
                {p}
              </button>
            ))}
          </div>
        </Field>

        {/* Schedule */}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date" required>
            <TextInput type="date" required min={todayIso} value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)} />
          </Field>
          <Field label="Repeat" required>
            <Select value={recurrence} onChange={(e) => setRecurrence(e.target.value as ReminderRecurrence)}>
              <option value="once">{t("One-time")}</option>
              <option value="monthly">{t("Every month on this day")}</option>
            </Select>
          </Field>
        </div>

        <Button type="submit" loading={saving} icon={Send} className="w-full">
          {scheduledDate <= todayIso ? "Send reminder" : "Schedule reminder"}
        </Button>
      </form>
    </Modal>
  );
}

/* ============================================================ EDIT MODALS */
function EditPropertyModal({
  property, onClose, onSaved,
}: { property: Property | null; onClose: () => void; onSaved: (p: Property) => void }) {
  const [form, setForm] = useState({ name: "", address: "", flatNo: "", receiptName: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (property) setForm({
      name: property.name, address: property.address, flatNo: property.flat_no,
      receiptName: property.receipt_name ?? "",
    });
  }, [property]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!property) return;
    try {
      setSaving(true);
      const res = await rentMasterFetch(`/api/admin/properties/${property.id}`, {
        method: "PATCH", role: "owner",
        body: JSON.stringify({
          name: form.name, address: form.address, flatNo: form.flatNo, receiptName: form.receiptName,
        }),
      });
      if (res.success) { onSaved(res.data); onClose(); toast.success("Property updated."); }
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  return (
    <Modal open={!!property} onClose={onClose} title="Edit property" subtitle="Update this unit's details.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Property name" required>
          <TextInput required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Address" required>
          <TextInput required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        </Field>
        <Field label="Flat / Unit no." required>
          <TextInput required value={form.flatNo} onChange={(e) => setForm({ ...form, flatNo: e.target.value })} />
        </Field>
        <Field label="Name on receipts" hint="Printed at the top of this property's receipts. Leave blank to use your account name.">
          <TextInput placeholder="e.g. Grand Crimson Holdings" value={form.receiptName}
            onChange={(e) => setForm({ ...form, receiptName: e.target.value })} />
        </Field>
        <Button type="submit" loading={saving} className="w-full">Save changes</Button>
      </form>
    </Modal>
  );
}

const SERVICE_CHARGE_FIELDS = [
  { key: "caretaker", label: "Caretaker" },
  { key: "security_guard", label: "Security guard" },
  { key: "lift_maintenance", label: "Lift maintenance" },
  { key: "water", label: "Water" },
  { key: "common_electricity", label: "Common electricity" },
  { key: "common_gas", label: "Common gas" },
  { key: "dust_collectors", label: "Dust collectors" },
] as const;

function ServiceChargeModal({ property, onClose }: { property: Property | null; onClose: () => void }) {
  const t = useT();
  const blank = Object.fromEntries(SERVICE_CHARGE_FIELDS.map((f) => [f.key, "0"])) as Record<string, string>;
  const [form, setForm] = useState<Record<string, string>>(blank);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!property) return;
    setForm(blank);
    (async () => {
      try {
        setLoading(true);
        const res = await rentMasterFetch(
          `/api/admin/service-charge?propertyId=${encodeURIComponent(property.id)}`,
          { role: "owner" }
        );
        if (res.data) {
          setForm(Object.fromEntries(
            SERVICE_CHARGE_FIELDS.map((f) => [f.key, String(res.data[f.key] ?? 0)])
          ) as Record<string, string>);
        }
      } catch { /* start blank on error */ }
      finally { setLoading(false); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [property]);

  const total = SERVICE_CHARGE_FIELDS.reduce((s, f) => s + (Number(form[f.key]) || 0), 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!property) return;
    try {
      setSaving(true);
      const payload: Record<string, any> = { propertyId: property.id };
      for (const f of SERVICE_CHARGE_FIELDS) payload[f.key] = Number(form[f.key]) || 0;
      const res = await rentMasterFetch("/api/admin/service-charge", {
        method: "PUT", role: "owner", body: JSON.stringify(payload),
      });
      if (res.success) { onClose(); toast.success("Service charges saved."); }
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  return (
    <Modal open={!!property} onClose={onClose} size="lg"
      title="Service charge breakdown"
      subtitle={property ? `${property.name} · Flat ${property.flat_no}` : undefined}>
      {loading ? (
        <div className="py-8 text-center text-sm text-muted">{t("Loading breakdown…")}</div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {SERVICE_CHARGE_FIELDS.map((f) => (
              <Field key={f.key} label={`${t(f.label)} (৳)`}>
                <TextInput type="number" min="0" value={form[f.key]}
                  onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
              </Field>
            ))}
          </div>
          <div className="flex items-center justify-between rounded-xl border border-line/[0.06] bg-overlay/[0.03] px-4 py-3">
            <span className="text-sm font-semibold text-fg">{t("Total service charge")}</span>
            <span className="text-xl font-black text-success">{formatCurrency(total)}</span>
          </div>
          <Button type="submit" loading={saving} className="w-full">Save breakdown</Button>
        </form>
      )}
    </Modal>
  );
}

function EditTenantModal({
  tenant, properties, onClose, onSaved,
}: { tenant: Tenant | null; properties: Property[]; onClose: () => void; onSaved: (t: Tenant) => void }) {
  const t = useT();
  const empty = {
    propertyId: "", name: "", phone: "", monthlyRent: "", serviceCharge: "", advanceAmount: "",
    dueDate: "", familyMembers: "", nid: "", rentedDate: "",
  };
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (tenant) setForm({
      propertyId: tenant.property_id ?? "",
      name: tenant.name, phone: tenant.phone,
      monthlyRent: String(tenant.monthly_rent ?? ""),
      serviceCharge: String(tenant.service_charge ?? 0),
      advanceAmount: String(tenant.advance_amount ?? 0),
      dueDate: String(tenant.due_date ?? ""),
      familyMembers: String(tenant.family_members ?? 1),
      // Blank for tenants onboarded before NIDs were stored reversibly — the old hash can't be
      // read back, so the owner simply re-enters the number.
      nid: tenant.nid ?? "",
      rentedDate: (tenant.rented_date ?? "").slice(0, 10),
    });
  }, [tenant]);

  // A tenant can move into any unit that is free, or stay where they are. Occupied units
  // belonging to someone else are not offered — the backend rejects those anyway.
  // Their current unit stays listed even if it is somehow flagged, so a move never silently
  // drops the option they are already on.
  const assignable = properties.filter(
    (p) => (p.is_vacant && !p.is_self_occupied) || p.id === tenant?.property_id,
  );
  const moved = !!tenant && form.propertyId !== (tenant.property_id ?? "");

  const [revisions, setRevisions] = useState<RentRevision[]>([]);
  useEffect(() => {
    if (!tenant) { setRevisions([]); return; }
    (async () => {
      try {
        const res = await rentMasterFetch(`/api/admin/rent-revisions?tenantId=${encodeURIComponent(tenant.id)}`, { role: "owner" });
        setRevisions(res.data || []);
      } catch { setRevisions([]); }
    })();
  }, [tenant]);

  const rentChanged = !!tenant && Number(form.monthlyRent) !== Number(tenant.monthly_rent);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!tenant) return;
    // Editing the phone changes the tenant's login identity, so it has to stay valid.
    const parsedPhone = validatePhone(form.phone, { required: true });
    if (!parsedPhone.ok) { toast.error(parsedPhone.error); return; }
    try {
      setSaving(true);
      const res = await rentMasterFetch(`/api/admin/tenants/${tenant.id}`, {
        method: "PATCH", role: "owner",
        body: JSON.stringify({
          name: form.name, phone: parsedPhone.value,
          monthlyRent: form.monthlyRent, serviceCharge: form.serviceCharge,
          advanceAmount: form.advanceAmount, dueDate: form.dueDate, familyMembers: form.familyMembers,
          propertyId: form.propertyId || null,
          nid: form.nid, rentedDate: form.rentedDate,
        }),
      });
      if (res.success) { onSaved(res.data); onClose(); toast.success("Tenant updated."); }
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  return (
    <Modal open={!!tenant} onClose={onClose} size="lg" title="Edit tenant" subtitle="Update resident details, move the tenant, or revise rent.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Property" hint="Move the tenant to another unit, or leave them unassigned.">
          <Select value={form.propertyId} onChange={(e) => setForm({ ...form, propertyId: e.target.value })}>
            <option value="">{t("— Unassigned —")}</option>
            {assignable.map((p) => (
              <option key={p.id} value={p.id}>
                {`${p.name} · ${t("Flat")} ${p.flat_no}${p.id === tenant?.property_id ? ` (${t("current")})` : ""}`}
              </option>
            ))}
          </Select>
        </Field>
        {moved && (
          <div className="rounded-xl border border-accent/20 bg-accent/10 px-4 py-2.5 text-xs text-accent">
            {form.propertyId
              ? "The tenant's current unit will be marked vacant and the new one occupied."
              : tenant?.allow_login_unassigned
                ? "Unassigned tenants keep their record and history, but can't be invoiced until you assign them a unit. This tenant has the “Login allowed” override, so they'll still be able to sign in."
                : "Unassigned tenants keep their record and history, but can't be invoiced until you assign them a unit — and they'll be signed out and blocked from logging in. You can allow it from the Tenants list."}
          </div>
        )}
        <div className="grid grid-cols-2 gap-4">
          <Field label="Full name" required>
            <TextInput required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <PhoneField label="Phone" required value={form.phone}
            onChange={(v) => setForm({ ...form, phone: v })} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Monthly rent (৳)" required>
            <TextInput required type="number" min="0" value={form.monthlyRent}
              onChange={(e) => setForm({ ...form, monthlyRent: e.target.value })} />
          </Field>
          <Field label="Rent due day" required hint="Day of month (1–31)">
            <TextInput required type="number" min="1" max="31" value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Service charge (৳)">
            <TextInput type="number" min="0" value={form.serviceCharge}
              onChange={(e) => setForm({ ...form, serviceCharge: e.target.value })} />
          </Field>
          <Field label="Advance / deposit (৳)">
            <TextInput type="number" min="0" value={form.advanceAmount}
              onChange={(e) => setForm({ ...form, advanceAmount: e.target.value })} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Family members">
            <TextInput type="number" min="1" value={form.familyMembers}
              onChange={(e) => setForm({ ...form, familyMembers: e.target.value })} />
          </Field>
          <Field label="Rented since">
            <TextInput type="date" value={form.rentedDate}
              onChange={(e) => setForm({ ...form, rentedDate: e.target.value })} />
          </Field>
        </div>
        <Field label="National ID (NID)" hint="Stored encrypted. Visible only to you.">
          <TextInput placeholder="NID number" value={form.nid}
            onChange={(e) => setForm({ ...form, nid: e.target.value })} />
        </Field>
        {rentChanged && (
          <div className="rounded-xl border border-warning/20 bg-warning/10 px-4 py-2.5 text-xs text-warning">
            {t("Rent will change to {0} — the previous rent is archived for history.").replace("{0}", formatCurrency(Number(form.monthlyRent) || 0))}
          </div>
        )}
        <Button type="submit" loading={saving} className="w-full">Save changes</Button>
      </form>

      {revisions.length > 0 && (
        <div className="mt-6 space-y-2">
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-subtle">{t("Rent revision history")}</h4>
          {revisions.map((r) => (
            <div key={r.id} className="flex items-center justify-between rounded-lg border border-line/[0.06] bg-overlay/[0.02] px-3 py-2 text-xs">
              <span className="text-muted">{formatDate(r.changed_at)}</span>
              <span className="text-fg">
                {formatCurrency(r.old_rent)} <span className="text-subtle">→</span>{" "}
                <span className="font-semibold text-success">{formatCurrency(r.new_rent)}</span>
              </span>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}

/* ============================================================ PROPERTY HISTORY */
function PropertyHistoryModal({ property, onClose }: { property: Property | null; onClose: () => void }) {
  const t = useT();
  const [rows, setRows] = useState<OccupancyHistory[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!property) return;
    (async () => {
      try {
        setLoading(true);
        const res = await rentMasterFetch(`/api/admin/occupancy?propertyId=${encodeURIComponent(property.id)}`, { role: "owner" });
        setRows(res.data || []);
      } catch { setRows([]); }
      finally { setLoading(false); }
    })();
  }, [property]);

  return (
    <Modal open={!!property} onClose={onClose} size="lg" title="Occupancy history"
      subtitle={property ? `${property.name} · past residents` : undefined}>
      {loading ? (
        <p className="text-sm text-subtle">{t("Loading…")}</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted">
          {t("No past tenants archived yet. When you vacate this unit, the outgoing resident is recorded here.")}
        </p>
      ) : (
        <div className="space-y-3">
          {rows.map((o) => (
            <div key={o.id} className="rounded-xl border border-line/[0.06] bg-overlay/[0.02] p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="font-semibold text-heading">{o.tenant_name}</div>
                <span className="text-xs text-subtle">{o.tenant_phone}</span>
              </div>
              <div className="mt-2 grid grid-cols-1 gap-1.5 text-xs text-muted sm:grid-cols-3">
                <span>{t("From: {0}").replace("{0}", o.lease_start ? formatDate(o.lease_start) : "—")}</span>
                <span>{t("To: {0}").replace("{0}", o.lease_end ? formatDate(o.lease_end) : "—")}</span>
                <span className="font-semibold text-success">{t("Rent paid: {0}").replace("{0}", formatCurrency(o.total_rent_paid ?? 0))}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}

/* ============================================================ OWNER SIGNATURE */
// Two ways in, one artefact: SignaturePad hands back a transparent PNG File, and an uploaded scan
// is already one, so both go through the same save(). Drawing is the default tab — requiring a
// scanned PNG is why so many owners had no signature and issued receipts on a bare rule. The
// building admin's equivalent is components/signature-card.tsx; the pad itself is shared.
function SignatureModal({
  open, onClose, current, onSaved,
}: {
  open: boolean; onClose: () => void; current: string | null; onSaved: (url: string) => void;
}) {
  const t = useT();
  const [mode, setMode] = useState<"draw" | "upload">("draw");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [saving, setSaving] = useState(false);

  function pick(f: File | null) {
    if (!f) return;
    if (!f.type.startsWith("image/")) { toast.warning("Please choose an image (a transparent PNG works best)."); return; }
    if (f.size > 8 * 1024 * 1024) { toast.warning("Image must be under 8MB."); return; }
    setPreview((p) => { if (p) URL.revokeObjectURL(p); return URL.createObjectURL(f); });
    setFile(f);
  }

  async function save(f: File) {
    try {
      setSaving(true);
      const url = await uploadFile(f, { role: "owner", folder: "signatures" });
      const res = await rentMasterFetch("/api/admin/owner/signature", {
        method: "POST", role: "owner", body: JSON.stringify({ signatureUrl: url }),
      });
      if (res.success) {
        onSaved(url);
        setPreview((p) => { if (p) URL.revokeObjectURL(p); return ""; });
        setFile(null);
        onClose();
        toast.success("Signature saved.");
      }
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (file) await save(file);
  }

  const tab = (value: "draw" | "upload", label: string) => (
    <button type="button" onClick={() => setMode(value)}
      className={"flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition "
        + (mode === value ? "bg-primary text-btn-ink shadow-sm" : "text-muted hover:text-fg")}>
      {t(label)}
    </button>
  );

  return (
    <Modal open={open} onClose={onClose} title="Your signature"
      subtitle="Attached to every rent receipt you issue.">
      <div className="space-y-4">
        {(preview || current) && (
          <div className="rounded-xl border border-line/[0.08] bg-white p-4 text-center">
            <img src={preview || current || ""} alt={t("Signature")} className="mx-auto max-h-24 object-contain" />
          </div>
        )}

        <div className="flex gap-1 rounded-xl bg-overlay/[0.04] p-1">
          {tab("draw", "Draw")}
          {tab("upload", "Upload")}
        </div>

        {mode === "draw" ? (
          <SignaturePad onSave={save} saving={saving}
            saveLabel={current ? "Replace signature" : "Save signature"} />
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line/[0.12] bg-overlay/[0.02] px-4 py-6 text-center text-sm text-muted transition hover:border-primary/40 hover:text-fg">
              <Upload className="h-5 w-5" />
              <span>{current ? "Replace signature image" : "Upload signature image"}</span>
              <span className="text-[11px] text-subtle">{t("Transparent PNG recommended")}</span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0] ?? null)} />
            </label>
            <Button type="submit" loading={saving} disabled={!file} className="w-full">Save signature</Button>
          </form>
        )}
      </div>
    </Modal>
  );
}

/* ============================================================ SETTINGS */
const WA_PLACEHOLDERS = ["{tenant}", "{month}", "{amount}", "{status}", "{property}"];

function SettingsTab({
  template, onTemplateSaved, reminderTemplate, onReminderTemplateSaved, onPayToSaved,
}: {
  template: string; onTemplateSaved: (t: string) => void;
  reminderTemplate: string; onReminderTemplateSaved: (t: string) => void;
  /** Refresh the checklist's "payment details" step right after a save. */
  onPayToSaved?: () => void | Promise<void>;
}) {
  const t = useT();
  const [text, setText] = useState(template);
  const [savingMsg, setSavingMsg] = useState(false);
  const [reminderText, setReminderText] = useState(reminderTemplate);
  const [savingReminder, setSavingReminder] = useState(false);

  // Keep the fields in sync if templates load after the tab first mounts.
  useEffect(() => { setText(template); }, [template]);
  useEffect(() => { setReminderText(reminderTemplate); }, [reminderTemplate]);

  async function saveTemplate(e: React.FormEvent) {
    e.preventDefault();
    try {
      setSavingMsg(true);
      const res = await rentMasterFetch<{ whatsappMessageTemplate: string }>("/api/admin/owner/settings", {
        method: "POST", role: "owner", body: JSON.stringify({ whatsappMessageTemplate: text }),
      });
      onTemplateSaved(res.whatsappMessageTemplate ?? text);
      toast.success("Message template saved.");
    } catch (e: any) { toast.error(e.message); }
    finally { setSavingMsg(false); }
  }

  async function saveReminderTemplate(e: React.FormEvent) {
    e.preventDefault();
    try {
      setSavingReminder(true);
      const res = await rentMasterFetch<{ reminderMessageTemplate: string }>("/api/admin/owner/settings", {
        method: "POST", role: "owner", body: JSON.stringify({ reminderMessageTemplate: reminderText }),
      });
      onReminderTemplateSaved(res.reminderMessageTemplate ?? reminderText);
      toast.success("Reminder template saved.");
    } catch (e: any) { toast.error(e.message); }
    finally { setSavingReminder(false); }
  }

  return (
    <div className="space-y-8">
      <PageHeader title="Settings" subtitle="System preferences for your account." />

      {/* Who you are */}
      <OwnerProfileCard />

      {/* Where tenants send rent, and which "I paid" options they may pick */}
      <PayToSettingsCard kind="owner" onSaved={onPayToSaved} />

      {/* WhatsApp receipt message */}
      <Card className="p-6">
        <div className="mb-4 flex items-center gap-2">
          <div className="rounded-lg bg-success/10 p-2 text-success"><MessageCircle className="h-4 w-4" /></div>
          <div>
            <h3 className="text-sm font-bold text-heading">{t("WhatsApp receipt message")}</h3>
            <p className="text-xs text-subtle">{t("Sent alongside a rent receipt when you share it to WhatsApp.")}</p>
          </div>
        </div>
        <form onSubmit={saveTemplate} className="space-y-4">
          <Field label="Message template"
            hint="Leave blank to use a sensible default. Placeholders are filled in per receipt.">
            <TextArea rows={4} value={text} onChange={(e) => setText(e.target.value)}
              placeholder="Hello {tenant}, please find your rent receipt for {month}. Amount: {amount} ({status})." />
          </Field>
          <div className="flex flex-wrap gap-1.5">
            {WA_PLACEHOLDERS.map((p) => (
              <button key={p} type="button"
                onClick={() => setText((t) => `${t}${t && !t.endsWith(" ") ? " " : ""}${p}`)}
                className="rounded-lg border border-line/[0.08] bg-overlay/[0.03] px-2 py-1 font-mono text-[11px] text-fg transition hover:border-success/40 hover:text-success">
                {p}
              </button>
            ))}
          </div>
          <Button type="submit" loading={savingMsg}>Save message</Button>
        </form>
      </Card>

      {/* Rent reminder message */}
      <Card className="p-6">
        <div className="mb-4 flex items-center gap-2">
          <div className="rounded-lg bg-primary/10 p-2 text-primary"><CalendarClock className="h-4 w-4" /></div>
          <div>
            <h3 className="text-sm font-bold text-heading">{t("Rent reminder message")}</h3>
            <p className="text-xs text-subtle">{t("The default message pre-filled when you create a new reminder.")}</p>
          </div>
        </div>
        <form onSubmit={saveReminderTemplate} className="space-y-4">
          <Field label="Reminder template"
            hint="Leave blank to use a sensible default. Placeholders are filled in per tenant at send time.">
            <TextArea rows={4} value={reminderText} onChange={(e) => setReminderText(e.target.value)}
              placeholder="Hello {tenant}, your rent of {amount} for {month} is due. Please pay by the {due_date}." />
          </Field>
          <div className="flex flex-wrap gap-1.5">
            {REMINDER_PLACEHOLDERS.map((p) => (
              <button key={p} type="button"
                onClick={() => setReminderText((t) => `${t}${t && !t.endsWith(" ") ? " " : ""}${p}`)}
                className="rounded-lg border border-line/[0.08] bg-overlay/[0.03] px-2 py-1 font-mono text-[11px] text-fg transition hover:border-primary/40 hover:text-primary">
                {p}
              </button>
            ))}
          </div>
          <Button type="submit" loading={savingReminder}>Save reminder message</Button>
        </form>
      </Card>

      {/* This device: notifications + app updates */}
      <AppSettingsCard />

      {/* Change password */}
      <ChangePasswordCard />
    </div>
  );
}

function ChangePasswordCard() {
  const t = useT();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (next.length < 8) { toast.error("New password must be at least 8 characters."); return; }
    if (next !== confirm) { toast.error("New passwords do not match."); return; }
    try {
      setSaving(true);
      await rentMasterFetch("/api/admin/owner/password", {
        method: "POST", role: "owner",
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      setCurrent(""); setNext(""); setConfirm("");
      toast.success("Password updated.");
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  return (
    <Card className="p-6">
      <div className="mb-4 flex items-center gap-2">
        <div className="rounded-lg bg-primary/10 p-2 text-primary"><Lock className="h-4 w-4" /></div>
        <div>
          <h3 className="text-sm font-bold text-heading">{t("Change password")}</h3>
          <p className="text-xs text-subtle">{t("Update the password you use to sign in.")}</p>
        </div>
      </div>
      <form onSubmit={submit} className="max-w-md space-y-4">
        <Field label="Current password" required>
          <PasswordInput required value={current} onChange={(e) => setCurrent(e.target.value)} placeholder="••••••••" />
        </Field>
        <Field label="New password" required hint="At least 8 characters.">
          <PasswordInput required value={next} onChange={(e) => setNext(e.target.value)} placeholder="••••••••" />
        </Field>
        <Field label="Confirm new password" required>
          <PasswordInput required value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="••••••••" />
        </Field>
        <Button type="submit" loading={saving}>Update password</Button>
      </form>
    </Card>
  );
}

/* ============================================================ MAINTENANCE STATUS */
function MaintenanceStatusModal({
  log, onClose, onSaved,
}: { log: MaintenanceLog | null; onClose: () => void; onSaved: (m: MaintenanceLog) => void }) {
  const t = useT();
  const [status, setStatus] = useState<ResolutionStatus>("reported");
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (log) { setStatus(log.resolution_status); setRemarks(log.resolution_remarks ?? ""); }
  }, [log]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!log) return;
    try {
      setSaving(true);
      const res = await rentMasterFetch(`/api/admin/maintenance/${log.id}`, {
        method: "PATCH", role: "owner",
        body: JSON.stringify({ resolutionStatus: status, resolutionRemarks: remarks }),
      });
      if (res.success) { onSaved(res.data); onClose(); toast.success("Request updated."); }
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  return (
    <Modal open={!!log} onClose={onClose} title="Update maintenance status" subtitle={log ? log.issue_title : undefined}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Status" required>
          <Select value={status} onChange={(e) => setStatus(e.target.value as ResolutionStatus)}>
            <option value="reported">{t("Reported")}</option>
            <option value="in_progress">{t("In progress")}</option>
            <option value="resolved">{t("Resolved")}</option>
          </Select>
        </Field>
        <Field label="Remarks" hint="Shared with the tenant on their request.">
          <TextArea rows={4} placeholder={t("e.g. Plumber scheduled for Friday; parts ordered.")}
            value={remarks} onChange={(e) => setRemarks(e.target.value)} />
        </Field>
        <Button type="submit" loading={saving} className="w-full">Save update</Button>
      </form>
    </Modal>
  );
}

/* ============================================================ TENANT DOCUMENTS */
function OwnerDocumentsModal({ tenant, onClose }: { tenant: Tenant | null; onClose: () => void }) {
  const t = useT();
  const [docs, setDocs] = useState<Document[]>([]);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [docType, setDocType] = useState("deed");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!tenant) return;
    setTitle(""); setDocType("deed"); setFile(null);
    (async () => {
      try {
        setLoading(true);
        const res = await rentMasterFetch(`/api/admin/documents?tenantId=${encodeURIComponent(tenant.id)}`, { role: "owner" });
        setDocs(res.data || []);
      } catch { setDocs([]); }
      finally { setLoading(false); }
    })();
  }, [tenant]);

  // Checked here rather than only server-side, so a wrong or oversized file is rejected instantly
  // instead of after a full upload round-trip. Mirrors the server's rules for this folder.
  function pickFile(f: File | null) {
    if (!f) { setFile(null); return; }
    if (!f.type.startsWith("image/") && f.type !== "application/pdf") {
      toast.warning("Please choose a PDF or an image.");
      return;
    }
    if (f.size > 8 * 1024 * 1024) {
      toast.warning(`"${f.name}" is larger than 8MB.`);
      return;
    }
    setFile(f);
  }

  async function upload(e: React.FormEvent) {
    e.preventDefault();
    if (!tenant || !file || !title.trim()) return;
    try {
      setUploading(true);
      const url = await uploadFile(file, { role: "owner", folder: "documents" });
      const res = await rentMasterFetch("/api/admin/documents", {
        method: "POST", role: "owner",
        body: JSON.stringify({ tenantId: tenant.id, title: title.trim(), docType, fileUrl: url }),
      });
      if (res.success) { setDocs((d) => [res.data, ...d]); setTitle(""); setFile(null); toast.success("Document uploaded."); }
    } catch (e: any) { toast.error(`Upload failed: ${e.message}`); }
    finally { setUploading(false); }
  }

  async function remove(id: string) {
    if (!(await confirmDialog({
      title: "Delete document?",
      message: "This permanently removes the document.",
      confirmLabel: "Delete",
      danger: true,
    }))) return;
    const prev = docs;
    setDocs((d) => d.filter((x) => x.id !== id));
    try {
      await rentMasterFetch(`/api/admin/documents/${id}`, { method: "DELETE", role: "owner" });
      toast.success("Document deleted.");
    } catch (e: any) { setDocs(prev); toast.error(`Delete failed: ${e.message}`); }
  }

  return (
    <Modal open={!!tenant} onClose={onClose} size="lg" title="Tenant documents"
      subtitle={tenant ? `${tenant.name} · visible only to this tenant` : undefined}>
      <form onSubmit={upload} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Document title" required>
            <TextInput required placeholder="e.g. Property deed" value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="Type">
            <Select value={docType} onChange={(e) => setDocType(e.target.value)}>
              <option value="deed">{t("Deed")}</option>
              <option value="agreement">{t("Agreement")}</option>
              <option value="receipt">{t("Receipt")}</option>
              <option value="other">{t("Other")}</option>
            </Select>
          </Field>
        </div>
        <Field label="File" required hint="PDF or image, up to 8MB.">
          {file ? (
            <div className="flex items-center justify-between rounded-xl border border-line/[0.08] bg-overlay/[0.02] px-3 py-2 text-sm text-fg">
              <span className="truncate">{file.name}</span>
              <button type="button" onClick={() => setFile(null)} className="ml-2 text-muted transition hover:text-danger"><X className="h-4 w-4" /></button>
            </div>
          ) : (
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-line/[0.12] bg-overlay/[0.02] px-4 py-4 text-sm text-muted transition hover:border-primary/40 hover:text-fg">
              <Upload className="h-4 w-4" /> {t("Choose a file")}
              <input type="file" accept="image/*,application/pdf" className="hidden"
                onChange={(e) => pickFile(e.target.files?.[0] ?? null)} />
            </label>
          )}
        </Field>
        <Button type="submit" loading={uploading} disabled={!file || !title.trim()} icon={Upload} className="w-full">
          Upload document
        </Button>
      </form>

      <div className="mt-6 space-y-2">
        <h4 className="text-[11px] font-bold uppercase tracking-wider text-subtle">{t("Existing documents")}</h4>
        {loading ? (
          <p className="text-sm text-subtle">{t("Loading…")}</p>
        ) : docs.length === 0 ? (
          <p className="text-sm text-subtle">{t("No documents yet for this tenant.")}</p>
        ) : (
          docs.map((d) => (
            <div key={d.id} className="flex items-center gap-3 rounded-xl border border-line/[0.06] bg-overlay/[0.02] px-3 py-2.5">
              <FileText className="h-4 w-4 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-fg">{d.title}</div>
                <div className="text-[10px] uppercase tracking-wider text-subtle">{d.doc_type ?? "document"} · {formatDate(d.created_at)}</div>
              </div>
              <a href={d.file_url} target="_blank" rel="noreferrer" title={t("Open")}
                className="rounded-lg p-1.5 text-muted transition hover:bg-overlay/[0.06] hover:text-primary"><Download className="h-4 w-4" /></a>
              <button type="button" onClick={() => remove(d.id)} title={t("Delete")}
                className="rounded-lg p-1.5 text-muted transition hover:bg-danger/10 hover:text-danger"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))
        )}
      </div>
    </Modal>
  );
}
