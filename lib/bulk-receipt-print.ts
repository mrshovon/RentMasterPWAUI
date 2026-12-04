import { translate as tr } from "./i18n";
import { formatCurrency, formatDate, formatMonth } from "./format";
import type { BulkReceipt, BulkReceiptPayload } from "../types/api";

// =====================================================================================
// BULK RECEIPT BOOK — counterfoil (two-part) A4 printing.
//
// One receipt per month. Dual layout puts the Landlord's copy and the Tenant's copy side by side
// with a dashed perforation; tenant-only layout prints one full-width copy. Receipts are grouped
// into fixed A4 pages (3 dual / 4 single) HERE, so a receipt can never be split by the printer.
//
// The ONLY signature image is the owner's, from the same metadata source every existing receipt
// uses. The tenant's signature is always a blank line — no tenant signature is stored anywhere.
// Blank (pre-printed) books also leave amounts, installments and status as blank lines.
// =====================================================================================

export type ReceiptLayout = "dual" | "tenant";

const CSS = `
*{box-sizing:border-box}
body{margin:0;background:#eef1f5;padding:18px;font-family:"Segoe UI",Roboto,Arial,sans-serif;color:#111}
.doc{max-width:820px;margin:0 auto}
.page{background:#fff;padding:6mm;box-shadow:0 1px 6px rgba(0,0,0,.12);break-after:page;page-break-after:always}
.page:last-child{break-after:auto;page-break-after:auto}
.title{text-align:center;font-size:13px;font-weight:800;letter-spacing:1px;margin:0 0 10px;text-transform:uppercase}
.receipt{border:1px solid #222;padding:8px 9px 6px;background:#fff;break-inside:avoid;page-break-inside:avoid;min-height:150px}
.receipt.dual{display:grid;grid-template-columns:1fr 8px 1fr;gap:0}
.cut{display:flex;flex-direction:column;align-items:center;justify-content:center;border-left:1px dashed #555;border-right:1px dashed #555;font-size:9px;line-height:1.4;color:#333;word-break:break-all;padding:0}
.hcut{text-align:center;font-size:10px;letter-spacing:2px;color:#888;margin:4px 0 3px;line-height:1}
.copy{font-size:10px;font-weight:800;letter-spacing:.8px;border-bottom:1px solid #222;padding-bottom:4px;margin-bottom:6px;text-align:center}
.row{display:flex;justify-content:space-between;gap:8px;font-size:11px;line-height:1.55}
.row .k{color:#444}
.row .v{font-weight:700;text-align:right}
.blank{border-bottom:1px solid #777;min-width:70px;display:inline-block;height:13px}
.tx{font-size:10.5px;line-height:1.5;margin-top:4px}
.tx div{display:flex;justify-content:space-between;gap:6px}
.badge{border:1px solid #222;padding:1px 6px;font-weight:800;font-size:10px}
.signs{display:flex;justify-content:space-between;gap:10px;margin-top:14px;font-size:10px}
.signs .s{flex:1;text-align:center}
.signs .line{border-top:1px solid #333;height:20px;margin-top:14px}
.signs img{max-height:34px;max-width:120px;object-fit:contain;display:block;margin:0 auto}
.watermark{font-size:9px;color:#aaa;text-align:right}
@media print{body{background:#fff;padding:0}.page{box-shadow:none;padding:0}}
@page{size:A4 portrait;margin:5mm}
`;

function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const money = (n: number | null) => n === null ? `<span class="blank"></span>` : formatCurrency(n);

// Written by ADD_BILLING_PAYMENTS.sql on rows backfilled when installments shipped. Keep it out
// of printed receipts — it explains a migration, not a payment the tenant made.
const LEGACY_INSTALLMENT_NOTE = "Recorded before installments were supported";

function installmentLabel(index: number, count: number, status: string | null): string {
  if (status === "Paid" && index === count - 1) return tr("Final Payment");
  return tr("Installment {0}").replace("{0}", String(index + 1));
}

function valueOrBlank(value: string | null | undefined): string {
  return value && String(value).trim() ? esc(value) : `<span class="blank"></span>`;
}

function signature(signatureUrl: string | null, caption: string): string {
  return `<div class="s">${signatureUrl ? `<img src="${esc(signatureUrl)}" alt="Signature" />` : ""}
    <div class="line"></div><div>${esc(caption)}</div></div>`;
}

function dataRows(r: BulkReceipt, lang: "en" | "bn"): string {
  const billed = r.mode === "blank" ? money(r.rent) : money(r.billed);
  return `
    <div class="row"><span class="k">${esc(tr("Receipt No."))}</span><span class="v">${esc(r.receiptNo)}</span></div>
    <div class="row"><span class="k">${esc(tr("Billing Month"))}</span><span class="v">${esc(formatMonth(r.monthKey, lang))}</span></div>
    <div class="row"><span class="k">${esc(tr("Property / Unit"))}</span><span class="v">${esc(
      [r.property.receiptName || r.property.name, r.property.flatNo].filter(Boolean).join(" / ") || "—")}</span></div>
    <div class="row"><span class="k">${esc(tr("Tenant"))}</span><span class="v">${valueOrBlank(r.tenant.name)}</span></div>
    <div class="row"><span class="k">${esc(tr("Phone"))}</span><span class="v">${valueOrBlank(r.tenant.phone)}</span></div>
    <div class="row"><span class="k">${esc(tr("Monthly Rent"))}</span><span class="v">${esc(formatCurrency(r.rent))}</span></div>
    <div class="row"><span class="k">${esc(tr("Total Paid"))}</span><span class="v">${money(r.paid)}</span></div>
    <div class="row"><span class="k">${esc(tr("Due Balance"))}</span><span class="v">${money(r.due)}</span></div>
    <div class="row"><span class="k">${esc(tr("Status"))}</span><span class="v">${
      r.status ? `<span class="badge">${esc(tr(r.status))}</span>` : `<span class="blank"></span>`}</span></div>
    ${r.mode === "blank" ? "" : `<div class="row"><span class="k">${esc(tr("Billed"))}</span><span class="v">${billed}</span></div>`}`;
}

function installments(r: BulkReceipt, lang: "en" | "bn", detailed: boolean): string {
  if (r.mode === "blank") {
    return `<div class="tx">${esc(tr("Installments"))}: <span class="blank"></span></div>`;
  }
  if (!r.installments.length) {
    return `<div class="tx">${esc(tr("No payments recorded"))}</div>`;
  }
  return `<div class="tx"><b>${esc(detailed ? tr("Payment History") : tr("Installments"))}</b>
    ${r.installments.map((p, i) => detailed
      ? `<div><span>${esc(installmentLabel(i, r.installments.length, r.status))}</span>
         <span>${esc(formatDate(p.date))} — ${esc(formatCurrency(p.amount))}${
           p.note && p.note !== LEGACY_INSTALLMENT_NOTE ? ` · ${esc(p.note)}` : ""}</span></div>`
      : `<div><span>${esc(formatDate(p.date))}</span><span>${esc(formatCurrency(p.amount))}</span></div>`
    ).join("")}
  </div>`;
}

function copy(r: BulkReceipt, signatureUrl: string | null, side: "landlord" | "tenant", lang: "en" | "bn"): string {
  const detailed = side === "tenant";
  const label = side === "landlord" ? "OFFICE / LANDLORD COPY" : "TENANT COPY";
  const ownSig = r.mode === "recorded" ? signatureUrl : null;
  return `<div>
    <div class="copy">${esc(tr(label))}</div>
    ${dataRows(r, lang)}
    ${installments(r, lang, detailed)}
    <div class="signs">
      ${signature(ownSig, side === "landlord" ? tr("Received By (Landlord)") : tr("Landlord Signature"))}
    </div>
  </div>`;
}

function receiptHtml(r: BulkReceipt, signatureUrl: string | null, layout: ReceiptLayout, lang: "en" | "bn"): string {
  if (layout === "tenant") return `<div class="receipt">${copy(r, signatureUrl, "tenant", lang)}</div>`;
  return `<div class="receipt dual">${copy(r, signatureUrl, "landlord", lang)}
    <div class="cut">✂</div>
    ${copy(r, signatureUrl, "tenant", lang)}</div>`;
}

export function buildBulkReceiptHtml(
  payload: BulkReceiptPayload,
  lang: "en" | "bn",
  layout: ReceiptLayout,
): string {
  const perPage = layout === "dual" ? 3 : 4;
  const pages: string[] = [];
  for (let i = 0; i < payload.receipts.length; i += perPage) {
    const chunk = payload.receipts.slice(i, i + perPage);
    pages.push(`<section class="page">
      <h2 class="title">${esc(tr("Bari360 Rent Receipt"))}</h2>
      ${chunk.map((r, j) => `${j ? `<div class="hcut">- - - - - - - - - - - - - - - - - -</div>` : ""}
        ${receiptHtml(r, payload.owner.signatureUrl, layout, lang)}`).join("")}
      <div class="watermark">${esc(tr("Printed"))} ${esc(new Date().toLocaleDateString("en-GB"))}</div>
    </section>`);
  }
  return `<!doctype html><html><head><meta charset="utf-8" />
    <title>${esc(tr("Rent receipts"))}</title><style>${CSS}</style></head>
    <body><div class="doc">${pages.join("") || `<p>${esc(tr("No receipts to print."))}</p>`}</div></body></html>`;
}
