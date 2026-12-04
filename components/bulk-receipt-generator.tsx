"use client";

import { useMemo, useState } from "react";
import { FileText, Printer, X } from "lucide-react";
import { rentMasterFetch } from "../lib/api-service";
import { toast } from "./toast";
import { useT, useLang } from "../lib/i18n";
import { buildBulkReceiptHtml, type ReceiptLayout } from "../lib/bulk-receipt-print";
import { PrintModal } from "./print-modal";
import { Button, Card, Field, PageHeader, Select, TextInput } from "./ui";
import type { BulkReceiptPayload, Property, Tenant } from "../types/api";

// =====================================================================================
// BULK RECEIPT BOOK GENERATOR
//
// One form for two roles. Landlords may pre-print blank books or reprint recorded receipts for
// their active tenants. Tenants are scoped entirely by the backend's verified tenant header and
// only ever get their own recorded receipts, tenant-copy-only — no blank books, no tenant picker.
// =====================================================================================

const monthName = (month: number, lang: string) =>
  new Date(2020, month - 1, 1).toLocaleString(lang === "bn" ? "bn-BD" : "en-US", { month: "long" });

export function BulkReceiptGenerator({
  audience, properties = [], tenants = [],
}: {
  audience: "landlord" | "tenant";
  properties?: Property[];
  tenants?: Tenant[];
}) {
  const t = useT();
  const lang = useLang();
  const now = new Date();
  const isTenant = audience === "tenant";

  const [year, setYear] = useState(String(now.getFullYear()));
  const [fromMonth, setFromMonth] = useState("1");
  const [toMonth, setToMonth] = useState("12");
  const [mode, setMode] = useState<"blank" | "recorded">(isTenant ? "recorded" : "blank");
  const [scope, setScope] = useState<"all" | "paid_partial">("all");
  const [layout, setLayout] = useState<ReceiptLayout>(isTenant ? "tenant" : "dual");
  const [propertyId, setPropertyId] = useState("");
  const [tenantId, setTenantId] = useState("");
  const [payload, setPayload] = useState<BulkReceiptPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [printing, setPrinting] = useState<{ html: string; title: string; fileName: string } | null>(null);
  // The full-page preview pushes the rest of the Reports section down, so it is collapsible.
  const [showPreview, setShowPreview] = useState(true);

  const invalidRange = Number(fromMonth) > Number(toMonth);
  const filteredTenants = propertyId ? tenants.filter((tn) => tn.property_id === propertyId) : tenants;
  // Inline preview: the exact document that will print, without opening a second modal. Session
  // state alone decides whether it exists, so changing Layout updates it immediately.
  const previewHtml = useMemo(
    () => payload?.receipts.length
      ? buildBulkReceiptHtml(payload, lang === "bn" ? "bn" : "en", layout)
      : "",
    [payload, lang, layout],
  );

  async function generate() {
    if (invalidRange) { toast.error(t("The start month must be before the end month.")); return; }
    try {
      setLoading(true);
      const qs = new URLSearchParams({
        year, from_month: fromMonth, to_month: toMonth, mode, month_scope: scope,
      });
      if (!isTenant) {
        qs.set("property_id", propertyId);
        qs.set("tenant_id", tenantId);
      }
      setPayload(await rentMasterFetch<BulkReceiptPayload>(`/api/admin/bulk-receipts?${qs}`));
      setShowPreview(true); // a fresh report is worth looking at, but can then be collapsed
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }

  function printReceipts() {
    if (!payload?.receipts.length) return;
    setPrinting({
      html: buildBulkReceiptHtml(payload, lang === "bn" ? "bn" : "en", layout),
      title: t("Rent receipts"),
      fileName: `rent-receipts-${mode}-${year}-${fromMonth}-${toMonth}`,
    });
  }

  return (
    <Card className="space-y-4 p-5">
      <PageHeader
        title={isTenant ? t("My rent receipts") : t("Bulk rent receipts")}
        subtitle={isTenant
          ? t("Print or save all of your rent receipts for a period in one go.")
          : t("Pre-print a blank receipt book, or reprint recorded receipts for your tenants.")}
      />

      <form onSubmit={(e) => { e.preventDefault(); void generate(); }} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Year" required>
            <TextInput type="number" min={2000} max={2100} value={year} onChange={(e) => setYear(e.target.value)} />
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

          {!isTenant && (
            <>
              <Field label="Receipt mode">
                <Select value={mode} onChange={(e) => setMode(e.target.value as "blank" | "recorded")}>
                  <option value="blank">{t("Pre-printed blank book")}</option>
                  <option value="recorded">{t("Recorded payments")}</option>
                </Select>
              </Field>
              <Field label="Copy layout">
                <Select value={layout} onChange={(e) => setLayout(e.target.value as ReceiptLayout)}>
                  <option value="dual">{t("Dual copy: landlord + tenant")}</option>
                  <option value="tenant">{t("Tenant copy only")}</option>
                </Select>
              </Field>
              <Field label="Months to include">
                <Select value={scope} onChange={(e) => setScope(e.target.value as "all" | "paid_partial")}>
                  <option value="all">{t("All months in range")}</option>
                  <option value="paid_partial">{t("Paid / partial months only")}</option>
                </Select>
              </Field>
              <Field label="Property / Unit">
                <Select value={propertyId} onChange={(e) => { setPropertyId(e.target.value); setTenantId(""); }}>
                  <option value="">{t("All properties")}</option>
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}{p.flat_no ? ` — ${p.flat_no}` : ""}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Active tenant">
                <Select value={tenantId} onChange={(e) => setTenantId(e.target.value)}>
                  <option value="">{t("All active tenants")}</option>
                  {filteredTenants.map((tn) => (
                    <option key={tn.id} value={tn.id}>{tn.name || tn.phone}</option>
                  ))}
                </Select>
              </Field>
            </>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="submit" icon={FileText} loading={loading} disabled={invalidRange}>
            {t("Generate receipts")}
          </Button>
          <Button type="button" variant="secondary" icon={Printer} onClick={printReceipts}
            disabled={!payload?.receipts.length}>
            {t("Print / save PDF")}
          </Button>
          {!showPreview && previewHtml && (
            <Button type="button" variant="ghost" onClick={() => setShowPreview(true)}>
              {t("Show preview")}
            </Button>
          )}
        </div>
      </form>

      {previewHtml && showPreview && (
        <div className="overflow-hidden rounded-xl border border-line/[0.08] bg-overlay/[0.02]">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
            <span className="text-xs font-semibold text-heading">{t("Preview")}</span>
            <div className="flex flex-wrap gap-1.5">
              <Button size="sm" variant="ghost" icon={X} onClick={() => setShowPreview(false)}>
                {t("Hide preview")}
              </Button>
              <Button size="sm" variant="ghost" icon={Printer} onClick={printReceipts}>
                {t("Print / save PDF")}
              </Button>
            </div>
          </div>
          <iframe srcDoc={previewHtml} title={t("Rent receipts")}
            className="h-[70vh] w-full bg-white lg:h-[80vh]" />
        </div>
      )}

      {payload && (
        <p className="text-sm text-muted">
          {t("{0} receipts ready to print").replace("{0}", String(payload.receipts.length))}
          {" · "}
          {payload.filters.mode === "blank" ? t("Blank book") : t("Recorded payments")}
        </p>
      )}

      <PrintModal
        open={!!printing}
        onClose={() => setPrinting(null)}
        html={printing?.html || ""}
        title={printing?.title || ""}
        fileName={printing?.fileName}
        nativeNotice={t("Printing a receipt book is a desktop task. Open this page on a computer.")}
      />
    </Card>
  );
}
