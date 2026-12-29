import { translate as tr } from "./i18n";
import { formatDate } from "./format";
import type { OnboardingHistory, OnboardingItem, OnboardingResponse } from "../types/api";

// =====================================================================================
// PRINTABLE DOCUMENT HANDOVER SUMMARY / RECEIPT
//
// Follows lib/building-print.ts: one COMPLETE self-contained HTML document with inlined CSS,
// so the PrintModal iframe and the printed page are identical. Every label goes through tr()
// so a Bangla reader gets Bangla. The acknowledgement clause explicitly names pending and
// re-requested items and appears in BOTH English and Bangla.
// =====================================================================================

function esc(value: unknown): string {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const CSS = `
*{box-sizing:border-box}
body{margin:0;background:#eef1f5;padding:20px;font-family:"Segoe UI",Roboto,Arial,sans-serif;color:#111}
.sheet{max-width:820px;margin:0 auto;padding:28px 32px;background:#fff;box-shadow:0 1px 6px rgba(0,0,0,.12)}
.hd{text-align:center;border-bottom:2px solid #111;padding-bottom:12px;margin-bottom:16px}
.hd .b{font-size:24px;font-weight:800}.hd .s{font-size:12px;color:#555;margin-top:4px}
.meta{display:grid;grid-template-columns:1fr 1fr;gap:4px 20px;font-size:12px;margin-bottom:14px}
.meta b{font-weight:700}
table{width:100%;border-collapse:collapse;font-size:11px;margin-top:8px}
th,td{border:1px solid #ccc;padding:6px 7px;text-align:left;vertical-align:top}
th{background:#f1f3f5;font-weight:700}thead{display:table-header-group}tr{page-break-inside:avoid}
.ack{border:1px solid #333;padding:12px;margin-top:18px;font-size:11px;line-height:1.6}
.ack h3{margin:0 0 6px;font-size:12px}.ack .bn{margin-top:8px;padding-top:8px;border-top:1px dashed #aaa}
.signs{display:flex;justify-content:space-between;gap:30px;margin-top:22px;font-size:11px}
.signs .s{flex:1;text-align:center}.signs .line{border-top:1px solid #333;margin-top:24px;padding-top:4px}
.ft{margin-top:22px;border-top:1px solid #bbb;padding-top:6px;font-size:10px;color:#666;display:flex;justify-content:space-between}
@media print{body{background:#fff;padding:0}.sheet{box-shadow:none;max-width:none;padding:0}}
@page{size:A4 portrait;margin:12mm}
`;

function statusLabel(s: OnboardingItem["status"]): string {
  return tr(s === "pending" ? "Pending" : s === "submitted" ? "Awaiting confirmation"
    : s === "confirmed" ? "Confirmed" : s === "deleted" ? "Deleted by owner" : "Re-requested");
}

function submissionLabel(s: OnboardingItem["submission_type"]): string {
  return tr(s === "both" ? "Photo + hard copy" : s === "file" ? "File uploaded" : "Physical handover");
}

function historyLine(h: OnboardingHistory): string {
  const when = formatDate(h.created_at);
  const extra = h.reason ? ` — ${esc(h.reason)}` : h.note ? ` — ${esc(h.note)}` : "";
  return `${esc(when)} · ${esc(tr(h.action))} (v${h.version})${extra}`;
}

export interface HandoverContext {
  tenantName: string | null;
  phone: string | null;
  propertyName: string | null;
  flatNo: string | null;
  ownerName: string | null;
  ownerPhone: string | null;
}

export function buildHandoverHtml(
  data: OnboardingResponse,
  ctx: HandoverContext,
): string {
  const items = data.items || [];
  const byItem = new Map<string, OnboardingHistory[]>();
  for (const h of data.history || []) {
    const list = byItem.get(h.item_id) || [];
    list.push(h);
    byItem.set(h.item_id, list);
  }
  const pending = items.filter((i) => i.status !== "confirmed" && i.status !== "deleted");
  const confirmed = items.filter((i) => i.status === "confirmed");

  const pendingEn = pending.length
    ? pending.map((i) => `${i.title} (${statusLabel(i.status)})`).join(", ")
    : tr("none");
  const pendingBn = pending.length
    ? pending.map((i) => `${i.title} (${tr(i.status === "pending" ? "Pending" : i.status === "submitted" ? "Awaiting confirmation" : "Re-requested")})`).join(", ")
    : tr("none");

  const reqLabel = (r: string) => tr(r === "photo" ? "Photo / file" : r === "hard_copy" ? "Hard copy" : "Both (photo + hard copy)");
  const rows = items.map((i) => `<tr>
    <td>${esc(i.title)}</td>
    <td>${esc(reqLabel(i.request_type || "photo"))}</td>
    <td>${esc(submissionLabel(i.submission_type))}${i.file_name ? `<br /><small>${esc(i.file_name)}</small>` : ""}${
      i.hard_copy_confirmed ? `<br /><small>${esc(tr("Hard copy handed over"))}${i.hard_copy_at ? ` ${esc(formatDate(i.hard_copy_at))}` : ""}</small>` : ""}</td>
    <td>v${i.version}</td>
    <td>${esc(statusLabel(i.status))}${i.rerequest_reason ? `<br /><small>${esc(i.rerequest_reason)}</small>` : ""}</td>
    <td>${i.submitted_at ? esc(formatDate(i.submitted_at)) : "—"}</td>
    <td>${i.confirmed_at ? esc(formatDate(i.confirmed_at)) : "—"}</td>
    <td style="font-size:10px">${(byItem.get(i.id) || []).map(historyLine).join("<br />") || "—"}</td>
  </tr>`).join("");

  return `<!doctype html><html><head><meta charset="utf-8" />
    <title>${esc(tr("Document Handover Summary"))}</title><style>${CSS}</style></head>
    <body><div class="sheet">
      <div class="hd"><div class="b">Bari360</div>
        <div class="s">${esc(tr("Document Handover Summary / Receipt"))}</div>
        <div class="s">${esc(tr("Printed"))} ${esc(new Date().toLocaleDateString("en-GB"))}</div></div>
      <div class="meta">
        <span>${esc(tr("Property / Unit"))}: <b>${esc([ctx.propertyName, ctx.flatNo].filter(Boolean).join(" / ") || "—")}</b></span>
        <span>${esc(tr("Tenant"))}: <b>${esc(ctx.tenantName || "—")}</b></span>
        <span>${esc(tr("Phone"))}: <b>${esc(ctx.phone || "—")}</b></span>
        <span>${esc(tr("Owner"))}: <b>${esc([ctx.ownerName, ctx.ownerPhone].filter(Boolean).join(" · ") || "—")}</b></span>
        <span>${esc(tr("Confirmed items"))}: <b>${confirmed.length}/${items.length}</b></span>
        <span>${esc(tr("Pending / re-requested"))}: <b>${pending.length}</b></span>
      </div>
      <table><thead><tr>
        <th>${esc(tr("Item"))}</th><th>${esc(tr("Requested"))}</th><th>${esc(tr("Submission type"))}</th><th>${esc(tr("Version"))}</th>
        <th>${esc(tr("Status"))}</th><th>${esc(tr("Submitted"))}</th><th>${esc(tr("Confirmed"))}</th>
        <th>${esc(tr("History"))}</th>
      </tr></thead><tbody>${rows || `<tr><td colspan="8">${esc(tr("No checklist items yet."))}</td></tr>`}</tbody></table>
      <div class="ack">
        <h3>${esc(tr("Acknowledgement"))}</h3>
        <p>${esc(tr("I acknowledge that the documents listed above were handed over / submitted for this tenancy. Confirmed items are recorded above. The following items are still pending or re-requested and must be completed before the handover is considered complete:"))} <b>${esc(pendingEn)}</b>.</p>
        <div class="bn">
          <p><b>${esc(tr("স্বীকারোক্তি (বাংলা)"))}</b></p>
          <p>${esc(tr("আমি স্বীকার করছি যে উপরের তালিকাভুক্ত নথিগুলো এই ভাড়া চুক্তির জন্য হস্তান্তর / জমা দেওয়া হয়েছে। নিশ্চিত আইটেমগুলো উপরে রেকর্ড করা আছে। নিচের আইটেমগুলো এখনো বাকি বা পুনরায় চাওয়া হয়েছে এবং হস্তান্তর সম্পূর্ণ হতে হলে এগুলো সম্পন্ন করতে হবে:"))} <b>${esc(pendingBn)}</b>।</p>
        </div>
      </div>
      <div class="signs">
        <div class="s"><div>${esc(tr("Owner signature"))}</div><div class="line"></div></div>
        <div class="s"><div>${esc(tr("Tenant signature"))}</div><div class="line"></div></div>
      </div>
      <div class="ft"><span>Bari360 — ${esc(tr("Property management, made simple."))}</span><span>${esc(tr("Printed"))} ${esc(new Date().toLocaleDateString("en-GB"))}</span></div>
    </div></body></html>`;
}
