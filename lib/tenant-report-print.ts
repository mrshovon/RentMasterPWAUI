import { translate as tr } from "./i18n";
import { formatCurrency, formatDate, formatMonth } from "./format";
import type { TenantReport, TenantReportTenant } from "../types/api";

// =====================================================================================
// PRINTABLE ACTIVE TENANT REPORTS
//
// Same approach as lib/building-print.ts: a COMPLETE self-contained HTML document with every
// rule inlined, so the preview iframe and the print window are identical. `thead` repeats across
// page breaks and each tenant block avoids splitting, so a multi-tenant run stays readable.
// Labels go through tr(): these documents leave the app in EN or BN and never translate live.
// =====================================================================================

function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const money = (n: number) => formatCurrency(n);

// Written by ADD_BILLING_PAYMENTS.sql as the note on rows backfilled when installments shipped.
// Useful on screen, noise on a printed statement — it explains a migration, not a payment.
const LEGACY_INSTALLMENT_NOTE = "Recorded before installments were supported";

const CSS = `
*{box-sizing:border-box}
body{margin:0;background:#eef1f5;padding:24px;font-family:"Segoe UI",Roboto,Arial,sans-serif;color:#111}
.sheet{max-width:860px;margin:0 auto;padding:32px 34px;background:#fff;box-shadow:0 1px 6px rgba(0,0,0,.12)}
.hd{text-align:center;border-bottom:2px solid #111;padding-bottom:12px;margin-bottom:20px}
.hd .b{font-size:25px;font-weight:800}
.hd .s{font-size:12px;color:#555;margin-top:4px}
.tenant{page-break-inside:avoid;margin-bottom:28px}
.tenant h2{font-size:17px;margin:0 0 8px;padding-bottom:6px;border-bottom:1px solid #bbb}
.meta{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:12px;margin-bottom:12px}
.meta span b{font-weight:700}
.kpis{display:flex;flex-wrap:wrap;gap:10px;margin:12px 0}
.kpi{flex:1 1 150px;border:1px solid #ddd;border-radius:8px;padding:10px 12px}
.kpi .l{font-size:10px;text-transform:uppercase;color:#666;letter-spacing:.4px}
.kpi .v{font-size:17px;font-weight:800;margin-top:3px}
table{width:100%;border-collapse:collapse;font-size:12px;margin-top:8px}
th,td{border:1px solid #ccc;padding:7px 8px;text-align:left}
th{background:#f1f3f5;font-weight:700}
td.r,th.r{text-align:right}
thead{display:table-header-group}
tr{page-break-inside:avoid}
.tx{font-size:11px;color:#444;padding:3px 8px 6px 18px;background:#fafafa}
.status{font-weight:700}
.ft{margin-top:26px;border-top:1px solid #bbb;padding-top:8px;font-size:10px;color:#666;display:flex;justify-content:space-between}
@media print{body{background:#fff;padding:0}.sheet{box-shadow:none;max-width:none;padding:0}}
`;

function shell(title: string, subtitle: string, body: string): string {
  return `<!doctype html><html><head><meta charset="utf-8" /><title>${esc(title)}</title><style>${CSS}</style></head>
<body><div class="sheet">
  <div class="hd"><div class="b">Bari360</div><div class="s">${esc(title)}</div><div class="s">${esc(subtitle)}</div></div>
  ${body}
  <div class="ft"><span>Bari360 — ${esc(tr("Property management, made simple."))}</span><span>${esc(tr("Printed"))} ${esc(new Date().toLocaleDateString("en-GB"))}</span></div>
</div></body></html>`;
}

function headerBlock(t: TenantReportTenant["header"]): string {
  const h = t;
  return `<h2>${esc(h.name || tr("Tenant"))}${h.flatNo ? ` — ${esc(h.flatNo)}` : ""}</h2>
  <div class="meta">
    <span>${esc(tr("Phone"))}: <b>${esc(h.phone || "—")}</b></span>
    <span>${esc(tr("NID"))}: <b>${esc(h.nid || "—")}</b></span>
    <span>${esc(tr("Property / Unit"))}: <b>${esc([h.propertyName, h.flatNo].filter(Boolean).join(" / ") || "—")}</b></span>
    <span>${esc(tr("Move-in"))}: <b>${esc(h.moveInDate ? formatDate(h.moveInDate) : "—")}</b></span>
    <span>${esc(tr("Monthly rent"))}: <b>${esc(money(h.monthlyRent))}</b></span>
    <span>${esc(tr("Advance held"))}: <b>${esc(money(h.advanceAmount))}</b></span>
  </div>`;
}

function kpiBlock(k: TenantReportTenant["kpis"]): string {
  const items: [string, string][] = [
    [tr("Total rent collected"), money(k.totalCollected)],
    [tr("Total due"), money(k.totalDue)],
    [tr("Number of dues"), String(k.numberOfDues)],
    [tr("Number of partial payments"), String(k.numberOfPartialPayments)],
    [tr("Amount to be collected"), money(k.amountToCollect)],
  ];
  return `<div class="kpis">${items.map(([label, value]) =>
    `<div class="kpi"><div class="l">${esc(label)}</div><div class="v">${esc(value)}</div></div>`).join("")}</div>`;
}

function summaryTable(t: TenantReportTenant, lang: "en" | "bn"): string {
  return `<table><thead><tr>
    <th>${esc(tr("Month"))}</th><th class="r">${esc(tr("Billed"))}</th>
    <th class="r">${esc(tr("Paid"))}</th><th class="r">${esc(tr("Due"))}</th>
    <th>${esc(tr("Status"))}</th>
  </tr></thead><tbody>
  ${t.months.map((m) => `<tr>
    <td>${esc(formatMonth(m.monthKey, lang))}</td>
    <td class="r">${esc(money(m.billed))}</td>
    <td class="r">${esc(money(m.paid))}</td>
    <td class="r">${esc(money(m.due))}</td>
    <td class="status">${esc(tr(m.status))}</td>
  </tr>`).join("")}
  </tbody></table>`;
}

function detailsTable(t: TenantReportTenant, lang: "en" | "bn"): string {
  return `<table><thead><tr>
    <th>${esc(tr("Month"))}</th><th class="r">${esc(tr("Billed"))}</th>
    <th class="r">${esc(tr("Paid"))}</th><th class="r">${esc(tr("Due"))}</th>
    <th>${esc(tr("Status"))}</th>
  </tr></thead><tbody>
  ${t.months.map((m) => `<tr>
    <td>${esc(formatMonth(m.monthKey, lang))}${
      m.breakdown
        ? ` — ${esc(tr("Rent"))}: ${esc(money(m.breakdown.rent))} · ${esc(tr("Service charge"))}: ${esc(money(m.breakdown.serviceCharge))}${
            m.breakdown.extraCharge > 0 ? ` · ${esc(tr("Extra"))}: ${esc(money(m.breakdown.extraCharge))}` : ""
          }${m.breakdown.discount > 0 ? ` · ${esc(tr("Discount"))}: ${esc(money(m.breakdown.discount))}` : ""}`
        : ""
    }</td>
    <td class="r">${esc(money(m.billed))}</td>
    <td class="r">${esc(money(m.paid))}</td>
    <td class="r">${esc(money(m.due))}</td>
    <td class="status">${esc(tr(m.status))}</td>
  </tr>${m.payments.length
    ? m.payments.map((p) => `<tr><td colspan="5" class="tx">
        ${esc(tr("Payment date"))}: <b>${esc(formatDate(p.date))}</b> ·
        ${esc(tr("Amount"))}: <b>${esc(money(p.amount))}</b> ·
        ${esc(tr("Method"))}: <b>${esc(p.method)}</b>${p.note && p.note !== LEGACY_INSTALLMENT_NOTE ? ` · ${esc(tr("Note"))}: ${esc(p.note)}` : ""}
      </td></tr>`).join("")
    : `<tr><td colspan="5" class="tx">${esc(tr("No payments recorded"))}</td></tr>`}`).join("")}
  </tbody></table>`;
}

export function buildTenantReportHtml(report: TenantReport, lang: "en" | "bn"): string {
  const details = report.filters.kind === "details";
  const title = details ? tr("Active Tenant Details Report") : tr("Active Tenant Summary Report");
  const subtitle = `${formatMonth(report.filters.year + "-" + String(report.filters.fromMonth).padStart(2, "0"), lang)} — ${
    formatMonth(report.filters.year + "-" + String(report.filters.toMonth).padStart(2, "0"), lang)}`;
  const body = report.tenants.map((t) =>
    `<section class="tenant">${headerBlock(t.header)}${kpiBlock(t.kpis)}${
      details ? detailsTable(t, lang) : summaryTable(t, lang)}</section>`).join("");
  return shell(title, subtitle, body || `<p>${esc(tr("No active tenants match these filters."))}</p>`);
}
