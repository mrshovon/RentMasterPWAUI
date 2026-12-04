"use client";

import { useEffect, useState } from "react";
import { FileText, Printer, Users, ReceiptText } from "lucide-react";
import { rentMasterFetch } from "../lib/api-service";
import { toast } from "./toast";
import { useT, useLang } from "../lib/i18n";
import { formatCurrency, formatDate, formatMonth } from "../lib/format";
import { buildTenantReportHtml } from "../lib/tenant-report-print";
import { DataTable } from "./data-table";
import { PrintModal } from "./print-modal";
import { BulkReceiptGenerator } from "./bulk-receipt-generator";
import {
  Badge, Button, Card, EmptyState, Field, PageHeader, Select, StatCard, TextInput,
} from "./ui";
import type {
  Property, Tenant, TenantReport, TenantReportMonthStatus, TenantReportTenant,
} from "../types/api";

// =====================================================================================
// OWNER — ACTIVE TENANT REPORTS
//
// Both screens share one filtered query (see the backend route). "Active" = assigned to a unit.
// The filter bar drives BOTH reports; changing a filter does not fire a request until Generate, so
// typing a year cannot send a burst of queries. Print uses the same data through a self-contained
// A4 builder, so the on-screen table and the printed document cannot disagree.
// =====================================================================================

function statusTone(status: TenantReportMonthStatus) {
  switch (status) {
    case "Paid": return "emerald" as const;
    case "Partial": return "amber" as const;
    case "Due": return "rose" as const;
    case "Upcoming": return "indigo" as const;
    case "Bill not generated": return "slate" as const;
    default: return "slate" as const;
  }
}

const monthName = (month: number, lang: string) =>
  new Date(2020, month - 1, 1).toLocaleString(lang === "bn" ? "bn-BD" : "en-US", { month: "long" });

export function TenantReportsTab({
  properties, tenants,
}: {
  properties: Property[];
  tenants: Tenant[];
}) {
  const t = useT();
  const lang = useLang();
  const now = new Date();
  const [kind, setKind] = useState<"summary" | "details">("summary");
  const [year, setYear] = useState(String(now.getFullYear()));
  const [fromMonth, setFromMonth] = useState("1");
  const [toMonth, setToMonth] = useState("12");
  const [propertyId, setPropertyId] = useState("");
  const [tenantId, setTenantId] = useState("");
  const [report, setReport] = useState<TenantReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [printing, setPrinting] = useState<{ html: string; title: string; fileName: string } | null>(null);

  const invalidRange = Number(fromMonth) > Number(toMonth);

  async function generate() {
    if (invalidRange) {
      toast.error(t("The start month must be before the end month."));
      return;
    }
    try {
      setLoading(true);
      const qs = new URLSearchParams({
        kind,
        year,
        from_month: fromMonth,
        to_month: toMonth,
        property_id: propertyId,
        tenant_id: tenantId,
      });
      setReport(await rentMasterFetch<TenantReport>(`/api/admin/tenant-reports?${qs}`));
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }

  // A useful first screen: default to this year's full range without making the admin press a
  // button. Later changes wait for Generate on purpose.
  useEffect(() => { void generate(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  function printReport() {
    if (!report) return;
    const title = kind === "details"
      ? t("Active Tenant Details Report")
      : t("Active Tenant Summary Report");
    setPrinting({
      html: buildTenantReportHtml(report, lang === "bn" ? "bn" : "en"),
      title,
      fileName: `tenant-${kind}-report-${year}-${fromMonth}-${toMonth}`,
    });
  }

  const filteredTenants = propertyId ? tenants.filter((tn) => tn.property_id === propertyId) : tenants;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Active tenant reports"
        subtitle="Rent collected and balances for assigned tenants, month by month."
      />

      <BulkReceiptGenerator audience="landlord" properties={properties} tenants={tenants} />

      <Card className="p-5">
        <form onSubmit={(e) => { e.preventDefault(); void generate(); }} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Report">
              <Select value={kind} onChange={(e) => setKind(e.target.value as "summary" | "details")}>
                <option value="summary">{t("Summary")}</option>
                <option value="details">{t("Details")}</option>
              </Select>
            </Field>
            <Field label="Year" required>
              <TextInput type="number" min={2000} max={2100} value={year}
                onChange={(e) => setYear(e.target.value)} />
            </Field>
            <Field label="Property / Unit">
              <Select value={propertyId} onChange={(e) => { setPropertyId(e.target.value); setTenantId(""); }}>
                <option value="">{t("All properties")}</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}{p.flat_no ? ` — ${p.flat_no}` : ""}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="From month" required>
              <Select value={fromMonth} onChange={(e) => setFromMonth(e.target.value)}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={String(m)}>{monthName(m, lang)}</option>
                ))}
              </Select>
            </Field>
            <Field label="To month" required error={invalidRange ? t("The start month must be before the end month.") : ""}>
              <Select value={toMonth} onChange={(e) => setToMonth(e.target.value)}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={String(m)}>{monthName(m, lang)}</option>
                ))}
              </Select>
            </Field>
            <Field label="Tenant">
              <Select value={tenantId} onChange={(e) => setTenantId(e.target.value)}>
                <option value="">{t("All active tenants")}</option>
                {filteredTenants.map((tn) => (
                  <option key={tn.id} value={tn.id}>{tn.name || tn.phone}</option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" icon={FileText} loading={loading} disabled={invalidRange}>
              {t("Generate report")}
            </Button>
            <Button type="button" variant="secondary" icon={Printer} onClick={printReport}
              disabled={!report || report.tenants.length === 0}>
              {t("Print report")}
            </Button>
          </div>
        </form>
      </Card>

      {report && report.tenants.length === 0 && (
        <EmptyState icon={Users} title="No active tenants"
          hint="Assign a tenant to a property first — unassigned tenants cannot be billed or reported here." />
      )}

      {report?.tenants.map((rt) => (
        <TenantReportCard key={rt.header.tenantId} report={rt} kind={kind} />
      ))}

      <PrintModal
        open={!!printing}
        onClose={() => setPrinting(null)}
        html={printing?.html || ""}
        title={printing?.title || ""}
        fileName={printing?.fileName}
      />
    </div>
  );
}

function TenantReportCard({ report, kind }: { report: TenantReportTenant; kind: "summary" | "details" }) {
  const t = useT();
  const lang = useLang();
  const h = report.header;
  const k = report.kpis;

  return (
    <Card className="space-y-5 p-5">
      <div>
        <h3 className="flex items-center gap-2 text-base font-bold text-heading">
          <Users className="h-4 w-4 text-primary" /> {h.name || t("Tenant")}
          {h.flatNo && <span className="text-sm font-normal text-muted">— {h.flatNo}</span>}
        </h3>
        <div className="mt-2 grid gap-x-6 gap-y-1 text-xs text-muted sm:grid-cols-3">
          <span>{t("Phone")}: <b className="text-fg">{h.phone || "—"}</b></span>
          <span>{t("NID")}: <b className="text-fg">{h.nid || "—"}</b></span>
          <span>{t("Property / Unit")}: <b className="text-fg">
            {[h.propertyName, h.flatNo].filter(Boolean).join(" / ") || "—"}
          </b></span>
          <span>{t("Move-in")}: <b className="text-fg">{h.moveInDate ? formatDate(h.moveInDate) : "—"}</b></span>
          <span>{t("Monthly rent")}: <b className="text-fg">{formatCurrency(h.monthlyRent)}</b></span>
          <span>{t("Advance held")}: <b className="text-fg">{formatCurrency(h.advanceAmount)}</b></span>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Total rent collected" value={formatCurrency(k.totalCollected)} icon={ReceiptText} accent="emerald" />
        <StatCard label="Total due" value={formatCurrency(k.totalDue)} icon={ReceiptText} accent="rose" />
        <StatCard label="Number of dues" value={String(k.numberOfDues)} accent="amber" />
        <StatCard label="Number of partial payments" value={String(k.numberOfPartialPayments)} accent="indigo" />
        <StatCard label="Amount to be collected" value={formatCurrency(k.amountToCollect)} accent="cyan" />
      </div>

      {kind === "summary" ? (
        <DataTable
          rows={report.months}
          rowKey={(m) => m.monthKey}
          title={t("Monthly summary")}
          columns={[
            { key: "month", label: t("Month"), slot: "title",
              cell: (m) => formatMonth(m.monthKey, lang === "bn" ? "bn" : "en") },
            { key: "billed", label: t("Billed"), slot: "meta", align: "right",
              cell: (m) => formatCurrency(m.billed) },
            { key: "paid", label: t("Paid"), align: "right", cell: (m) => formatCurrency(m.paid) },
            { key: "due", label: t("Due"), align: "right", cell: (m) => formatCurrency(m.due) },
            { key: "status", label: t("Status"), slot: "badge",
              cell: (m) => <Badge tone={statusTone(m.status)}>{t(m.status)}</Badge> },
          ]}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line/10 text-left text-xs uppercase tracking-wider text-muted">
                <th className="py-2">{t("Month")}</th>
                <th className="py-2 text-right">{t("Billed")}</th>
                <th className="py-2 text-right">{t("Paid")}</th>
                <th className="py-2 text-right">{t("Due")}</th>
                <th className="py-2">{t("Status")}</th>
              </tr>
            </thead>
            <tbody>
              {report.months.map((m) => (
                <tr key={m.monthKey} className="border-b border-line/[0.06] align-top">
                  <td className="py-3">
                    <div className="font-semibold text-heading">
                      {formatMonth(m.monthKey, lang === "bn" ? "bn" : "en")}
                    </div>
                    {m.breakdown && (
                      <p className="mt-0.5 text-[11px] text-muted">
                        {t("Rent")}: {formatCurrency(m.breakdown.rent)} · {t("Service charge")}: {formatCurrency(m.breakdown.serviceCharge)}
                        {Number(m.breakdown.extraCharge) > 0 ? ` · ${t("Extra")}: ${formatCurrency(m.breakdown.extraCharge)}` : ""}
                        {Number(m.breakdown.discount) > 0 ? ` · ${t("Discount")}: ${formatCurrency(m.breakdown.discount)}` : ""}
                      </p>
                    )}
                    {m.payments.length ? (
                      <ul className="mt-1 space-y-1 text-xs text-muted">
                        {m.payments.map((p) => (
                          <li key={p.id}>
                            {formatDate(p.date)} · <b className="text-fg">{formatCurrency(p.amount)}</b>
                            {" · "}{p.method}{p.note ? ` · ${p.note}` : ""}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-xs text-subtle">{t("No payments recorded")}</p>
                    )}
                  </td>
                  <td className="py-3 text-right">{formatCurrency(m.billed)}</td>
                  <td className="py-3 text-right">{formatCurrency(m.paid)}</td>
                  <td className="py-3 text-right">{formatCurrency(m.due)}</td>
                  <td className="py-3"><Badge tone={statusTone(m.status)}>{t(m.status)}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
