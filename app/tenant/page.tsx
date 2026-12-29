"use client";

import { ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard, CreditCard, Wrench, Bell, Plus, TriangleAlert,
  Megaphone, ReceiptText, CircleDollarSign, Send, Upload, X, CheckCircle2,
  Home, MapPin, Phone, User, Wallet, CalendarClock, Info, Building2, Users,
  FileText, Download, History, Receipt, Settings, ClipboardList, type LucideIcon,
} from "lucide-react";
import { cn } from "../../lib/cn";
import { rentMasterFetch, uploadFile, ApiError } from "../../lib/api-service";
import { toast } from "../../components/toast";
import { buildReceiptHtml } from "../../lib/receipt";
import { ReceiptModal } from "../../components/receipt-modal";
import { useSessionGuard } from "../../lib/use-session";
import { usePresenceHeartbeat } from "../../lib/presence";
import { useTabState } from "../../lib/use-tab";
import { useRevalidateOnFocus } from "../../lib/use-revalidate";
import { BillingLedger, BillingPayment, MaintenanceLog, Notice, PaymentStatus, PriorityLevel, TenantProfile, Document, ServiceChargeBreakdown, RentRevision, PayToConfig } from "../../types/api";
import { PayBillModal, claimMethodLabel } from "../../components/pay-bill-modal";
import { openNoticeTarget } from "../../lib/notice-nav";
import { OnboardingChecklist, type OnboardingStepView } from "../../components/onboarding-checklist";
import { useOnboardingDismiss } from "../../lib/onboarding";
import { HelpCard } from "../../components/help-card";
import { BulkReceiptGenerator } from "../../components/bulk-receipt-generator";
import { TenantOnboarding } from "../../components/tenant-onboarding";
import { OnboardingPendingBanner } from "../../components/onboarding-pending-banner";
import { useOnboardingSummary } from "../../lib/onboarding-summary";
import { formatCurrency, formatMonth, formatDate, ordinalDay } from "../../lib/format";
import { DashboardShell, NavItem } from "../../components/shell";
import { AttachmentStrip } from "../../components/attachments";
import { AppSettingsCard } from "../../components/app-settings-card";
import { TenantProfileCard } from "../../components/profile-card";
import { DataTable } from "../../components/data-table";
import { useT, useLang } from "../../lib/i18n";
import { translateNoticeText } from "../../lib/notice-i18n";
import { useUnreadNotices } from "../../lib/notices-seen";
import {
  Card, StatCard, Badge, Button, Modal, Field, TextInput, TextArea, Select,
  PageHeader, EmptyState, Alert, FullScreenLoader, SectionBanner, MetricCard, HubTile,
} from "../../components/ui";

const statusTone: Record<PaymentStatus, "emerald" | "amber" | "cyan" | "rose"> = {
  paid: "emerald", sent: "amber", partial: "cyan", unpaid: "rose",
};
/** Human labels for the invoice status. Elsewhere in this file the raw enum is rendered as a
 *  Badge child, which reads fine on its own; this map exists so the Home hub can drop the status
 *  into a longer sub-line without shipping a bare lowercase enum value into a sentence. */
const paymentStatusLabel: Record<PaymentStatus, string> = {
  paid: "Paid", sent: "Awaiting confirmation", partial: "Partly paid", unpaid: "Unpaid",
};
const priorityTone: Record<PriorityLevel, "slate" | "amber" | "rose"> = {
  low: "slate", medium: "amber", high: "rose", urgent: "rose",
};

export default function TenantDashboard() {
  const t = useT();
  const lang = useLang();
  const { session, checkingSession, logout } = useSessionGuard("tenant");
  usePresenceHeartbeat(!checkingSession);
  // No demo fallback: useSessionGuard resolves the session in an effect, so on the first render
  // this is undefined. A placeholder id here meant the loader below fired immediately with an id
  // that isn't ours — and the backend's IDOR guard answered "You may only view your own billing
  // history", which then sat at the top of the dashboard forever.
  const tenantId = session?.userId;

  const [tab, setTab] = useTabState("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [ledgers, setLedgers] = useState<BillingLedger[]>([]);
  const [logs, setLogs] = useState<MaintenanceLog[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [profile, setProfile] = useState<TenantProfile | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [serviceBreakdown, setServiceBreakdown] = useState<ServiceChargeBreakdown | null>(null);
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [rentRevisions, setRentRevisions] = useState<RentRevision[]>([]);
  const [rentHistoryOpen, setRentHistoryOpen] = useState(false);
  const [ticketOpen, setTicketOpen] = useState(false);
  const [breakdown, setBreakdown] = useState<BillingLedger | null>(null);
  // Read-only: the installments the owner has recorded against this tenant's invoices.
  const [payments, setPayments] = useState<BillingPayment[]>([]);
  // The landlord's pay-to details, read only. Null until the first ledger fetch lands.
  const [payTo, setPayTo] = useState<PayToConfig | null>(null);
  // The invoice whose "how did you pay?" modal is open.
  const [claimLedger, setClaimLedger] = useState<BillingLedger | null>(null);
  const [payToOpen, setPayToOpen] = useState(false);
  const [receipt, setReceipt] = useState<{ html: string; fileName: string } | null>(null);

  // `first` blanks the screen with a spinner; a background revalidation must not, or returning to
  // the tab would flash an empty dashboard over data that is already correct.
  const loadAll = useCallback(async (first = false) => {
    if (!tenantId) return; // wait for the real session — never fetch with a placeholder identity
    {
      try {
        if (first) setLoading(true);
        setError(""); // a stale failure must not outlive the request that caused it
        const [b, m, n, p, bp] = await Promise.allSettled([
          rentMasterFetch<{ data: BillingLedger[]; payTo?: PayToConfig }>(`/api/admin/billing/tenant/${tenantId}`, { role: "tenant" }),
          rentMasterFetch("/api/admin/maintenance", { role: "tenant" }),
          rentMasterFetch("/api/admin/notices", { role: "tenant" }),
          rentMasterFetch("/api/admin/tenants/me", { role: "tenant" }),
          rentMasterFetch("/api/admin/billing/payments", { role: "tenant" }),
        ]);
        // The owner has cut this tenant's access (unassigned, no override). Tenant JWTs carry no
        // revocation, so this mount check is what actually ends an already-signed-in session.
        if (p.status === "rejected" && (p.reason as ApiError)?.code === "LOGIN_BLOCKED") {
          toast.error((p.reason as ApiError).message);
          logout();
          return;
        }

        if (b.status === "fulfilled") {
          setLedgers(b.value.data || []);
          if (b.value.payTo) setPayTo(b.value.payTo);
        }
        if (bp.status === "fulfilled") setPayments(bp.value.data || []);
        if (m.status === "fulfilled") setLogs(m.value.data || []);
        if (n.status === "fulfilled") setNotices(n.value.data || []);
        if (p.status === "fulfilled") setProfile(p.value.data || null);
        const err = [b, m, n, p].find((r) => r.status === "rejected");
        if (err && err.status === "rejected") setError((err.reason as Error).message);
        // Documents fetched separately — a missing table shouldn't surface a dashboard error.
        try {
          const docsRes = await rentMasterFetch("/api/admin/documents", { role: "tenant" });
          setDocuments(docsRes.data || []);
        } catch { /* documents feature not provisioned yet */ }
        try {
          const revRes = await rentMasterFetch("/api/admin/rent-revisions", { role: "tenant" });
          setRentRevisions(revRes.data || []);
        } catch { /* ignore */ }
      } finally {
        setLoading(false);
      }
    }
    // `logout` is stable (it only ever calls location.replace); binding it would rebuild this on
    // every render and restart the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantId]);

  useEffect(() => { void loadAll(true); }, [loadAll]);

  // A tenant opens this app to see whether their rent was marked received. Loading once per mount
  // meant the answer stayed whatever it had been when they first opened it, so coming back to the
  // tab showed the same stale invoice. 30s-throttled.
  useRevalidateOnFocus(() => { void loadAll(); });

  // Load the property's service charge component breakdown once we know the property.
  const propertyIdForCharges = profile?.property?.id;
  useEffect(() => {
    if (!propertyIdForCharges) return;
    (async () => {
      try {
        const res = await rentMasterFetch(
          `/api/admin/service-charge?propertyId=${encodeURIComponent(propertyIdForCharges)}`,
          { role: "tenant" }
        );
        setServiceBreakdown(res.data || null);
      } catch { setServiceBreakdown(null); }
    })();
  }, [propertyIdForCharges]);

  const metrics = useMemo(() => {
    const dueLedger = ledgers.find((l) => l.payment_status !== "paid");
    const openTickets = logs.filter((l) => l.resolution_status !== "resolved").length;
    // What was actually received, including part-payments on invoices still open.
    const totalPaid = ledgers.reduce((s, l) => s + Number(l.amount_paid || 0), 0);
    // What's still owed on the open invoice — not its face value, which the tenant may have
    // already paid half of.
    const amountDue = dueLedger
      ? Math.max(0, Number(dueLedger.total_payable || 0) - Number(dueLedger.amount_paid || 0))
      : 0;
    return {
      dueLedger, openTickets, totalPaid, amountDue,
      // What the Home hub's Rent tile counts under each lens.
      ledgerCount: ledgers.length,
      unpaidCount: ledgers.filter((l) => l.payment_status !== "paid").length,
    };
  }, [ledgers, logs]);

  /** One invoice's installments, oldest first. */
  const paymentsFor = (ledgerId: string) =>
    payments.filter((p) => p.ledger_id === ledgerId).sort((a, b) => a.paid_on.localeCompare(b.paid_on));

  // Badge shows what's NEW, not the lifetime total — cleared by opening the tab.
  const { summary: onboardingSummary, refresh: refreshOnboarding } = useOnboardingSummary();
  const { unreadCount, markAllSeen } = useUnreadNotices(notices, tenantId && `tenant:${tenantId}`);
  useEffect(() => {
    if (tab === "notices") markAllSeen();
  }, [tab, markAllSeen]);

  const nav: NavItem[] = [
    { key: "overview", label: t("Home"), icon: LayoutDashboard },
    { key: "billing", label: t("Rent"), icon: CreditCard },
    { key: "maintenance", label: t("Requests"), icon: Wrench, badge: metrics.openTickets },
    { key: "notices", label: t("Notices"), icon: Bell, badge: unreadCount },
    { key: "documents", label: t("Documents"), icon: FileText, badge: documents.length },
    { key: "reports", label: t("Reports"), icon: ReceiptText },
    { key: "onboarding", label: t("Onboarding"), icon: ClipboardList,
      badge: onboardingSummary?.pendingCount || 0 },
    { key: "settings", label: t("Settings"), icon: Settings },
  ];

  const propertyId = ledgers[0]?.property_id;

  // Opens the shared payment modal instead of writing a bare "sent" flag. The modal collects HOW
  // the tenant paid (and optional txn id / remarks), then POSTs a claim; the backend flips the
  // ledger to sent and tells the landlord. The claim itself never records money.
  function markRentAsSent(id: string) {
    setClaimLedger(ledgers.find((l) => l.id === id) || null);
  }

  // Build a "Tenant Copy" receipt for a paid invoice and open the preview.
  function openTenantReceipt(l: BillingLedger) {
    const html = buildReceiptHtml({
      copyLabel: t("Tenant Copy"),
      // Matches the owner's copy: a property can carry its own name for receipts.
      ownerName: profile?.property?.receipt_name || profile?.owner?.name || "Owner",
      propertyAddress: profile?.property?.address || null,
      refNo: l.property_id || profile?.property?.id,
      billingMonth: l.billing_month,
      tenantName: l.tenants?.name || profile?.tenant.name || "Tenant",
      houseRent: l.rent_amount,
      serviceCharge: l.service_charge,
      extraCharge: l.extra_charge,
      discount: l.discount,
      total: l.total_payable,
      paymentStatus: l.payment_status,
      paidAt: l.paid_at,
      dueDay: profile?.tenant.due_date,
      payments: paymentsFor(l.id).map((p) => ({ paidOn: p.paid_on, amount: Number(p.amount) })),
      amountPaid: Number(l.amount_paid || 0),
      note: l.extra_charge_remarks,
      signatureUrl: profile?.owner?.signature_url,
    });
    setReceipt({ html, fileName: `rent-receipt-${l.billing_month}` });
  }

  if (checkingSession || loading)
    return <FullScreenLoader label="Loading your home…" sub="Fetching rent, requests & notices" />;

  return (
    <DashboardShell
      brand="tenant"
      roleLabel={t("Resident Hub")}
      sessionName={session?.name}
      sessionId={session?.userId}
      nav={nav}
      active={tab}
      onNavigate={setTab}
      onLogout={logout}
      sidebarTop={profile ? <PropertySidebarCard profile={profile} /> : undefined}
    >
      {error && <div className="mb-6"><Alert>{error}</Alert></div>}
      <OnboardingPendingBanner role="tenant" summary={onboardingSummary} onNavigate={setTab} />

      {tab === "overview" && (
        <HomeTab
          profile={profile}
          notices={notices}
          metrics={metrics}
          nav={nav}
          sessionName={session?.name}
          onNavigate={setTab}
          ledgers={ledgers}
          payTo={payTo}
          onShowPayTo={() => setPayToOpen(true)}
          onReceipt={openTenantReceipt}
          onNewRequest={() => setTicketOpen(true)}
          onPayRent={() => metrics.dueLedger && markRentAsSent(metrics.dueLedger.id)}
          onBreakdown={() => metrics.dueLedger && setBreakdown(metrics.dueLedger)}
          onServiceBreakdown={() => setServiceModalOpen(true)}
          onRentHistory={() => setRentHistoryOpen(true)}
        />
      )}

      {tab === "billing" && (
        <div className="space-y-6">
          <PageHeader title="Rent & ledger" subtitle="Your complete billing history." />
          <div className="grid grid-cols-2 gap-4">
            <StatCard label="Amount due" accent="rose" value={formatCurrency(metrics.amountDue)} />
            <StatCard label="Total paid" accent="emerald" value={formatCurrency(metrics.totalPaid)} />
          </div>
          {ledgers.length === 0 ? (
            <EmptyState icon={ReceiptText} title="No invoices yet" hint="Your rent invoices will appear here once your owner generates them." />
          ) : (
            <DataTable
              rows={ledgers}
              rowKey={(l) => l.id}
              minWidth="min-w-[560px]"
              columns={[
                { key: "month", label: "Month", slot: "title",
                  className: "font-semibold text-heading",
                  cell: (l) => formatMonth(l.billing_month, lang) },
                { key: "rent", label: "Rent", className: "text-fg",
                  cell: (l) => formatCurrency(l.rent_amount) },
                { key: "extra", label: "Service + Extra", className: "text-fg",
                  cell: (l) => formatCurrency(Number(l.service_charge) + Number(l.extra_charge)) },
                // The figure only. It used to be a button with an Info icon, but a slotted cell
                // renders inside the card's header button and nothing interactive may live there —
                // so the breakdown became a proper action below, which is a bigger tap target than
                // a 14px icon ever was.
                { key: "total", label: "Total", slot: "meta",
                  className: "font-bold text-success",
                  cell: (l) => <span className="font-bold text-success">{formatCurrency(l.total_payable)}</span> },
                { key: "status", label: "Status", slot: "badge",
                  cell: (l) => (
                    <>
                      <Badge tone={statusTone[l.payment_status]}>{l.payment_status}</Badge>
                      {l.payment_status === "partial" && (
                        <span className="mt-1 block text-xs text-subtle">
                          {t("{0} paid").replace("{0}", formatCurrency(l.amount_paid))}
                        </span>
                      )}
                    </>
                  ) },
              ]}
              actions={{
                label: "Payment",
                items: (l) => [
                  { label: "View charge breakdown", icon: Info, tone: "neutral",
                    onClick: () => setBreakdown(l) },
                  // Any recorded payment is worth a receipt — it's the tenant's proof of what
                  // they've handed over so far, settled or not.
                  Number(l.amount_paid) > 0 && {
                    label: "Download receipt", icon: Receipt, tone: "primary",
                    onClick: () => openTenantReceipt(l),
                  },
                ],
                render: (l) => <BillPaymentAction ledger={l} onSend={markRentAsSent} />,
              }}
            />
          )}
        </div>
      )}

      {tab === "maintenance" && (
        <div className="space-y-6">
          <PageHeader title="Maintenance" subtitle="Report issues and track their progress."
            action={<Button icon={Plus} onClick={() => setTicketOpen(true)} disabled={!propertyId}>{t("New request")}</Button>} />
          {!propertyId && (
            <Alert>We couldn't determine your unit yet — once you have a billing record you can file tickets.</Alert>
          )}
          {logs.length === 0 ? (
            <EmptyState icon={Wrench} title="No requests filed" hint="Report a maintenance issue and your owner will be notified."
              action={<Button icon={Plus} onClick={() => setTicketOpen(true)} disabled={!propertyId}>{t("New request")}</Button>} />
          ) : (
            <div className="grid gap-4">
              {logs.map((m) => (
                <Card key={m.id} className="space-y-3 p-5">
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
                      <span className="font-semibold text-muted">{t("Owner update:")}</span>{m.resolution_remarks}
                    </div>
                  )}
                  <div className="flex items-center gap-2 border-t border-line/[0.06] pt-3 text-xs text-subtle">
                    <span>{formatDate(m.created_at, lang)}</span>
                    <Badge
                      tone={m.resolution_status === "resolved" ? "emerald" : m.resolution_status === "in_progress" ? "cyan" : "amber"}
                      className="ml-auto">
                      {m.resolution_status.replace("_", " ")}
                    </Badge>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "notices" && (
        <div className="space-y-6">
          <PageHeader title="Notices" subtitle="Announcements from your property owner." />
          {notices.length === 0 ? (
            <EmptyState icon={Bell} title="Inbox empty" hint="You'll see building updates and reminders here." />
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
                    {clickable && (
                      <p className="pt-1 text-xs font-semibold text-primary">{t("Tap to open")} →</p>
                    )}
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
      )}

      {tab === "documents" && (
        <div className="space-y-6">
          <PageHeader title="Documents" subtitle="Files your owner has shared with you — view or download." />
          {documents.length === 0 ? (
            <EmptyState icon={FileText} title="No documents yet"
              hint="When your owner shares a deed, agreement or receipt, it will appear here." />
          ) : (
            <div className="grid gap-3">
              {documents.map((d) => (
                <Card key={d.id} className="flex items-center gap-3 p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-heading">{d.title}</div>
                    <div className="text-[11px] uppercase tracking-wider text-subtle">
                      {d.doc_type ?? "document"} · {formatDate(d.created_at, lang)}
                    </div>
                  </div>
                  <a href={d.file_url} target="_blank" rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-surface-2/80 px-3 py-1.5 text-xs font-semibold text-heading transition hover:bg-surface-2/80">
                    <Download className="h-3.5 w-3.5" /> Download
                  </a>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "reports" && (
        <BulkReceiptGenerator audience="tenant" />
      )}

      {tab === "onboarding" && (
        <TenantOnboarding audience="tenant" profile={profile?.tenant || null}
          property={profile?.property || null} owner={profile?.owner || null}
          onChanged={refreshOnboarding} />
      )}

      {tab === "settings" && (
        <div className="space-y-6">
          <PageHeader title="Settings" subtitle="Your profile and this device's preferences." />
          <TenantProfileCard />
          <AppSettingsCard />
        </div>
      )}

      <TicketModal
        open={ticketOpen}
        onClose={() => setTicketOpen(false)}
        propertyId={propertyId}
        tenantId={tenantId}
        onCreated={(m) => setLogs((x) => [m, ...x])}
      />
      <BillBreakdownModal ledger={breakdown} payments={breakdown ? paymentsFor(breakdown.id) : []}
        onClose={() => setBreakdown(null)} />
      <ServiceChargeBreakdownModal
        open={serviceModalOpen}
        onClose={() => setServiceModalOpen(false)}
        breakdown={serviceBreakdown}
        serviceCharge={profile?.tenant.service_charge}
      />
      <RentHistoryModal
        open={rentHistoryOpen}
        onClose={() => setRentHistoryOpen(false)}
        revisions={rentRevisions}
        currentRent={profile?.tenant.monthly_rent}
      />
      <ReceiptModal open={!!receipt} onClose={() => setReceipt(null)}
        html={receipt?.html || ""} fileName={receipt?.fileName} />
      <Modal open={payToOpen} onClose={() => setPayToOpen(false)} title={t("How to pay")}>
        <div className="space-y-3">
          {payTo?.qrUrl && (
            <img src={payTo.qrUrl} alt={t("Payment QR code")}
              className="mx-auto h-44 w-44 rounded-xl bg-white object-contain p-2" />
          )}
          {payTo?.account && (
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-muted">{t("Account details")}</div>
              <p className="mt-1 whitespace-pre-wrap text-sm font-semibold text-fg">{payTo.account}</p>
            </div>
          )}
          {payTo?.instructions && <p className="text-sm text-muted">{payTo.instructions}</p>}
          {!payTo?.account && !payTo?.qrUrl && !payTo?.instructions && (
            <p className="text-sm text-muted">
              {t("Your landlord hasn't added payment details yet. Ask them how they want to receive rent.")}
            </p>
          )}
        </div>
      </Modal>

      <PayBillModal
        open={!!claimLedger}
        onClose={() => setClaimLedger(null)}
        payTo={payTo}
        source="rent"
        refId={claimLedger?.id || ""}
        amountLabel={claimLedger
          ? `${formatMonth(claimLedger.billing_month)} · ${formatCurrency(Math.max(0, Number(claimLedger.total_payable || 0) - Number(claimLedger.amount_paid || 0)))}`
          : ""}
        onSubmitted={() => loadAll()}
      />
    </DashboardShell>
  );
}

/* ============================================================ HOME */
// The tenant Home is a HUB, matching the owner Overview (app/owner/page.tsx): a resident strip,
// the two numbers that decide whether this month needs any action, and a launcher for every other
// tab. The old 3-up StatCard row and the standalone due-rent callout are gone — both said the same
// thing the metric pair and the rent line now say, in two more places that could disagree.
//
// What did NOT move up here: ResidenceCard and the latest notice. ResidenceCard is the only route
// to the service-charge breakdown and rent-history modals, so deleting it would strand both.

/** Remembers whether the Home body is expanded. Per browser, per device. */
const HOME_OPEN_KEY = "bari360-tenant-home-open";

type TileTone = "neutral" | "primary" | "success" | "warning" | "danger";

function HomeTab({
  profile, notices, metrics, nav, sessionName, ledgers, payTo, onShowPayTo, onReceipt,
  onNavigate, onNewRequest, onPayRent, onBreakdown, onServiceBreakdown, onRentHistory,
}: {
  profile: TenantProfile | null;
  notices: Notice[];
  metrics: {
    dueLedger?: BillingLedger; openTickets: number; totalPaid: number; amountDue: number;
    ledgerCount: number; unpaidCount: number;
  };
  ledgers: BillingLedger[];
  payTo: PayToConfig | null;
  onShowPayTo: () => void;
  onReceipt: (l: BillingLedger) => void;
  /** The shell's own nav array. The tile grid is built from it so the two can never disagree
   *  about what exists, what it is called, or what its badge says. */
  nav: NavItem[];
  sessionName?: string;
  onNavigate: (key: string) => void;
  onNewRequest: () => void;
  onPayRent: () => void;
  onBreakdown: () => void;
  onServiceBreakdown: () => void;
  onRentHistory: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const { dismissed: onboardingDismissed, dismiss: dismissOnboarding } = useOnboardingDismiss("tenant");

  // Initialised to `true` and corrected on mount rather than read from storage during render:
  // reading localStorage while rendering desynchronises the server-rendered HTML from the
  // client's first paint. Someone who collapsed it sees one frame of the expanded layout.
  const [open, setOpen] = useState(true);
  useEffect(() => {
    try {
      if (localStorage.getItem(HOME_OPEN_KEY) === "0") setOpen(false);
    } catch { /* private mode / storage disabled — stay expanded */ }
  }, []);
  function toggleOpen() {
    setOpen((prev) => {
      const next = !prev;
      try { localStorage.setItem(HOME_OPEN_KEY, next ? "1" : "0"); } catch { /* ignore */ }
      return next;
    });
  }

  // Which number the Rent tile reports. A LENS on the same ledger, not a filter: nothing is
  // hidden anywhere else on the screen, and the tile still opens the full Rent tab.
  const [lens, setLens] = useState<"all" | "due">("all");

  const due = metrics.dueLedger;
  const monthlyRent =
    Number(profile?.tenant.monthly_rent || 0) + Number(profile?.tenant.service_charge || 0);
  const paidOnDue = due ? Number(due.amount_paid || 0) : 0;
  const payableOnDue = due ? Number(due.total_payable || 0) : 0;

  // "Toky Manjil (Flat 3B)". Whole phrases either side of the assembly — a bare "Flat" is not a
  // translatable string, and the parentheses are punctuation, not copy.
  // Two steps, not one nested template: the i18n scanner reads a `${}` that itself contains a
  // quoted string as the end of the template, and everything after it in the file desyncs.
  const flatPart = profile?.property?.flat_no
    ? t("Flat {0}").replace("{0}", profile.property.flat_no)
    : "";
  const flatLine = flatPart
    ? `${profile!.property!.name} (${flatPart})`
    : profile?.property?.name || t("Your residence");

  // How each tile presents itself, keyed by nav key. Everything else about a tile — its label,
  // icon and badge — comes straight off the nav item.
  const tileMeta: Record<string, { sub: ReactNode; tone: TileTone }> = {
    billing: {
      tone: metrics.amountDue > 0 ? "danger" : "success",
      sub: metrics.amountDue > 0
        ? t("{0} due").replace("{0}", formatCurrency(metrics.amountDue))
        : t("All settled"),
    },
    maintenance: { tone: "warning", sub: t("{0} active").replace("{0}", String(metrics.openTickets)) },
    notices: { tone: "neutral", sub: t("From management") },
    documents: { tone: "primary", sub: t("Agreements & receipts") },
    reports: { tone: "neutral", sub: t("Your rent receipts") },
    onboarding: { tone: "neutral", sub: t("Your documents") },
    settings: { tone: "neutral", sub: t("Preferences") },
  };

  // Every tab except this one. Order, labels and badges all come from nav.
  const tiles = nav.filter((n) => n.key !== "overview");

  const paidLedger = ledgers.find((l) => l.payment_status === "paid");
  const sentLedger = ledgers.find((l) => l.payment_status === "sent" || l.payment_status === "paid");
  const payToReady = !!(payTo?.account || payTo?.qrUrl || payTo?.instructions);
  const onboardingSteps: OnboardingStepView[] = [
    {
      label: t("See this month's rent"),
      help: t("Your landlord's bills appear on the Rent tab. Tap to take a look."),
      actionLabel: t("Open Rent"),
      done: ledgers.length > 0,
      onGo: () => onNavigate("billing"),
    },
    {
      label: t("See how to pay"),
      help: t("Your landlord can add an account or QR code so you know where to send rent."),
      actionLabel: t("Payment details"),
      done: payToReady,
      onGo: onShowPayTo,
    },
    {
      label: t("Tell your landlord when you've paid"),
      help: t("Choose how you paid, add a transaction reference if you have one, and they will confirm."),
      actionLabel: t("Mark as sent"),
      done: !!sentLedger,
      onGo: () => metrics.dueLedger?.payment_status === "unpaid" ? onPayRent() : onNavigate("billing"),
    },
    ...(paidLedger ? [{
      label: t("Save your receipt"),
      help: t("Your confirmed payment has a receipt you can download or share."),
      actionLabel: t("Open receipt"),
      done: false,
      onGo: () => onReceipt(paidLedger),
    }] : []),
  ];

  return (
    <div className="space-y-3">
      {/* ---- Who is signed in, where they live, and the actions worth a shortcut ---- */}
      <Card className="flex items-center gap-3 p-3.5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Badge tone={due ? "amber" : "emerald"}>{due ? "Rent due" : "All settled"}</Badge>
            {sessionName && (
              <span className="truncate text-sm font-bold text-heading">{sessionName}</span>
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
            <span className="truncate">{flatLine}</span>
            {monthlyRent > 0 && (
              <>
                {/* A drawn dot, not a middot character: a punctuation-only text node is copy as
                    far as check-i18n is concerned, and there is nothing here to translate. */}
                <span className="h-1 w-1 shrink-0 rounded-full bg-faint" aria-hidden />
                <span className="font-bold text-success">
                  {t("{0}/month").replace("{0}", formatCurrency(monthlyRent))}
                </span>
              </>
            )}
          </div>
        </div>
        {/* The pay button is absent unless the invoice is still unpaid — its absence IS the
            information, and "I've sent it" on an invoice already flagged as sent is a lie. */}
        <div className="flex shrink-0 items-center gap-2">
          {due && due.payment_status === "unpaid" && (
            <Button size="sm" icon={Send} onClick={onPayRent} className="rounded-full">
              I&apos;ve sent it
            </Button>
          )}
          <Button size="sm" variant="secondary" icon={Plus} onClick={onNewRequest} className="rounded-full">
            Request
          </Button>
        </div>
      </Card>

      {!onboardingDismissed && (
        <OnboardingChecklist
          title={t("New here? Start with these")}
          subtitle={t("A short guide to your rent, payments and receipts. Hide it whenever you like.")}
          steps={onboardingSteps}
          onDismiss={dismissOnboarding}
        />
      )}
      <HelpCard role="tenant"
        description={t("Short guides on your rent, how to pay, and how to flag a payment.")} />

      {/* ---- The section header, which is also its collapse control ---- */}
      <SectionBanner
        title="Home"
        badgeLabel="Live"
        subtitle="Your rent, requests & notices"
        icon={LayoutDashboard}
        open={open}
        onToggle={toggleOpen}
      />

      {open && (
        <div className="space-y-3 animate-fade-in">
          {/* ---- The two numbers that decide whether this month needs action ---- */}
          <div className="grid grid-cols-2 gap-3">
            <MetricCard
              tone="success"
              label="Monthly rent"
              icon={CircleDollarSign}
              value={formatCurrency(monthlyRent)}
              sub={t("Rent + service charge")}
            />
            <MetricCard
              tone="danger"
              label="Amount due"
              icon={TriangleAlert}
              value={formatCurrency(metrics.amountDue)}
              sub={due
                ? `${formatMonth(due.billing_month, lang)} · ${t(paymentStatusLabel[due.payment_status])}`
                : t("All settled")}
            />
          </div>

          {/* ---- The open invoice, in one line, with the lens for the Rent tile ---- */}
          <Card className="flex items-center gap-2.5 p-3.5">
            {due
              ? <TriangleAlert className="h-5 w-5 shrink-0 text-warning" aria-hidden />
              : <CheckCircle2 className="h-5 w-5 shrink-0 text-success" aria-hidden />}
            <span className="min-w-0 flex-1 text-[13px] font-bold text-heading">
              {due
                ? t("Rent for {0}: {1} of {2} paid")
                    .replace("{0}", formatMonth(due.billing_month, lang))
                    .replace("{1}", formatCurrency(paidOnDue))
                    .replace("{2}", formatCurrency(payableOnDue))
                : profile?.tenant.due_date
                  ? t("No rent due — next bill on the {0}").replace("{0}", ordinalDay(profile.tenant.due_date))
                  : t("No rent due right now.")}
            </span>
            {/* The breakdown link lived on the due-rent card this hub replaced. It has to survive
                somewhere or BillBreakdownModal becomes unreachable from Home. */}
            {due && (
              <button
                type="button"
                onClick={onBreakdown}
                aria-label={t("Charge breakdown")}
                title={t("Charge breakdown")}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary transition hover:bg-primary/20"
              >
                <Info className="h-3.5 w-3.5" aria-hidden />
              </button>
            )}
            <div className="flex shrink-0 rounded-full border border-success/30 bg-success/10 p-0.5 text-[10px] font-bold">
              {(["all", "due"] as const).map((key) => (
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
                  {t(key === "all" ? "All" : "Due")}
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
                  // The lens only ever changes what the Rent tile reports.
                  badge={item.key === "billing"
                    ? (lens === "due" ? metrics.unpaidCount : metrics.ledgerCount)
                    : item.badge}
                  onClick={() => onNavigate(item.key)}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* ---- Kept below the hub: the residence details and the latest bulletin ---- */}
      {profile && (
        <ResidenceCard
          profile={profile}
          onServiceBreakdown={onServiceBreakdown}
          onRentHistory={onRentHistory}
        />
      )}

      <Card className="space-y-3 p-6">
        <div className="flex items-center gap-2">
          <Megaphone className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-bold text-fg">{t("Latest notice")}</h3>
        </div>
        {notices[0] ? (
          <div className="rounded-xl border border-line/[0.06] bg-overlay/[0.03] p-4">
            <h4 className="font-bold text-primary">{translateNoticeText(notices[0].title, t)}</h4>
            <p className="mt-1 text-sm text-fg">{translateNoticeText(notices[0].content, t)}</p>
            <p className="mt-2 font-mono text-[10px] text-subtle">{formatDate(notices[0].created_at, lang)}</p>
          </div>
        ) : (
          <p className="text-sm text-subtle">{t("No announcements right now.")}</p>
        )}
      </Card>
    </div>
  );
}

/* ============================================================ RESIDENCE CARDS */
// Compact property card pinned to the top of the desktop sidebar.
function PropertySidebarCard({ profile }: { profile: TenantProfile }) {
  const t = useT();
  const p = profile.property;
  if (!p) return null;
  return (
    <div className="rounded-xl border border-line/[0.06] bg-gradient-to-br from-success/[0.08] to-accent/[0.04] p-3.5">
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-success/15 text-success">
          <Home className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <div className="truncate text-xs font-bold text-heading">{p.name}</div>
          <div className="truncate text-[10px] text-subtle">{t("Flat {0}").replace("{0}", p.flat_no)}</div>
        </div>
      </div>
      <div className="mt-2.5 flex items-start gap-1.5 text-[10px] leading-relaxed text-muted">
        <MapPin className="mt-0.5 h-3 w-3 shrink-0" />
        <span className="line-clamp-2">{p.address}</span>
      </div>
      <div className="mt-2.5 flex items-center justify-between border-t border-line/[0.06] pt-2">
        <span className="text-[10px] uppercase tracking-wider text-subtle">{t("Monthly rent")}</span>
        <span className="text-xs font-bold text-success">{formatCurrency(profile.tenant.monthly_rent)}</span>
      </div>
    </div>
  );
}

function InfoRow({
  icon: Icon, label, value, strong, action,
}: {
  icon: LucideIcon; label: string; value: string; strong?: boolean;
  action?: { icon: LucideIcon; title: string; onClick: () => void };
}) {
  const t = useT();
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-subtle" />
      <div className="min-w-0 flex-1">
        <div className="text-[10px] uppercase tracking-wider text-subtle">{t(label)}</div>
        <div className={cn("text-sm text-fg", strong && "font-bold text-success")}>{value}</div>
      </div>
      {action && (
        <button type="button" onClick={action.onClick} title={action.title}
          className="mt-0.5 rounded-md p-1 text-primary transition hover:bg-overlay/[0.06]">
          <action.icon className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

// Full property + rent + owner details shown on the overview tab (visible on mobile too).
function ResidenceCard({
  profile, onServiceBreakdown, onRentHistory,
}: {
  profile: TenantProfile;
  onServiceBreakdown: () => void;
  onRentHistory: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const { tenant, property, owner } = profile;
  const ownerName = owner?.name || "Your property owner";
  return (
    <Card className="p-6">
      <div className="mb-5 flex items-center gap-2">
        <Building2 className="h-4 w-4 text-success" />
        <h3 className="text-sm font-bold text-fg">{t("Your residence")}</h3>
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        <div className="space-y-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-subtle">{t("Property")}</div>
          <div className="text-sm font-semibold text-heading">{property?.name ?? "—"}</div>
          <InfoRow icon={Home} label="Flat / Unit" value={property?.flat_no ?? "—"} />
          <InfoRow icon={MapPin} label="Address" value={property?.address ?? "—"} />
        </div>
        <div className="space-y-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-subtle">{t("Rent terms")}</div>
          <InfoRow icon={Wallet} label="Monthly rent" value={formatCurrency(tenant.monthly_rent)} strong
            action={{ icon: History, title: "Rent revision history", onClick: onRentHistory }} />
          <InfoRow icon={ReceiptText} label="Service charge" value={formatCurrency(tenant.service_charge)}
            action={{ icon: Info, title: "View service charge breakdown", onClick: onServiceBreakdown }} />
          <InfoRow icon={CreditCard} label="Advance held" value={formatCurrency(tenant.advance_amount)} />
          <InfoRow icon={CalendarClock} label="Rent due" value={`${ordinalDay(tenant.due_date)} of each month`} />
        </div>
        <div className="space-y-4">
          <div className="space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-subtle">{t("Your details")}</div>
            <InfoRow icon={User} label="Name" value={tenant.name} />
            <InfoRow icon={Phone} label="Number" value={tenant.phone} />
            <InfoRow icon={Users} label="Household" value={`${tenant.family_members} member${tenant.family_members === 1 ? "" : "s"}`} />
            {tenant.rented_date && <InfoRow icon={CalendarClock} label="Resident since" value={formatDate(tenant.rented_date, lang)} />}
          </div>
          <div className="space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-subtle">{t("Owner contact")}</div>
            <InfoRow icon={User} label="Owner" value={ownerName} />
            {owner?.phone && <InfoRow icon={Phone} label="Number" value={owner.phone} />}
          </div>
        </div>
      </div>
    </Card>
  );
}

function BreakRow({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: "emerald" }) {
  const t = useT();
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className={strong ? "text-sm font-bold text-heading" : "text-sm text-muted"}>{t(label)}</span>
      <span className={
        strong ? "text-base font-black text-success"
          : tone === "emerald" ? "text-sm font-semibold text-success"
            : "text-sm font-semibold text-fg"
      }>{value}</span>
    </div>
  );
}

// Itemised breakdown of a single invoice's charges.
function BillBreakdownModal({
  ledger, payments, onClose,
}: { ledger: BillingLedger | null; payments: BillingPayment[]; onClose: () => void }) {
  const t = useT();
  const lang = useLang();
  const balance = ledger
    ? Math.max(0, Number(ledger.total_payable || 0) - Number(ledger.amount_paid || 0))
    : 0;
  return (
    <Modal open={!!ledger} onClose={onClose} title="Charge breakdown"
      subtitle={ledger ? `Invoice for ${formatMonth(ledger.billing_month, lang)}` : undefined}>
      {ledger && (
        <div className="space-y-1">
          <BreakRow label="Base rent" value={formatCurrency(ledger.rent_amount)} />
          <BreakRow label="Service charge" value={formatCurrency(ledger.service_charge)} />
          {Number(ledger.extra_charge) > 0 && (
            <BreakRow
              label={ledger.extra_charge_remarks ? `Extra charge · ${ledger.extra_charge_remarks}` : "Extra charge"}
              value={formatCurrency(ledger.extra_charge)} />
          )}
          {Number(ledger.discount) > 0 && (
            <BreakRow label="Discount" value={`− ${formatCurrency(ledger.discount)}`} tone="emerald" />
          )}
          <div className="my-3 border-t border-line/[0.08]" />
          <BreakRow label="Total payable" value={formatCurrency(ledger.total_payable)} strong />
          {payments.length > 0 && (
            <>
              <div className="my-3 border-t border-line/[0.08]" />
              {payments.map((p, i) => (
                <BreakRow key={p.id} label={`${ordinalDay(i + 1)} payment · ${formatDate(p.paid_on, lang)}`}
                  value={`− ${formatCurrency(p.amount)}`} tone="emerald" />
              ))}
              {balance > 0 && <BreakRow label="Balance due" value={formatCurrency(balance)} strong />}
            </>
          )}
          <div className="flex items-center justify-between pt-3">
            <span className="text-xs text-subtle">{t("Status")}</span>
            <Badge tone={statusTone[ledger.payment_status]}>{ledger.payment_status}</Badge>
          </div>
        </div>
      )}
    </Modal>
  );
}

const SERVICE_CHARGE_ITEMS: { key: keyof ServiceChargeBreakdown; label: string }[] = [
  { key: "caretaker", label: "Caretaker" },
  { key: "security_guard", label: "Security guard" },
  { key: "lift_maintenance", label: "Lift maintenance" },
  { key: "water", label: "Water" },
  { key: "common_electricity", label: "Common electricity" },
  { key: "common_gas", label: "Common gas" },
  { key: "dust_collectors", label: "Dust collectors" },
];

// Component breakdown of the monthly service charge, loaded from service_charge_breakdowns.
function ServiceChargeBreakdownModal({
  open, onClose, breakdown, serviceCharge,
}: {
  open: boolean; onClose: () => void;
  breakdown: ServiceChargeBreakdown | null;
  serviceCharge?: number;
}) {
  const t = useT();
  const items = breakdown
    ? SERVICE_CHARGE_ITEMS
        .map((it) => ({ ...it, amount: Number(breakdown[it.key] || 0) }))
        .filter((it) => it.amount > 0)
    : [];
  const total = items.reduce((s, it) => s + it.amount, 0);

  return (
    <Modal open={open} onClose={onClose} title="Service charge breakdown"
      subtitle="What your monthly service charge covers.">
      {items.length === 0 ? (
        <p className="text-sm text-muted">
          {t("Your owner hasn't published a service charge breakdown for your unit yet.")}
        </p>
      ) : (
        <div className="space-y-1">
          {items.map((it) => (
            <BreakRow key={it.key} label={it.label} value={formatCurrency(it.amount)} />
          ))}
          <div className="my-3 border-t border-line/[0.08]" />
          <BreakRow label="Total service charge" value={formatCurrency(total)} strong />
          {typeof serviceCharge === "number" && Math.abs(serviceCharge - total) > 0.01 && (
            <p className="pt-2 text-[11px] text-subtle">
              {t("Your billed service charge is {0}.").replace("{0}", formatCurrency(serviceCharge))}
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}

// Read-only rent revision trail for the tenant (owner makes the revisions).
function RentHistoryModal({
  open, onClose, revisions, currentRent,
}: {
  open: boolean; onClose: () => void;
  revisions: RentRevision[];
  currentRent?: number;
}) {
  const t = useT();
  const lang = useLang();
  return (
    <Modal open={open} onClose={onClose} title="Rent revision history"
      subtitle="Every change to your rent, most recent first.">
      {typeof currentRent === "number" && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-line/[0.06] bg-overlay/[0.03] px-4 py-3">
          <span className="text-sm font-semibold text-fg">{t("Current rent")}</span>
          <span className="text-lg font-black text-success">{formatCurrency(currentRent)}</span>
        </div>
      )}
      {revisions.length === 0 ? (
        <p className="text-sm text-muted">{t("No rent revisions yet — your rent has stayed the same since you moved in.")}</p>
      ) : (
        <div className="space-y-2">
          {revisions.map((r) => {
            const increased = Number(r.new_rent) >= Number(r.old_rent);
            return (
              <div key={r.id} className="flex items-center justify-between rounded-lg border border-line/[0.06] bg-overlay/[0.02] px-3 py-2.5">
                <span className="text-xs text-muted">{formatDate(r.changed_at, lang)}</span>
                <span className="text-sm">
                  <span className="text-muted">{formatCurrency(r.old_rent)}</span>
                  <span className="mx-1.5 text-subtle">→</span>
                  <span className={cn("font-bold", increased ? "text-danger" : "text-success")}>
                    {formatCurrency(r.new_rent)}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      )}
    </Modal>
  );
}

// Per-bill payment control for the tenant: mark unpaid rent as "sent",
// or show the confirmation state once the owner has acted.
function BillPaymentAction({
  ledger, onSend,
}: { ledger: BillingLedger; onSend: (id: string) => void }) {
  const t = useT();
  if (ledger.payment_status === "paid") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-success">
        <CheckCircle2 className="h-3.5 w-3.5" /> {t("Confirmed")}
      </span>
    );
  }
  if (ledger.payment_status === "sent") {
    return (
      <div className="space-y-0.5">
        <span className="text-xs text-warning">{t("Awaiting owner confirmation")}</span>
        {ledger.claim && (
          <div className="text-[11px] text-subtle">
            {claimMethodLabel(t, ledger.claim.method)}
            {ledger.claim.reference ? ` · #${ledger.claim.reference}` : ""}
          </div>
        )}
      </div>
    );
  }
  // Partly paid: the owner has confirmed some of it, so "I've sent it" would be misleading —
  // what the tenant needs to see is what's left.
  if (ledger.payment_status === "partial") {
    return (
      <span className="text-xs font-semibold text-danger">
        {t("{0} still due").replace("{0}", formatCurrency(Math.max(0, Number(ledger.total_payable || 0) - Number(ledger.amount_paid || 0))))}
      </span>
    );
  }
  return (
    <Button variant="secondary" icon={Send} onClick={() => onSend(ledger.id)}>
      I&apos;ve sent it
    </Button>
  );
}

function TicketModal({
  open, onClose, propertyId, tenantId, onCreated,
}: {
  open: boolean; onClose: () => void; propertyId?: string; tenantId?: string;
  onCreated: (m: MaintenanceLog) => void;
}) {
  const t = useT();
  const empty = { issueTitle: "", issueDescription: "", priorityLevel: "medium" };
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
    if (!propertyId || !tenantId) return;
    try {
      setSaving(true);
      // Upload every selected image in parallel, then attach their URLs to the ticket.
      const attachmentFileUrls = items.length
        ? await Promise.all(items.map((it) => uploadFile(it.file, { role: "tenant", folder: "maintenance" })))
        : [];

      const res = await rentMasterFetch("/api/admin/maintenance", {
        method: "POST", role: "tenant",
        body: JSON.stringify({
          propertyId, tenantId, issueTitle: form.issueTitle,
          issueDescription: form.issueDescription, priorityLevel: form.priorityLevel,
          attachmentFileUrls, estimatedCost: 0,
        }),
      });
      if (res.success) { onCreated(res.data); reset(); onClose(); toast.success("Maintenance request submitted."); }
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={() => { reset(); onClose(); }} title="Report an issue" subtitle="Your owner will be notified immediately.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Issue title" required>
          <TextInput required placeholder="e.g. Washroom pipe leakage" value={form.issueTitle}
            onChange={(e) => setForm({ ...form, issueTitle: e.target.value })} />
        </Field>
        <Field label="Description" required>
          <TextArea required rows={4} placeholder={t("Describe the problem in detail…")} value={form.issueDescription}
            onChange={(e) => setForm({ ...form, issueDescription: e.target.value })} />
        </Field>
        <Field label="Priority">
          <Select value={form.priorityLevel} onChange={(e) => setForm({ ...form, priorityLevel: e.target.value })}>
            <option value="low">{t("Low — standard wear")}</option>
            <option value="medium">{t("Medium — needs attention")}</option>
            <option value="high">{t("High — damaging")}</option>
            <option value="urgent">{t("Urgent — critical failure")}</option>
          </Select>
        </Field>
        <Field label="Photos of the issue" hint="Attach one or more images (max 8MB each).">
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
              <span>{items.length ? "Add more" : "Add photo"}</span>
              <input type="file" accept="image/*" multiple className="hidden"
                onChange={(e) => { addFiles(e.target.files); e.currentTarget.value = ""; }} />
            </label>
          </div>
        </Field>
        <Button type="submit" loading={saving} className="w-full">
          {saving ? "Submitting…" : "Submit request"}
        </Button>
      </form>
    </Modal>
  );
}
